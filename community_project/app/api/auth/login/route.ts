import {z} from "zod";
import {db} from "../../../../lib/db";
import {checkOrigin,createSession,errorResponse,HttpError,jsonBody,rateLimit} from "../../../../lib/auth";
import {verifyPassword,hashPassword} from "../../../../lib/password";
import {randomBytes} from "node:crypto";
export const runtime="nodejs";
// Use the same password work for an unknown account to avoid a timing shortcut.
const dummy=hashPassword(randomBytes(32).toString("hex"));
export async function POST(request:Request){try{
 checkOrigin(request);
 const {email,password}=z.object({email:z.email().max(254).transform(v=>v.toLowerCase()),password:z.string().min(1).max(256)}).parse(await jsonBody(request));
 const ip=process.env.TRUST_PROXY==="true"?request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown":"shared";
 await rateLimit("login-client:"+ip,50);await rateLimit("login-account:"+email,5);
 const user=await db.administrator.findUnique({where:{email}});
 const valid=await verifyPassword(password,user?.passwordHash||await dummy);
 if(!user||!user.active||!valid){await db.auditLog.create({data:{action:"LOGIN_FAILED",entityId:"authentication",detail:"Invalid credentials"}});throw new HttpError(401,"Email or password is incorrect.")}
 await createSession(user.id);
 await db.auditLog.create({data:{actorId:user.id,action:"LOGIN",entityId:user.id,detail:"Administrator signed in"}});
 return Response.json({ok:true});
 }catch(e){return errorResponse(e)}}
