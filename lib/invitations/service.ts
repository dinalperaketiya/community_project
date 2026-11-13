import {randomBytes} from "node:crypto";
import {db} from "../db";
import {HttpError,tokenHash} from "../auth";
import {hashPassword} from "../password";
import {inviteInput,signupInput} from "./schema";
import {emailConfiguration,sendInvitationEmail} from "./email";
import {permits} from "../accounts/permissions";
import type {Prisma} from "@prisma/client";
export const invitationSelect={id:true,email:true,name:true,role:true,createdAt:true,expiresAt:true,acceptedAt:true,revokedAt:true,sentAt:true,delivery:true,deliveryError:true,bootstrap:true,invitedBy:{select:{name:true}}} satisfies Prisma.InvitationSelect;
export const invalidInvitation=()=>new HttpError(410,"This invitation is invalid, expired, revoked or already used. Ask your administrator for a new invitation.");
const validWhere=(hash:string)=>({tokenHash:hash,acceptedAt:null,revokedAt:null,expiresAt:{gt:new Date()},delivery:"SENT" as const});
async function requireInviter(tx:Prisma.TransactionClient,id:string){
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
 const user=await tx.administrator.findUnique({where:{id}});
 if(!user?.active||!permits(user,"users"))throw new HttpError(403,"Only an active super administrator can invite users.");
}
export async function issueInvitation(raw:unknown,actorId:string|null,options:{resendId?:string;bootstrap?:boolean}={}){
 const input=inviteInput.parse(raw);
 if(!emailConfiguration().configured)throw new HttpError(503,"Configure RESEND_API_KEY, RESEND_FROM_EMAIL and a valid APP_ORIGIN before sending invitations.");
 const token=randomBytes(32).toString("hex");const hash=tokenHash(token);const expiresAt=new Date(Date.now()+48*60*60*1000);
 const invitation=await db.$transaction(async tx=>{
  // Serialize duplicate invitations and the one-time administrator bootstrap.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.email}))`;
  if(options.bootstrap){
   if(actorId||input.role!=="SUPER_ADMIN")throw new HttpError(403,"Invalid initial-administrator invitation.");
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
   if(await tx.administrator.count())throw new HttpError(409,"An account already exists. Sign in as an administrator to invite other users.");
   const pending=await tx.invitation.findFirst({where:{bootstrap:true,acceptedAt:null,revokedAt:null,expiresAt:{gt:new Date()},email:{not:input.email}}});
   if(pending)throw new HttpError(409,"An initial administrator has already been invited. Use the same email to resend that invitation.");
  }else{if(!actorId)throw new HttpError(403,"Administrator access is required.");await requireInviter(tx,actorId)}
  if(await tx.administrator.findUnique({where:{email:input.email}}))throw new HttpError(409,"This email already has an account. Manage its access below.");
  const existing=await tx.invitation.findUnique({where:{email:input.email}});
  if(options.resendId&&existing?.id!==options.resendId)throw new HttpError(404,"Invitation not found.");
  if(existing?.acceptedAt)throw new HttpError(409,"This invitation has already been accepted.");
  if(existing&&!options.resendId&&!options.bootstrap&&!existing.revokedAt&&existing.expiresAt>new Date())throw new HttpError(409,"This email is already invited. Resend or revoke its existing invitation.");
  const data={name:input.name,email:input.email,role:input.role,tokenHash:hash,expiresAt,acceptedAt:null,revokedAt:null,sentAt:null,delivery:"PENDING" as const,deliveryError:null,providerMessageId:null,bootstrap:!!options.bootstrap,invitedById:actorId};
  const record=existing?await tx.invitation.update({where:{id:existing.id},data}):await tx.invitation.create({data});
  await tx.auditLog.create({data:{actorId,action:existing?"RESEND_INVITATION":"CREATE_INVITATION",entityId:record.id,detail:`${input.email}; ${input.role}`}});
  return record;
 });
 const signupUrl=new URL("/admin/signup",process.env.APP_ORIGIN!);signupUrl.hash=new URLSearchParams({token}).toString();
 try{
  const providerMessageId=await sendInvitationEmail({id:invitation.id,email:invitation.email,name:invitation.name,role:invitation.role,signupUrl:signupUrl.toString(),expiresAt,generation:hash});
  await db.$transaction(async tx=>{
   const sent=await tx.invitation.updateMany({where:{id:invitation.id,tokenHash:hash},data:{delivery:"SENT",sentAt:new Date(),providerMessageId}});
   if(sent.count)await tx.auditLog.create({data:{actorId,action:"INVITATION_EMAIL_SENT",entityId:invitation.id,detail:"Email accepted by Resend"}});
  });
 }catch(error){
  const message=error instanceof HttpError?error.message:"The invitation email could not be sent. Check the email service and resend it.";
  await db.$transaction(async tx=>{
   const failed=await tx.invitation.updateMany({where:{id:invitation.id,tokenHash:hash,delivery:"PENDING"},data:{delivery:"FAILED",deliveryError:message}});
   if(failed.count)await tx.auditLog.create({data:{actorId,action:"INVITATION_EMAIL_FAILED",entityId:invitation.id,detail:message}});
  });
  throw new HttpError(502,"Invitation saved, but email delivery failed. "+message);
 }
 return db.invitation.findUniqueOrThrow({where:{id:invitation.id},select:invitationSelect});
}
export async function inspectInvitation(token:string){
 const invite=await db.invitation.findFirst({where:validWhere(tokenHash(token)),include:{invitedBy:{select:{active:true,role:true,permissionExclusions:true}}}});
 if(!invite)throw invalidInvitation();
 if(invite.bootstrap){if(await db.administrator.count())throw invalidInvitation()}
 else if(!invite.invitedBy?.active||!permits(invite.invitedBy,"users"))throw invalidInvitation();
 return {email:invite.email,name:invite.name,role:invite.role,expiresAt:invite.expiresAt};
}
export async function acceptInvitation(raw:unknown){
 const input=signupInput.parse(raw);const hash=tokenHash(input.token);
 const preview=await inspectInvitation(input.token);if(preview.email!==input.email)throw invalidInvitation();
 const passwordHash=await hashPassword(input.password);
 return db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
  const invite=await tx.invitation.findFirst({where:validWhere(hash),include:{invitedBy:{select:{active:true,role:true,permissionExclusions:true}}}});
  if(!invite||invite.email!==input.email)throw invalidInvitation();
  if(invite.bootstrap){if(await tx.administrator.count())throw invalidInvitation()}
  else if(!invite.invitedBy?.active||!permits(invite.invitedBy,"users"))throw invalidInvitation();
  const claimed=await tx.invitation.updateMany({where:{id:invite.id,...validWhere(hash)},data:{acceptedAt:new Date()}});
  if(!claimed.count)throw invalidInvitation();
  // The email and role come exclusively from the invitation, never a signup role field.
  const user=await tx.administrator.create({data:{name:input.name,email:invite.email,role:invite.role,passwordHash},select:{id:true,email:true,role:true}});
  await tx.auditLog.create({data:{actorId:user.id,action:"ACCEPT_INVITATION",entityId:invite.id,detail:`${invite.email}; ${invite.role}`}});
  return user;
 });
}
