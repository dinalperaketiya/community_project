import {after} from "next/server";
import {checkOrigin, clientAddress, errorResponse, jsonBody, rateLimit} from "../../../lib/auth";
import {db} from "../../../lib/db";
import {enquirySchema} from "../../../lib/site/schema";
import {sendEnquiryAcknowledgement} from "../../../lib/site/enquiry-acknowledgement";

export async function POST(request:Request) {
 try {
  checkOrigin(request);
  await rateLimit("enquiry:network:"+clientAddress(request), 20);
  const {website,...data} = enquirySchema.parse(await jsonBody(request, 16000));
  if (!website) {
   await rateLimit("enquiry:email:"+data.email.toLowerCase(), 4);
   const {id} = await db.enquiry.create({
    data:{...data,acknowledgementStatus:"PENDING"},
    select:{id:true},
   });
   after(async()=>{
    try {
     await sendEnquiryAcknowledgement(id);
    } catch {
     console.error("Could not update an enquiry acknowledgement. Check the Enquiry Inbox.");
    }
   });
  }
  return Response.json({ok:true},{status:201,headers:{"Cache-Control":"no-store"}});
 } catch (error) {
  return errorResponse(error);
 }
}
