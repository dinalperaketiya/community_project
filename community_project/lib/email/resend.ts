import {z} from "zod";

export type EmailMessage = {
 from: string;
 to: string[];
 subject: string;
 text: string;
 html: string;
 reply_to?: string;
};

export class ResendError extends Error {
 constructor(public reason:"unreachable"|"rejected"|"rate-limited"|"failed"|"invalid-response",message:string) {
  super(message);
 }
}

export function resendConfiguration() {
 const apiKey = process.env.RESEND_API_KEY?.trim();
 const from = process.env.RESEND_FROM_EMAIL?.trim();
 const sender = from?.match(/<([^<>]+)>$/)?.[1] || from;
 if (!apiKey || !from || /[\r\n]/.test(from) || !z.email().safeParse(sender).success) return null;
 return {apiKey,from};
}

const entities:Record<string,string> = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
export const escapeHtml = (text:string) => text.replace(/[&<>"']/g,character=>entities[character]);

export async function sendEmail(
 configuration:NonNullable<ReturnType<typeof resendConfiguration>>,
 message:EmailMessage,
 idempotencyKey:string,
 fetcher:typeof fetch=fetch,
) {
 let response:Response;
 try {
  response=await fetcher("https://api.resend.com/emails",{
   method:"POST",
   headers:{Authorization:`Bearer ${configuration.apiKey}`,"Content-Type":"application/json","Idempotency-Key":idempotencyKey},
   body:JSON.stringify(message),
   cache:"no-store",
   signal:AbortSignal.timeout(15000),
   redirect:"error",
  });
 } catch {
  throw new ResendError("unreachable","The email service could not be reached.");
 }
 if (response.status===401 || response.status===403) {
  throw new ResendError("rejected","The email service rejected the sender or API credentials.");
 }
 if (response.status===429) throw new ResendError("rate-limited","The email service is rate limited.");
 if (!response.ok) throw new ResendError("failed","The email service could not send this message.");

 // Provider responses can include sender details. Report only a validated ID.
 const result=z.object({id:z.string().min(1).max(240)}).safeParse(await response.json().catch(()=>null));
 if (!result.success) throw new ResendError("invalid-response","The email service returned an unreadable response.");
 return result.data.id;
}
