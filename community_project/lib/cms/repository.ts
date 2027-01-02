import {db} from "../db";
import {documentSchema,mediaIds,PageDocument} from "./schema";
import type {Prisma} from "@prisma/client";
import {HttpError} from "../auth";
export const revisionInclude={sections:{orderBy:{position:"asc" as const}}};
type Revision=Prisma.PageRevisionGetPayload<{include:typeof revisionInclude}>;
export function toDocument(revision:Revision):PageDocument{
 return documentSchema.parse({...revision,sections:revision.sections.map(s=>({...s.data as object,kind:s.kind,title:s.title}))});
}
export function revisionData(doc:PageDocument){
 const {sections,...fields}=doc;
 return {...fields,sections:{create:sections.map((s,position)=>{const {kind,title,...data}=s;return {kind,title,position,data:data as Prisma.InputJsonValue}})},mediaUsages:{create:mediaIds(doc).map(mediaId=>({mediaId}))}};
}
export async function publishedNavigation(){
 const pages=await db.aboutPage.findMany({where:{publishedRevisionId:{not:null}},include:{publishedRevision:true}});
 return pages.map(p=>({slug:p.slug,label:p.publishedRevision!.navLabel,order:p.publishedRevision!.navOrder})).sort((a,b)=>a.order-b.order||a.label.localeCompare(b.label));
}
export async function publishedPage(slug:string){
 const page=await db.aboutPage.findUnique({where:{slug},include:{publishedRevision:{include:revisionInclude}}});
 return page?.publishedRevision?{id:page.id,slug:page.slug,document:toDocument(page.publishedRevision)}:null;
}
export async function savePage(id:string|null,slug:string,version:number,doc:PageDocument,actorId:string){
 const ids=mediaIds(doc);
 const available=await db.media.findMany({where:{id:{in:ids}},select:{id:true,mimeType:true}});
 if(available.length!==ids.length)throw new HttpError(422,"One or more selected media files no longer exist.");
 function validateImages(value:unknown){if(!value||typeof value!=="object")return;for(const [key,child] of Object.entries(value)){if(["imageId","originalImageId","uploadedImageId"].includes(key)&&typeof child==="string"&&child&&!available.find(m=>m.id===child)?.mimeType.startsWith("image/"))throw new HttpError(422,"Choose an image for image fields.");if(typeof child==="object")validateImages(child)}}
 validateImages(doc.sections);
 return db.$transaction(async tx=>{
  if(!id){
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${slug}, 0))`;
   if(await tx.siteEntry.findUnique({where:{kind_key:{kind:"PAGE",key:slug}},select:{id:true}}))throw new HttpError(409,"This address is already used by a website page.");
  }
  const page=id?await tx.aboutPage.findUnique({where:{id}}):await tx.aboutPage.create({data:{slug}});
  if(!page)throw new HttpError(404,"Page not found.");
  if(id&&page.slug!==slug)throw new HttpError(422,"A page address cannot be changed. Create a new page for a new address.");
  if(id&&page.version!==version)throw new HttpError(409,"This page changed in another session. Reload before saving.");
  const rev=await tx.pageRevision.create({data:{pageId:page.id,authorId:actorId,...revisionData(doc)}});
  const changed=await tx.aboutPage.updateMany({where:{id:page.id,version:page.version},data:{draftRevisionId:rev.id,version:{increment:1}}});
  if(!changed.count)throw new HttpError(409,"This page changed in another session. Reload before saving.");
  await tx.auditLog.create({data:{actorId,action:id?"SAVE_DRAFT":"CREATE_PAGE",entityId:page.id,detail:slug+"; revision "+rev.id}});
  return {id:page.id,version:page.version+1,revisionId:rev.id};
 });
}
