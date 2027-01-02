import {randomBytes,scrypt,timingSafeEqual} from "node:crypto";
const parameters={N:32768,r:8,p:3,maxmem:64*1024*1024};
function derive(password:string,salt:string,options=parameters){return new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,options,(error,key)=>error?reject(error):resolve(key)))}
export function validatePassword(password:string){if(password.length<14||password.length>256)throw new Error("Use a password of 14–256 characters.")}
export async function hashPassword(password:string){
 validatePassword(password);const salt=randomBytes(32).toString("hex");const hash=await derive(password,salt);
 return `scrypt:32768:8:3:${salt}:${hash.toString("hex")}`;
}
export async function verifyPassword(password:string,encoded:string){
 const parts=encoded.split(":");if(parts[0]!=="scrypt")return false;
 let salt:string,hash:string,options=parameters;
 if(parts.length===6&&parts[1]==="32768"&&parts[2]==="8"&&parts[3]==="3"){salt=parts[4];hash=parts[5]}
 else if(parts.length===3){salt=parts[1];hash=parts[2];options={N:16384,r:8,p:1,maxmem:64*1024*1024}}
 else return false;
 if(!/^[a-f0-9]{64}$/.test(salt)||!/^[a-f0-9]{128}$/.test(hash))return false;
 const actual=await derive(password,salt,options);const expected=Buffer.from(hash,"hex");
 return expected.length===actual.length&&timingSafeEqual(actual,expected);
}
