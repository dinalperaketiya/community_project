import {escapeHtml,type EmailMessage} from "../email/resend";

type AcknowledgementRecipient = {id:string;kind:string;name:string;email:string};

export function enquiryEmail(
 enquiry:AcknowledgementRecipient,
 from:string,
 replyTo:string,
):EmailMessage {
 const feedback = enquiry.kind==="FEEDBACK";
 const title = feedback?"Thank you for your feedback":"We received your enquiry";
 const introduction = feedback
  ?"Thank you for sharing your feedback with the SUSL Library. We appreciate you taking the time to help us improve our services."
  :"Thank you for contacting the SUSL Library. Your enquiry has reached our library team.";
 const followUp = feedback
  ?"Our team will review your feedback and get in touch if we need any further information."
  :"A member of our team will review your message and get back to you at this email address as soon as possible.";
 const reference = enquiry.id.toUpperCase();
 const filteredName = enquiry.name.trim().replace(/\s+/g," ");
 // Keep the greeting personal for ordinary names while keeping arbitrary
 // submitted text and links out of the outgoing message.
 const greeting = filteredName.length<=80 && /^[\p{L}\p{M} .’'-]+$/u.test(filteredName)
  ? `Hello ${filteredName},` : "Hello,";
 const help = "If you have anything to add, you can reply to this email and include your reference.";
 const closing = "Kind regards,";
 const team = "SUSL Library Team";
 const university = "Sabaragamuwa University of Sri Lanka";
 const text = [greeting,introduction,followUp,`Reference ${reference}`,help,`${closing}\n${team}\n${university}`].join("\n\n");
 const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f8f5f0;color:#33252c;font-family:Arial,sans-serif">
 <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(title)}. The SUSL Library team will review your message.</div>
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f5f0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #eadfd5">
   <tr><td style="padding:22px 28px;background:#481023;border-bottom:3px solid #c59b42;color:#fff;font-family:Georgia,serif;font-size:24px">SUSL Library</td></tr>
   <tr><td style="padding:32px 28px;font-size:16px;line-height:1.6">
    <h1 style="margin:0 0 20px;color:#741a32;font-family:Georgia,serif;font-size:28px;line-height:1.2;font-weight:normal">${escapeHtml(title)}</h1>
    <p style="margin:0 0 12px">${escapeHtml(greeting)}</p>
    <p style="margin:0 0 12px">${escapeHtml(introduction)}</p>
    <p style="margin:0 0 20px">${escapeHtml(followUp)}</p>
    <p style="margin:0 0 20px;padding:12px 14px;background:#faf6ec;border-left:3px solid #c59b42;font-size:13px;overflow-wrap:anywhere"><strong>Reference</strong><br>${escapeHtml(reference)}</p>
    <p style="margin:0 0 20px">${help}</p>
    <p style="margin:0">${closing}<br><strong>${team}</strong></p>
   </td></tr>
   <tr><td style="padding:16px 28px;background:#f8f5f0;color:#5e5157;font-size:12px">${university}</td></tr>
  </table>
 </td></tr></table>
</body>
</html>`;
 return {from,to:[enquiry.email],reply_to:replyTo,subject:`${title} | SUSL Library`,text,html};
}
