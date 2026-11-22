import {db} from "../db";
import {HttpError} from "../auth";
import {resendConfiguration,ResendError,sendEmail} from "../email/resend";
import {enquiryEmail} from "./enquiry-email-template";
import {publishedSettings} from "./repository";

const leaseMs = 60_000;
const acknowledgementSelect = {
 acknowledgementStatus:true,
 acknowledgementAttemptedAt:true,
 acknowledgementSentAt:true,
 acknowledgementError:true,
} as const;

export function acknowledgementDetails<T extends {
 acknowledgementStatus:string|null;
 acknowledgementAttemptedAt:Date|null;
}>(entry:T) {
 const pending = entry.acknowledgementStatus==="PENDING";
 const leaseExpired = !entry.acknowledgementAttemptedAt || entry.acknowledgementAttemptedAt.getTime() < Date.now()-leaseMs;
 return {...entry,canRetryAcknowledgement:entry.acknowledgementStatus==="FAILED" || pending&&leaseExpired};
}

export async function getEnquiryAcknowledgement(id:string) {
 const record = await db.enquiry.findUnique({where:{id},select:acknowledgementSelect});
 if (!record) throw new HttpError(404,"Enquiry not found.");
 return acknowledgementDetails(record);
}

export async function sendEnquiryAcknowledgement(id: string) {
 const attemptedAt = new Date();
 const [enquiry] = await db.enquiry.updateManyAndReturn({
  where:{id,OR:[
   {acknowledgementStatus:"FAILED"},
   {acknowledgementStatus:"PENDING", acknowledgementAttemptedAt:null},
   {acknowledgementStatus:"PENDING", acknowledgementAttemptedAt:{lt:new Date(attemptedAt.getTime()-leaseMs)}},
  ]},
  data:{acknowledgementStatus:"PENDING",acknowledgementAttemptedAt:attemptedAt,acknowledgementError:null},
  select:{id:true,name:true,email:true,kind:true},
 });
 if (!enquiry) return;

 let failure:string|null = null;
 const configuration = resendConfiguration();
 if (!configuration) {
  failure = "Configure RESEND_API_KEY and a verified RESEND_FROM_EMAIL to send acknowledgement emails.";
 } else {
  try {
   const {contact} = await publishedSettings();
   await sendEmail(configuration,enquiryEmail(enquiry,configuration.from,contact.email),`library-enquiry/${enquiry.id}`);
  } catch (error) {
   failure = error instanceof ResendError ? error.message : "The acknowledgement could not be sent. Try again.";
  }
 }
 await db.enquiry.updateMany({
  where:{id,acknowledgementStatus:"PENDING",acknowledgementAttemptedAt:attemptedAt},
  data:{
   acknowledgementStatus:failure?"FAILED":"SENT",
   acknowledgementError:failure,
   acknowledgementSentAt:failure?null:new Date(),
  },
 });
}
