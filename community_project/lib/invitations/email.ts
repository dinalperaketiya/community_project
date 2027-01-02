import {HttpError} from "../auth";
import {roleLabels,type AccountRole} from "../accounts/permissions";
import {escapeHtml, resendConfiguration, ResendError, sendEmail} from "../email/resend";

export type InvitationEmail={id:string;email:string;name:string;role:string;signupUrl:string;expiresAt:Date;generation:string};
export function emailConfiguration(){
 const origin=process.env.APP_ORIGIN;
 let validOrigin=false;
 try{const url=new URL(origin||"");validOrigin=!(url.username||url.password)&&(url.protocol==="https:"||url.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(url.hostname))}catch{}
 return {configured:!!resendConfiguration()&&validOrigin,provider:"Resend" as const};
}
export function invitationMessage(input:InvitationEmail){
 const role=(roleLabels[input.role as AccountRole]||input.role).toLowerCase();const greeting=input.name?`Hello ${input.name},`:'Hello,';
 const expiry=input.expiresAt.toUTCString();
 const text=`${greeting}\n\nYou have been invited to SUSL Library with ${role} access.\n\nCreate your account and choose your own password:\n${input.signupUrl}\n\nThis invitation is only for ${input.email}. It expires at ${expiry} and can be used once.\n\nIf you were not expecting this invitation, you can ignore this email.\n\nSabaragamuwa University of Sri Lanka Library`;
 const html=`<!doctype html><html><body style="margin:0;background:#f8f6f1;font-family:Arial,sans-serif;color:#46313b"><div style="max-width:540px;margin:35px auto;background:white;border:1px solid #e5dcd0;border-radius:10px;overflow:hidden"><div style="padding:25px 32px;background:#481023;color:#f0d798;font-family:Georgia,serif;font-size:25px">SUSL Library</div><div style="padding:32px"><p>${escapeHtml(greeting)}</p><h1 style="font-family:Georgia,serif;font-weight:400;font-size:28px;color:#741a32">You’re invited</h1><p>You have been invited to help manage the library website with <strong>${escapeHtml(role)}</strong> access.</p><p>Create your account using <strong>${escapeHtml(input.email)}</strong> and choose your own password.</p><p style="margin:30px 0"><a href="${escapeHtml(input.signupUrl)}" style="display:inline-block;padding:14px 22px;background:#741a32;color:white;border-radius:5px;text-decoration:none">Create your account</a></p><p style="font-size:12px;color:#78666f">This link can be used once and expires at ${escapeHtml(expiry)}. If you weren’t expecting an invitation, you can ignore this email.</p><hr style="border:0;border-top:1px solid #e9e1d8;margin:25px 0"><p style="font-size:11px;color:#8a7881">Sabaragamuwa University of Sri Lanka Library</p></div></div></body></html>`;
 return {from:process.env.RESEND_FROM_EMAIL!.trim(),to:[input.email],subject:"Your invitation to SUSL Library",text,html};
}
export async function sendInvitationEmail(input:InvitationEmail,fetcher:typeof fetch=fetch){
 const configuration=resendConfiguration();
 if(!configuration||!emailConfiguration().configured)throw new HttpError(503,"Configure RESEND_API_KEY, RESEND_FROM_EMAIL and a valid APP_ORIGIN before sending invitations.");
 try {
  return await sendEmail(configuration,invitationMessage(input),`library-invitation/${input.id}/${input.generation}`,fetcher);
 } catch (error) {
  if (!(error instanceof ResendError)) throw error;
  const message=error.reason==="failed"?"The email service could not send this invitation.":error.message;
  throw new HttpError(502,message+" Check the Resend dashboard and resend the invitation.");
 }
}
