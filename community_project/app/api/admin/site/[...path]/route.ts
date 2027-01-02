import {z} from "zod";
import {revalidatePath} from "next/cache";
import {db} from "../../../../../lib/db";
import {authorize, checkOrigin, errorResponse, HttpError, jsonBody, rateLimit} from "../../../../../lib/auth";
import {applySiteAction, updateSiteEntry} from "../../../../../lib/site/repository";
import {acknowledgementDetails, getEnquiryAcknowledgement, sendEnquiryAcknowledgement} from "../../../../../lib/site/enquiry-acknowledgement";
import {enquiryStatuses, siteKind, slugSchema} from "../../../../../lib/site/schema";

export const dynamic = "force-dynamic";
type Context = {params:Promise<{path:string[]}>};
const reply = (value:unknown) => Response.json(value,{headers:{"Cache-Control":"private, no-store"}});
const select = {id:true,key:true,kind:true,version:true,draftRevisionId:true,publishedRevisionId:true,
 draftRevision:{select:{data:true}},updatedAt:true} as const;

export async function GET(request:Request, context:Context) {
 try {
  const [resource,id,action] = (await context.params).path;
  if (resource === "inbox") {
   await authorize("manage");
   if (id) {
    if (action==="acknowledgement") return reply(await getEnquiryAcknowledgement(id));
    const entry = await db.enquiry.findUnique({where:{id},include:{notes:{orderBy:{createdAt:"asc"}}}});
    if (!entry) throw new HttpError(404,"Enquiry not found.");
    return reply(acknowledgementDetails(entry));
   }
   const params = new URL(request.url).searchParams;
   const page = z.coerce.number().int().min(0).max(10000).parse(params.get("page") ?? 0);
   const status = z.enum(enquiryStatuses).optional().parse(params.get("status") || undefined);
   const rows = await db.enquiry.findMany({where:{status},skip:page*25,take:26,orderBy:[{createdAt:"desc"},{id:"desc"}],select:{
    id:true,kind:true,subject:true,category:true,status:true,createdAt:true,
   }});
   return reply({rows:rows.slice(0,25),more:rows.length > 25});
  }
  const kind = siteKind.parse(resource);
  await authorize(kind === "SETTINGS" ? "manage" : "edit");
  if (!id) return reply(await db.siteEntry.findMany({where:{kind},select,orderBy:{updatedAt:"desc"}}));
  const record = await db.siteEntry.findFirst({where:{kind,id},select:{
   ...select,revisions:{select:{id:true,createdAt:true},orderBy:{createdAt:"desc"},take:30},
  }});
  if (!record) throw new HttpError(404,"Record not found.");
  return reply(record);
 } catch (error) {
  return errorResponse(error);
 }
}

async function mutate(request:Request,context:Context) {
 try {
  checkOrigin(request);
  const [resource,id,action] = (await context.params).path;
  const version = z.number().int().min(0);
  if (resource === "inbox") {
   const user = await authorize("manage");
   await rateLimit("inbox:"+user.id,200);
   if (id && request.method==="POST" && action==="acknowledgement") {
    await sendEnquiryAcknowledgement(id);
    return reply(await getEnquiryAcknowledgement(id));
   }
   if (!id || request.method !== "PUT" || action) throw new HttpError(404,"Action not found.");
   const input = z.object({version,status:z.enum(enquiryStatuses),note:z.string().trim().max(4000)}).parse(await jsonBody(request,10000));
   await db.$transaction(async tx => {
    const updated = await tx.enquiry.updateMany({where:{id,version:input.version},data:{status:input.status,version:{increment:1}}});
    if (!updated.count) throw new HttpError(409,"This enquiry changed. Reload it before saving.");
    if (input.note) await tx.enquiryNote.create({data:{enquiryId:id,author:user.name,body:input.note}});
    await tx.auditLog.create({data:{actorId:user.id,action:"UPDATE_ENQUIRY",entityId:id,detail:input.status}});
   });
   return reply({ok:true});
  }

  const kind = siteKind.parse(resource);
  const user = await authorize(kind === "SETTINGS" ? "manage" : action || request.method === "DELETE" ? "publish" : "edit");
  await rateLimit("site-mutation:"+user.id,200);
  if (action || request.method === "DELETE") {
   if (!id || action && request.method !== "POST") throw new HttpError(404,"Action not found.");
   const input = z.object({version,revisionId:z.string().optional(),confirm:z.literal("DELETE").optional()}).parse(await jsonBody(request));
   if (request.method === "DELETE" && input.confirm !== "DELETE") throw new HttpError(422,"Confirm deletion.");
   await applySiteAction({kind,id,action:action || "delete",actorId:user.id,...input});
   revalidatePath("/","layout");
   return reply({ok:true});
  }
  if (request.method !== (id ? "PUT" : "POST")) throw new HttpError(404,"Action not found.");
  const input = z.object({version,key:slugSchema,data:z.unknown()}).parse(await jsonBody(request));
  if (kind === "SETTINGS" && input.key !== "website") throw new HttpError(422,"Use the website settings record.");
  return reply(await updateSiteEntry({kind,id,actorId:user.id,...input}));
 } catch (error) {
  return errorResponse(error);
 }
}
export {mutate as POST, mutate as PUT, mutate as DELETE};
