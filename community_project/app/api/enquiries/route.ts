import {checkOrigin, clientAddress, errorResponse, jsonBody, rateLimit} from "../../../lib/auth";
import {db} from "../../../lib/db";
import {enquirySchema} from "../../../lib/site/schema";

export async function POST(request:Request) {
 try {
  checkOrigin(request);
  await rateLimit("enquiry:network:"+clientAddress(request), 20);
  const {website,...data} = enquirySchema.parse(await jsonBody(request, 16000));
  if (!website) {
   await rateLimit("enquiry:email:"+data.email.toLowerCase(), 4);
   await db.enquiry.create({data});
  }
  return Response.json({ok:true},{status:201,headers:{"Cache-Control":"no-store"}});
 } catch (error) {
  return errorResponse(error);
 }
}
