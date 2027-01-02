import {randomBytes} from "node:crypto";
import {db} from "../db";
import {HttpError,tokenHash} from "../auth";
import {hashPassword} from "../password";
import {emailConfiguration} from "../invitations/email";
import {resendConfiguration,sendEmail,escapeHtml} from "../email/resend";

const invalid = () => new HttpError(410,"This password reset link is invalid or expired. Request a new one.");

export async function issuePasswordReset(id:string,actorId?:string) {
 const mail=resendConfiguration();
 if(!mail||!emailConfiguration().configured)throw new HttpError(503,"Password reset email is unavailable. Check the website mail configuration.");
 const token=randomBytes(32).toString("hex");
 const hash=tokenHash(token);
 const expiresAt=new Date(Date.now()+30*60_000);
 const account=await db.$transaction(async tx=>{
  if(actorId){
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
   const actor=await tx.administrator.findUnique({where:{id:actorId},select:{role:true,active:true,permissionExclusions:true}});
   if(!actor?.active||actor.role!=="SUPER_ADMIN"||actor.permissionExclusions.includes("users"))throw new HttpError(403,"You do not have access to reset accounts.");
  }
  const updated=await tx.administrator.updateManyAndReturn({where:{id,active:true},data:{active:true},select:{email:true}});
  if(!updated.length)throw new HttpError(404,"Active website account not found.");
  await tx.passwordReset.upsert({where:{administratorId:id},create:{administratorId:id,tokenHash:hash,expiresAt},update:{tokenHash:hash,expiresAt}});
  await tx.auditLog.create({data:{actorId,action:"PASSWORD_RESET_REQUESTED",entityId:id,detail:actorId?"Administrator initiated":"Self-service request"}});
  return updated[0];
 });
 const link=new URL("/login?view=reset",process.env.APP_ORIGIN);
 link.hash=new URLSearchParams({token}).toString();
 try{
  await sendEmail(mail,{
   from:mail.from,to:[account.email],subject:"Reset your SUSL Library website password",
   text:`We received a request to reset your SUSL Library website password. The link expires in 30 minutes and can be used once.\n\n${link}\n\nIf you did not request a reset, you can ignore this message.\n\nSUSL Library Team`,
   html:`<h1 style="color:#741a32">Reset your website password</h1><p>Use the button within 30 minutes to choose a new password.</p><p><a style="color:#fff;background:#741a32;padding:10px 18px;display:inline-block" href="${escapeHtml(link.toString())}">Reset password</a></p><p>If you did not request a reset, you can ignore this message.</p><p>SUSL Library Team</p>`,
  },"library-password-reset/"+hash);
 }catch{
  await db.passwordReset.deleteMany({where:{administratorId:id,tokenHash:hash}});
  await db.auditLog.create({data:{actorId,action:"PASSWORD_RESET_EMAIL_FAILED",entityId:id,detail:"Email service could not send reset link"}});
  throw new HttpError(502,"The reset email could not be sent. Check the mail configuration and try again.");
 }
}

export async function finishPasswordReset(token:string,password:string) {
 const hash=tokenHash(token);
 const existing=await db.passwordReset.findUnique({where:{tokenHash:hash}});
 if(!existing||existing.expiresAt<=new Date())throw invalid();
 const passwordHash=await hashPassword(password);
 await db.$transaction(async tx=>{
  const updated=await tx.administrator.updateMany({where:{id:existing.administratorId,active:true},data:{passwordHash}});
  if(!updated.count)throw invalid();
  const consumed=await tx.passwordReset.deleteMany({where:{tokenHash:hash,expiresAt:{gt:new Date()}}});
  if(!consumed.count)throw invalid();
  await tx.session.deleteMany({where:{administratorId:existing.administratorId}});
  await tx.auditLog.create({data:{actorId:existing.administratorId,action:"PASSWORD_RESET_COMPLETED",entityId:existing.administratorId,detail:"Password updated and sessions revoked"}});
 });
}
