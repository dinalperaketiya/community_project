import {z} from "zod";
import {revalidatePath} from "next/cache";
import {db} from "../../../../lib/db";
import {authorize,requireAccess,checkOrigin,errorResponse,HttpError,jsonBody,readBody,rateLimit} from "../../../../lib/auth";
import {pageInput,reservedSlugs,safeUrl} from "../../../../lib/cms/schema";
import {revisionInclude,savePage,toDocument} from "../../../../lib/cms/repository";
import {storeMedia,mediaRoot} from "../../../../lib/media";
import {invitationSelect,issueInvitation} from "../../../../lib/invitations/service";
import {inviteInput} from "../../../../lib/invitations/schema";
import {accountSelect,updateAccount} from "../../../../lib/accounts/manage";
import {issuePasswordReset} from "../../../../lib/accounts/password-reset";
import {elevated,permits,siteArea,type Area} from "../../../../lib/accounts/permissions";
import {emailConfiguration} from "../../../../lib/invitations/email";
import {unlink} from "node:fs/promises";
import pathModule from "node:path";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type Context={params:Promise<{path:string[]}>};
const noStore={"Cache-Control":"private, no-store"};
const reply=(data:unknown)=>Response.json(data,{headers:noStore});
const resourceAreas:Record<string,Area>={pages:"about",media:"media",sources:"sources",audit:"audit",users:"users",invitations:"users"};
export async function GET(_:Request,context:Context){try{
 const user=await authorize();const [resource,id]= (await context.params).path;
 if(resource==="me")return reply(user);
 if(resourceAreas[resource])requireAccess(user,resourceAreas[resource]);
 if(resource==="overview"){
  const [aboutPages,mediaCount,sourcesToReview,faculties,units,semesters,subjectsTotal,subjectsPublished,subjectsDraft,importsPending,papersTotal,papersPublished,resourceRows,siteRows,enquiryTotal,enquiryNew]=await Promise.all([
   permits(user,"about")?db.aboutPage.findMany({include:{draftRevision:{select:{title:true,navOrder:true}}},orderBy:{updatedAt:"desc"}}):Promise.resolve([]),
   permits(user,"media")?db.media.count():Promise.resolve(0),
   permits(user,"sources")?db.sourceRecord.count({where:{status:"REVIEW"}}):Promise.resolve(0),
   db.faculty.count({where:{archived:false}}),
   db.academicUnit.count({where:{archived:false}}),
   db.semester.count({where:{archived:false}}),
   db.subject.count(),
   db.subject.count({where:{status:"PUBLISHED"}}),
   db.subject.count({where:{status:"DRAFT"}}),
   permits(user,"taxonomy")?db.subjectImport.count({where:{status:"REVIEW"}}):Promise.resolve(0),
   db.pastPaper.count({where:{archived:false}}),
   db.pastPaper.count({where:{archived:false,publishedRevisionId:{not:null}}}),
   db.resourceEntry.findMany({where:{archived:false},select:{kind:true,publishedRevisionId:true}}),
   db.siteEntry.findMany({select:{kind:true,publishedRevisionId:true,draftRevision:{select:{data:true}}}}),
   permits(user,"inbox")?db.enquiry.count():Promise.resolve(0),
   permits(user,"inbox")?db.enquiry.count({where:{status:"NEW"}}):Promise.resolve(0)
  ]);
  const resources:Record<string,{total:number;published:number}>={DATABASE:{total:0,published:0},JOURNAL:{total:0,published:0},EBOOK:{total:0,published:0},COLLECTION:{total:0,published:0},GOVERNMENT:{total:0,published:0},SETTING:{total:0,published:0}};
  for(const row of resourceRows){
   if(!resources[row.kind]||!permits(user,row.kind==="SETTING"?"settings":"resources"))continue;
   resources[row.kind].total++;
   if(row.publishedRevisionId)resources[row.kind].published++;
  }
  const pagesByGroup:Record<string,{total:number;published:number}>={};
  const entriesByKind:Record<string,{total:number;published:number}>={FORM:{total:0,published:0},GUIDE:{total:0,published:0},EVENT:{total:0,published:0},ARTICLE:{total:0,published:0},FAQ:{total:0,published:0},SETTINGS:{total:0,published:0}};
  for(const row of siteRows){
   const area=siteArea(row.kind,row.draftRevision?.data);
   if(!area||!permits(user,area))continue;
   if(row.kind==="PAGE"){
    const group=typeof row.draftRevision?.data==="object"&&row.draftRevision?.data&&"group" in row.draftRevision.data?String((row.draftRevision.data as {group?:unknown}).group||""):"";
    if(!group)continue;
    const bucket=pagesByGroup[group]??(pagesByGroup[group]={total:0,published:0});
    bucket.total++;
    if(row.publishedRevisionId)bucket.published++;
    continue;
   }
   const bucket=entriesByKind[row.kind];
   if(!bucket)continue;
   bucket.total++;
   if(row.publishedRevisionId)bucket.published++;
  }
  return reply({
   aboutPages:aboutPages.map(p=>({id:p.id,slug:p.slug,title:p.draftRevision?.title||p.slug,navOrder:p.draftRevision?.navOrder??99,published:!!p.publishedRevisionId,hasDraftChanges:!!p.publishedRevisionId&&p.draftRevisionId!==p.publishedRevisionId})).sort((a,b)=>a.navOrder-b.navOrder||a.title.localeCompare(b.title)),
   mediaCount,
   sourcesToReview,
   taxonomy:{faculties,units,semesters,subjectsTotal,subjectsPublished,subjectsDraft,importsPending},
   papers:{total:papersTotal,published:papersPublished},
   resources,
   site:{pagesByGroup,entriesByKind},
   ...(permits(user,"inbox")?{enquiries:{total:enquiryTotal,newCount:enquiryNew}}:{})
  });
 }
 if(resource==="pages"){
  if(!id)return reply(await db.aboutPage.findMany({include:{draftRevision:true,publishedRevision:true},orderBy:{updatedAt:"desc"}}));
  const page=await db.aboutPage.findUnique({where:{id},include:{draftRevision:{include:revisionInclude},revisions:{orderBy:{createdAt:"desc"},select:{id:true,title:true,createdAt:true,author:{select:{name:true}}}}}});
  if(!page)throw new HttpError(404,"Page not found.");
  return reply({...page,document:page.draftRevision?toDocument(page.draftRevision):null});
 }
 if(resource==="media")return reply(await db.media.findMany({include:{_count:{select:{usages:true,resourceUsages:true,siteUsages:true}}},orderBy:{createdAt:"desc"}}));
 if(resource==="sources")return reply(await db.sourceRecord.findMany({orderBy:{url:"asc"}}));
 if(resource==="audit"){return reply(await db.auditLog.findMany({where:permits(user,"users")?{}:elevated(user.role)?{action:{notIn:["CREATE_INVITATION","RESEND_INVITATION","REVOKE_INVITATION","INVITATION_EMAIL_SENT","INVITATION_EMAIL_FAILED","ACCEPT_INVITATION","BOOTSTRAP_ADMINISTRATOR","UPDATE_ADMINISTRATOR","PASSWORD_RESET_REQUESTED","PASSWORD_RESET_EMAIL_FAILED","PASSWORD_RESET_COMPLETED"]}}:{action:{in:["CREATE_PAGE","SAVE_DRAFT","PUBLISH","UNPUBLISH","RESTORE","DELETE_PAGE","UPLOAD_MEDIA","EDIT_MEDIA","DELETE_MEDIA","REVIEW_SOURCE","IMPORT_PAGE","IMPORT_SOURCE_LINKS","SAVE_SITE_DRAFT","CREATE_SITE_ENTRY","PUBLISH_SITE_ENTRY","UNPUBLISH_SITE_ENTRY","RESTORE_SITE_ENTRY","DELETE_SITE_ENTRY","IMPORT_SITE_ENTRY"]}},take:200,orderBy:{createdAt:"desc"},include:{actor:{select:{name:true,email:true}}}}))}
 if(resource==="invitations"){return reply({invitations:await db.invitation.findMany({select:invitationSelect,orderBy:{createdAt:"desc"}}),email:emailConfiguration()})}
 if(resource==="users"){return reply(await db.administrator.findMany({select:accountSelect,orderBy:{name:"asc"}}))}
 throw new HttpError(404,"Endpoint not found.");
 }catch(e){return errorResponse(e)}}
async function mutate(request:Request,context:Context){try{
 checkOrigin(request);const [resource,id,action]=(await context.params).path;
 const user=await authorize();
 const area=resourceAreas[resource];if(!area)throw new HttpError(404,"Endpoint not found.");
 requireAccess(user,area,resource==="sources"||request.method==="DELETE"||resource==="media"&&id||resource==="pages"&&action?"publish":"edit");
 await rateLimit("mutation:"+user.id,200);
 if(resource==="media"&&request.method==="POST"){
  const bytes=await readBody(request,6*1024*1024);
  const form=await new Request(request.url,{method:"POST",headers:{"content-type":request.headers.get("content-type")||""},body:bytes}).formData();
  const file=form.get("file");if(!(file instanceof File))throw new HttpError(422,"Choose a file.");
  const meta=z.object({alt:z.string().trim().min(1).max(240),rights:z.string().trim().min(8).max(1000),sourceUrl:safeUrl}).parse(Object.fromEntries(["alt","rights","sourceUrl"].map(k=>[k,form.get(k)||""])));
  const media=await storeMedia(Buffer.from(await file.arrayBuffer()),{...meta,originalName:file.name},file.type);
  await db.auditLog.create({data:{actorId:user.id,action:"UPLOAD_MEDIA",entityId:media.id,detail:media.alt}});return reply(media);
 }
 const body=await jsonBody(request);
 if(resource==="pages"){
  if(!action&&request.method!=="DELETE"){
   const input=pageInput.parse(body);if(reservedSlugs.has(input.slug))throw new HttpError(422,"This address is reserved by an existing service.");
   return reply(await savePage(id||null,input.slug,input.version,input.document,user.id));
  }
  const input=z.object({version:z.number().int(),confirm:z.string().optional(),revisionId:z.string().optional()}).parse(body);
  const result=await db.$transaction(async tx=>{
   const page=await tx.aboutPage.findUnique({where:{id}});if(!page)throw new HttpError(404,"Page not found.");
   if(page.version!==input.version)throw new HttpError(409,"Page changed. Reload before continuing.");
   if(request.method==="DELETE"){
    if(input.confirm!==page.slug)throw new HttpError(422,"Type the page address to confirm deletion.");
    // Lock the row through the same version guard used by saves and publishing.
    const lock=await tx.aboutPage.updateMany({where:{id,version:input.version},data:{version:{increment:1}}});if(!lock.count)throw new HttpError(409,"Page changed.");
    await tx.aboutPage.delete({where:{id}});
   }else{
    let data;
    if(action==="publish"){if(!page.draftRevisionId)throw new HttpError(422,"Save a draft first.");data={publishedRevisionId:page.draftRevisionId}}
    else if(action==="unpublish")data={publishedRevisionId:null};
    else if(action==="restore"){
     const revision=await tx.pageRevision.findFirst({where:{id:input.revisionId||"",pageId:id}});if(!revision)throw new HttpError(404,"Revision not found.");data={draftRevisionId:revision.id};
    }else throw new HttpError(404,"Action not found.");
    const updated=await tx.aboutPage.updateMany({where:{id,version:input.version},data:{...data,version:{increment:1}}});if(!updated.count)throw new HttpError(409,"Page changed.");
   }
   await tx.auditLog.create({data:{actorId:user.id,action:request.method==="DELETE"?"DELETE_PAGE":action!.toUpperCase(),entityId:id,detail:page.slug}});
   return {ok:true};
  });
  revalidatePath("/","layout");
  return reply(result);
 }
 if(resource==="media"&&id){
  if(request.method==="DELETE"){
   const input=z.object({confirm:z.literal("DELETE")}).parse(body);void input;
   const media=await db.$transaction(async tx=>{const m=await tx.media.delete({where:{id}});await tx.auditLog.create({data:{actorId:user.id,action:"DELETE_MEDIA",entityId:id,detail:m.alt}});return m});
   await unlink(pathModule.join(mediaRoot(),media.filename)).catch(()=>{});return reply({ok:true});
  }
  const input=z.object({alt:z.string().trim().min(1).max(240),rights:z.string().trim().min(8).max(1000),sourceUrl:safeUrl}).parse(body);
  return reply(await db.$transaction(async tx=>{const media=await tx.media.update({where:{id},data:input});await tx.auditLog.create({data:{actorId:user.id,action:"EDIT_MEDIA",entityId:id,detail:input.alt}});return media}));
 }
 if(resource==="sources"&&id){
  const input=z.object({status:z.enum(["REVIEW","VERIFIED","OUTDATED","MISSING"]),findings:z.string().max(12000)}).parse(body);
  return reply(await db.$transaction(async tx=>{const source=await tx.sourceRecord.update({where:{id},data:{...input,reviewedAt:new Date(),reviewedBy:user.id}});await tx.auditLog.create({data:{actorId:user.id,action:"REVIEW_SOURCE",entityId:id,detail:input.status}});return source}));
 }
 if(resource==="invitations"){
  if(request.method!=="POST")throw new HttpError(405,"Use the invitation actions to manage invitations.");
  if(!id){await rateLimit("invitation-send:"+user.id,10);return reply(await issueInvitation(inviteInput.parse(body),user.id))}
  const existing=await db.invitation.findUnique({where:{id}});if(!existing)throw new HttpError(404,"Invitation not found.");
  if(action==="resend"){
   await rateLimit("invitation-send:"+user.id,10);
   if(existing.acceptedAt)throw new HttpError(409,"This invitation has already been accepted.");
   if(existing.revokedAt)throw new HttpError(409,"This invitation was revoked. Create a new invitation instead.");
   return reply(await issueInvitation({email:existing.email,name:existing.name,role:existing.role},user.id,{resendId:id}));
  }
  if(action==="revoke"){
   z.strictObject({confirm:z.literal("REVOKE")}).parse(body);
   await db.$transaction(async tx=>{
    const updated=await tx.invitation.updateMany({where:{id,acceptedAt:null,revokedAt:null},data:{revokedAt:new Date()}});
    if(!updated.count)throw new HttpError(409,"This invitation is already accepted or revoked.");
    await tx.auditLog.create({data:{actorId:user.id,action:"REVOKE_INVITATION",entityId:id,detail:existing.email}});
   });return reply({ok:true});
  }
  throw new HttpError(404,"Invitation action not found.");
 }
 if(resource==="users"){
  if(id&&action==="password-reset"&&request.method==="POST"){
   await rateLimit("staff-reset:"+user.id,10);
   await rateLimit("reset-recipient:"+id,4);
   await issuePasswordReset(id,user.id);
   return reply({ok:true});
  }
  if(!id||action||request.method!=="PUT")throw new HttpError(405,"Create accounts by sending an invitation through Access Control.");
  await updateAccount(id,user.id,body);
  return reply({ok:true});
 }

 throw new HttpError(404,"Endpoint not found.");
 }catch(e){return errorResponse(e)}}
export const POST=mutate;
export const PUT=mutate;
export const DELETE=mutate;
