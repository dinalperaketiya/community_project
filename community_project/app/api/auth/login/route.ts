import {z} from "zod";
import {randomBytes} from "node:crypto";
import {db} from "../../../../lib/db";
import {checkOrigin,createSession,errorResponse,HttpError,jsonBody,rateLimit,clientAddress} from "../../../../lib/auth";
import {verifyPassword,hashPassword} from "../../../../lib/password";
import {accountLookup,identifier,accountEmail} from "../../../../lib/accounts/credentials";

export const runtime="nodejs";
const dummy=hashPassword(randomBytes(32).toString("hex"));
const password=z.string().min(1).max(256);
const input=z.union([
 z.strictObject({identifier,password}),
 z.strictObject({email:accountEmail,password}).transform(({email,password})=>({identifier:email,password})),
]);
export async function POST(request:Request){
 try{
  const origin=checkOrigin(request);
  const {identifier:login,password}=input.parse(await jsonBody(request,4096));
  await rateLimit("login-client:"+clientAddress(request),50);
  await rateLimit("login-account:"+login,5);
  const user=await db.administrator.findUnique({where:accountLookup(login)});
  const valid=await verifyPassword(password,user?.passwordHash||await dummy);
  if(!user||!user.active||!valid){
   await db.auditLog.create({data:{action:"LOGIN_FAILED",entityId:"authentication",detail:"Invalid credentials"}});
   throw new HttpError(401,"Sign-in details are incorrect.");
  }
  await createSession({id:user.id,email:user.email,username:user.username,passwordHash:user.passwordHash},origin);
  return Response.json({ok:true},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error)}
}
