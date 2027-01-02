import {cookies} from "next/headers";
import {createHash,randomBytes} from "node:crypto";
import {permits,type Area,type AccountAccess} from "./accounts/permissions";
import {db} from "./db";
export class HttpError extends Error {constructor(public status:number,message:string){super(message)}}
export const cookieName="susl_admin_session";
export const tokenHash=(value:string)=>createHash("sha256").update(value).digest("hex");
export async function currentAdmin(){
 const token=(await cookies()).get(cookieName)?.value;if(!token)return null;
 const session=await db.session.findUnique({where:{tokenHash:tokenHash(token)},include:{administrator:true}});
 if(!session||session.expiresAt<new Date()||!session.administrator.active)return null;
 const {id,name,email,role,permissionExclusions}=session.administrator;return {id,name,email,role,permissionExclusions};
}
export function requireAccess(admin:AccountAccess,area:Area,level:"edit"|"publish"="edit"){
 if(!permits(admin,area,level))throw new HttpError(403,"Your account does not have access to this action.");
}

export async function authorize(area?:Area,level:"edit"|"publish"="edit"){
 const admin=await currentAdmin();
 if(!admin)throw new HttpError(401,"Please sign in.");
 if(area)requireAccess(admin,area,level);
 return admin;
}
const loopbackHosts = new Set(["localhost","127.0.0.1","[::1]"]);

function webOrigin(value: string | null | undefined) {
 if (!value) return null;
 try {
  const url = new URL(value.trim());
  return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url : null;
 } catch {
  return null;
 }
}

export function checkOrigin(request: Request): URL {
 const configured = webOrigin(process.env.APP_ORIGIN);
 if (!configured) throw new HttpError(503,"Configure a valid APP_ORIGIN for the library website.");

 const header = request.headers.get("origin");
 const origin = webOrigin(header);
 const fetchSite = request.headers.get("sec-fetch-site");
 if (!origin || origin.origin !== header || (fetchSite !== null && fetchSite !== "same-origin")) {
  throw new HttpError(403,"Submit this form from the library website in the same browser tab.");
 }

 const target = new URL(request.url);
 // Next may normalize the request URL's hostname, while Host retains the
 // actual loopback name and port used to open the site.
 const host = request.headers.get("host")?.toLowerCase() || target.host;
 if (loopbackHosts.has(configured.hostname) && loopbackHosts.has(origin.hostname)) {
  if (origin.protocol === target.protocol && origin.host === host) return origin;
 } else {
  const aliases = (process.env.APP_ALLOWED_ORIGINS ?? "").split(",")
   .map(webOrigin)
   .filter((alias): alias is URL => alias !== null && (configured.protocol !== "https:" || alias.protocol === "https:"));
  const approved = [configured,...aliases];
  // Match known public hosts directly. A reverse proxy may use an internal
  // upstream Host, in which case only the explicit public allowlist applies.
  const knownHost = approved.some(address => address.host === host);
  if ((!knownHost || origin.host === host) && approved.some(address => address.origin === origin.origin)) return origin;
 }
 throw new HttpError(403,"This form requires an approved library website address. Open the official site and try again.");
}

export async function createSession(account:{id:string;email:string;username:string|null;passwordHash:string},origin:URL){
 const jar=await cookies();
 const previous=jar.get(cookieName)?.value;
 const token=randomBytes(32).toString("hex");
 const expiresAt=new Date(Date.now()+8*60*60*1000);
 await db.$transaction(async tx=>{
  // Lock the account against password resets and access changes.
  const current=await tx.administrator.updateMany({where:{...account,active:true},data:{active:true}});
  if(!current.count)throw new HttpError(401,"Sign-in details are incorrect.");
  if(previous)await tx.session.deleteMany({where:{tokenHash:tokenHash(previous)}});
  await tx.session.create({data:{tokenHash:tokenHash(token),administratorId:account.id,expiresAt}});
  await tx.auditLog.create({data:{actorId:account.id,action:"LOGIN",entityId:account.id,detail:"Website account signed in"}});
 });
 jar.set(cookieName,token,{httpOnly:true,secure:origin.protocol==="https:",sameSite:"strict",path:"/",expires:expiresAt});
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
