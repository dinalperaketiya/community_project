import {cookies} from "next/headers";
import {createHash,randomBytes} from "node:crypto";
import type {Role} from "@prisma/client";
import {db} from "./db";
export class HttpError extends Error {constructor(public status:number,message:string){super(message)}}
export const cookieName="susl_admin_session";
export const tokenHash=(value:string)=>createHash("sha256").update(value).digest("hex");
export const permissions={edit:["ADMIN","PUBLISHER","EDITOR"],publish:["ADMIN","PUBLISHER"],manage:["ADMIN"]} as const;
export type Permission=keyof typeof permissions;
export async function currentAdmin(){
 const token=(await cookies()).get(cookieName)?.value;if(!token)return null;
 const session=await db.session.findUnique({where:{tokenHash:tokenHash(token)},include:{administrator:true}});
 if(!session||session.expiresAt<new Date()||!session.administrator.active)return null;
 const {id,name,email,role}=session.administrator;return {id,name,email,role};
}
export async function authorize(permission:Permission="edit"){
 const admin=await currentAdmin();if(!admin)throw new HttpError(401,"Please sign in.");
 if(!(permissions[permission] as readonly Role[]).includes(admin.role))throw new HttpError(403,"Your role does not allow this action.");
 return admin;
}
export function checkOrigin(request:Request){
 const configured=process.env.APP_ORIGIN;if(!configured)throw new HttpError(503,"APP_ORIGIN is not configured.");
 if(request.headers.get("origin")!==new URL(configured).origin)throw new HttpError(403,"Invalid request origin.");
}
export function secureCookie(){return new URL(process.env.APP_ORIGIN||"http://localhost").protocol==="https:"}
export async function createSession(administratorId:string){
 const token=randomBytes(32).toString("hex");const expiresAt=new Date(Date.now()+8*60*60*1000);
 await db.session.create({data:{tokenHash:tokenHash(token),administratorId,expiresAt}});
 (await cookies()).set(cookieName,token,{httpOnly:true,secure:secureCookie(),sameSite:"strict",path:"/",expires:expiresAt});
}
export function clientAddress(request:Request){return process.env.TRUST_PROXY==="true"?request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown":"shared"}
export async function rateLimit(key:string,limit:number,windowMs=15*60*1000){
 const window=Math.floor(Date.now()/windowMs);const hashed=tokenHash(key)+":"+window;
 const record=await db.rateLimit.upsert({where:{key:hashed},create:{key:hashed,expiresAt:new Date((window+1)*windowMs)},update:{count:{increment:1}}});
 if(record.count>limit)throw new HttpError(429,"Too many attempts. Try again in 15 minutes.");
}
export async function readBody(request:Request,max=500000){
 const reader=request.body?.getReader();if(!reader)throw new HttpError(400,"Request body required.");
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new HttpError(413,"Request is too large.")}chunks.push(value)}
 return Buffer.concat(chunks);
}
export async function jsonBody(request:Request,max=500000){try{return JSON.parse((await readBody(request,max)).toString())}catch(e){if(e instanceof HttpError)throw e;throw new HttpError(400,"Invalid JSON.")}}
export function errorResponse(error:unknown){
 if(error instanceof HttpError)return Response.json({error:error.message},{status:error.status});
 if(error instanceof Error&&error.name==="ZodError")return Response.json({error:"Invalid form values.",issues:JSON.parse(error.message)},{status:422});
 if(error&&typeof error==="object"&&"code" in error){if(error.code==="P2002")return Response.json({error:"This value already exists."},{status:409});if(error.code==="P2025")return Response.json({error:"Record not found."},{status:404});if(error.code==="P2003")return Response.json({error:"This record is still referenced by a revision."},{status:409})}
 console.error("Administrative request failed:",error instanceof Error?error.name:"Unknown error");return Response.json({error:"The request could not be completed. Check database configuration and server logs."},{status:500});
}
