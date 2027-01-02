import {createInterface} from "node:readline/promises";
import {Writable} from "node:stream";
import {z} from "zod";
const inputSchema=z.object({
 ADMIN_EMAIL:z.email().max(254).transform(value=>value.toLowerCase()),
 ADMIN_NAME:z.string().trim().min(1).max(120),
 ADMIN_PASSWORD:z.string().min(14).max(256),
});
export function parseAdminInput(value:unknown){return inputSchema.parse(value)}
function hiddenQuestion(message:string):Promise<string>{
 return new Promise((resolve,reject)=>{
  // Readline manages raw terminal input; its output is discarded so typed and
  // pasted passwords are never echoed, including during line editing.
  const muted=new Writable({write(_chunk,_encoding,done){done()}});
  const prompt=createInterface({input:process.stdin,output:muted,terminal:true});
  process.stdout.write(message);
  prompt.once("SIGINT",()=>{prompt.close();process.stdout.write("\n");reject(new Error("Setup cancelled."))});
  prompt.question("").then(value=>{prompt.close();process.stdout.write("\n");resolve(value)},error=>{prompt.close();reject(error)});
 });
}
export async function collectAdminInput(){
 let email=process.env.ADMIN_EMAIL?.trim();let name=process.env.ADMIN_NAME?.trim();let password=process.env.ADMIN_PASSWORD;
 if((!email||!name||!password)&&process.stdin.isTTY&&process.stdout.isTTY){
  console.log("Create the first SUSL Library administrator. Password entry is hidden.");
  const prompt=createInterface({input:process.stdin,output:process.stdout});
  prompt.once("SIGINT",()=>{prompt.close();process.exitCode=1});
  try{
   if(!email)email=(await prompt.question("Administrator email: ")).trim();
   if(!name)name=(await prompt.question("Administrator name: ")).trim();
  }finally{prompt.close()}
  if(!password){password=await hiddenQuestion("New password (14–256 characters): ");const confirmation=await hiddenQuestion("Confirm new password: ");if(password!==confirmation)throw new Error("Passwords do not match. No account was created.")}
 }
 return parseAdminInput({ADMIN_EMAIL:email,ADMIN_NAME:name,ADMIN_PASSWORD:password});
}
