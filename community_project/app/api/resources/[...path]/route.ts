import {z} from 'zod';
import {randomUUID,createHash} from 'node:crypto';
import {mkdir,writeFile,unlink} from 'node:fs/promises';
import path from 'node:path';
import {revalidatePath} from 'next/cache';
import {db} from '../../../../lib/db';
import {authorize,requireAccess,currentAdmin,checkOrigin,errorResponse,HttpError,jsonBody,readBody,rateLimit} from '../../../../lib/auth';
import {kinds,resourceData} from '../../../../lib/resources/schema';
import {settings,isSettingHiddenFor,subjectInclude,paperInclude,subjectPublic,visible,saveResource,savePaper,publishRecord,validateSubject,approveSubjectImport,approveImportRows} from '../../../../lib/resources/service';
import {csvCandidates,candidateFingerprint,type SubjectCandidate} from '../../../../lib/resources/imports';
import {validatePdf} from '../../../../lib/resources/pdf';
import {mediaRoot} from '../../../../lib/media';

import {permits} from "../../../../lib/accounts/permissions";

export const runtime='nodejs';
export const dynamic='force-dynamic';

type Context={params:Promise<{path:string[]}>};
const reply=(value:unknown)=>Response.json(value,{headers:{'Cache-Control':'private, no-store'}});
const publicKinds=['DATABASE','JOURNAL','EBOOK','COLLECTION','GOVERNMENT'] as const;
const settingKeys:Record<(typeof publicKinds)[number],string>={DATABASE:'databases',JOURNAL:'journals',EBOOK:'ebooks',COLLECTION:'collections',GOVERNMENT:'government-publications'};

const taxonomyAreas=['faculties','units','semesters','subjects','imports'];

export async function GET(request:Request,context:Context){
 try{
  const parts=(await context.params).path;
  const admin=parts[0]==='admin';
  const [resource,id]=admin?parts.slice(1):parts;
  const query=new URL(request.url).searchParams;
  const user=admin?await authorize():await currentAdmin();
  if(admin&&user){
   if(taxonomyAreas.includes(resource))requireAccess(user,'taxonomy');
   if(resource==='categories'&&!permits(user,'resources'))requireAccess(user,'settings');
   if(resource==='papers'||resource==='assets')requireAccess(user,'papers');
   if(resource==='taxonomy'&&!permits(user,'papers'))requireAccess(user,'taxonomy');
  }

  if(resource==='taxonomy'){
   return reply({
    faculties:await db.faculty.findMany({where:admin?{}:{archived:false},orderBy:{order:'asc'}}),
    units:await db.academicUnit.findMany({where:admin?{}:{archived:false,faculty:{archived:false}},orderBy:[{order:'asc'},{name:'asc'}]}),
    semesters:await db.semester.findMany({where:admin?{}:{archived:false,faculty:{archived:false}},orderBy:[{order:'asc'},{number:'asc'}]}),
    subjects:admin?await db.subject.findMany({include:subjectInclude,orderBy:[{order:'asc'},{code:'asc'},{name:'asc'}]}):[]
   });
  }

  if(resource==='settings'){
   const values=await settings(user?.role,true);
   return reply(Object.fromEntries(Object.entries(values).map(([key,{reviewNotes,...data}])=>{void reviewNotes;return [key,data]})));
  }

  if(admin&&resource==='assets'){
   return reply(await db.paperAsset.findMany({select:{id:true,originalName:true,size:true,_count:{select:{revisions:true}}},orderBy:{createdAt:'desc'}}));
  }

  if(resource==='categories'){
   return reply(await db.resourceCategory.findMany({where:admin?{}:{archived:false},orderBy:{order:'asc'}}));
  }

  if(resource==='papers'){
   if(admin){
    if(id){
     const p=await db.pastPaper.findUnique({where:{id},include:{draftRevision:{include:paperInclude},publishedRevision:{include:paperInclude},revisions:{orderBy:{createdAt:'desc'}}}});
     if(!p)throw new HttpError(404,'Paper not found.');
     return reply(p);
    }
    return reply(await db.pastPaper.findMany({include:{draftRevision:{include:paperInclude},publishedRevision:{include:paperInclude}},orderBy:{updatedAt:'desc'}}));
   }
   const config=(await settings())['past-papers'];
   if(isSettingHiddenFor(config,user?.role))return reply({total:0,page:1,pages:0,items:[]});
   const page=Math.max(1,Math.min(10000,Number(query.get('page'))||1));
   const q=(query.get('q')||'').slice(0,200);
   const year=query.get('year')?Number(query.get('year')):undefined;
   const subject={
    ...subjectPublic,
    ...(query.get('faculty')?{facultyId:query.get('faculty')!}:{}),
    ...(query.get('semester')?{semesterId:query.get('semester')!}:{}),
    ...(query.get('unit')?{unitId:query.get('unit')!}:{}),
    ...(q?{AND:[{OR:[{name:{contains:q,mode:'insensitive' as const}},{code:{contains:q,mode:'insensitive' as const}}]}]}:{})
   };
   const where={archived:false,publishedRevision:{is:{visibility:{in:visible(user?.role) as ('PUBLIC'|'STAFF_ONLY'|'ADMIN_ONLY')[]},subject,...(year&&Number.isInteger(year)?{year}:{})}}};
   const [total,rows]=await Promise.all([
    db.pastPaper.count({where}),
    db.pastPaper.findMany({where,include:{publishedRevision:{include:paperInclude}},orderBy:[{publishedRevision:{year:'desc'}},{updatedAt:'desc'}],skip:(page-1)*12,take:12})
   ]);
   return reply({
    total,page,pages:Math.ceil(total/12),
    items:rows.map(p=>{
     const r=p.publishedRevision!;
     return {
      id:p.id,year:r.year,academicYear:r.academicYear,examType:r.examType,sitting:r.sitting,description:r.description,
      subject:{code:r.subject.code,name:r.subject.name,faculty:r.subject.faculty.name,semester:r.subject.semester?.name,unit:r.subject.unit?.name},
      fileUrl:'/papers/files/'+r.assetId
     };
    })
   });
  }

  if(resource==='entries'){
   if(admin){
    if(id){
     const entry=await db.resourceEntry.findUnique({where:{id},include:{draftRevision:true,publishedRevision:true,revisions:{orderBy:{createdAt:'desc'}}}});
     if(!entry)throw new HttpError(404,'Resource not found.');
     requireAccess(user!,entry.kind==='SETTING'?'settings':'resources');
     return reply(entry);
    }
    const kindParam=query.get('kind')?z.enum(kinds).parse(query.get('kind')):undefined;
    requireAccess(user!,kindParam==='SETTING'?'settings':'resources');
    return reply(await db.resourceEntry.findMany({where:kindParam?{kind:kindParam}:{kind:{not:'SETTING'}},include:{draftRevision:true,publishedRevision:true},orderBy:{updatedAt:'desc'}}));
   }
   const kind=z.enum(publicKinds).parse(query.get('kind'));
   const pageConfig=(await settings())[settingKeys[kind]];
   if(isSettingHiddenFor(pageConfig,user?.role))return reply([]);
   const hiddenCategories=await db.resourceCategory.findMany({where:{kind,archived:true},select:{name:true}});
   const rows=await db.resourceEntry.findMany({where:{kind,archived:false,publishedRevisionId:{not:null}},include:{publishedRevision:true}});
   return reply(
    rows.map(r=>{const {reviewNotes,...data}=resourceData.parse(r.publishedRevision!.data);void reviewNotes;return {id:r.id,...data}})
     .filter(r=>visible(user?.role).includes(r.visibility)&&!r.hidden&&!hiddenCategories.some(c=>c.name===r.category))
     .sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title))
   );
  }

  if(!admin)throw new HttpError(404,'Endpoint not found.');
  if(resource==='faculties')return reply(await db.faculty.findMany({orderBy:{order:'asc'}}));
  if(resource==='units')return reply(await db.academicUnit.findMany({include:{faculty:true},orderBy:[{order:'asc'},{name:'asc'}]}));
  if(resource==='semesters')return reply(await db.semester.findMany({include:{faculty:true},orderBy:[{facultyId:'asc'},{order:'asc'},{number:'asc'}]}));
  if(resource==='subjects')return reply(await db.subject.findMany({include:subjectInclude,orderBy:[{order:'asc'},{code:'asc'},{name:'asc'}]}));
  if(resource==='imports')return reply(await db.subjectImport.findMany({where:query.get('status')?{status:query.get('status')!}:{},orderBy:{createdAt:'desc'},take:5000}));
  throw new HttpError(404,'Endpoint not found.');
 }catch(error){
  return errorResponse(error);
 }
}

async function mutate(request:Request,context:Context){
 try{
  const parts=(await context.params).path;
  if(parts[0]!=='admin')throw new HttpError(404,'Endpoint not found.');
  checkOrigin(request);
  const [resource,id,action]=parts.slice(1);
  const user=await authorize();
  const level=action||request.method==='DELETE'?'publish':'edit';
  if(taxonomyAreas.includes(resource))requireAccess(user,'taxonomy');
  if(resource==='categories')requireAccess(user,'settings');
  if(resource==='papers'||resource==='assets')requireAccess(user,'papers',level);
  await rateLimit('resources-mutation:'+user.id,300);

  if(resource==='assets'&&request.method==='POST'){
   const bytes=await readBody(request,26*1024*1024);
   const form=await new Request(request.url,{method:'POST',headers:{'content-type':request.headers.get('content-type')||''},body:bytes}).formData();
   const file=form.get('file');
   if(!(file instanceof File)||file.type!=='application/pdf')throw new HttpError(422,'Choose a PDF document.');
   const rights=z.string().trim().min(8).max(1000).parse(form.get('rights'));
   const buffer=Buffer.from(await file.arrayBuffer());
   await validatePdf(buffer);
   await mkdir(path.join(mediaRoot(),'papers'),{recursive:true,mode:0o700});
   const filename=randomUUID()+'.pdf';
   await writeFile(path.join(mediaRoot(),'papers',filename),buffer,{mode:0o600,flag:'wx'});
   try{
    return reply(await db.$transaction(async tx=>{
     const asset=await tx.paperAsset.create({data:{filename,originalName:path.basename(file.name).slice(0,240),size:buffer.length,checksum:createHash('sha256').update(buffer).digest('hex'),rights}});
     await tx.auditLog.create({data:{actorId:user.id,action:'PAPER_UPLOAD_PDF',entityId:asset.id,detail:'Validated PDF; '+buffer.length+' bytes'}});
     return {id:asset.id,originalName:asset.originalName,size:asset.size};
    }));
   }catch(e){
    await unlink(path.join(mediaRoot(),'papers',filename)).catch(()=>{});
    throw e;
   }
  }

  const body=await jsonBody(request,2_000_000);

  if(resource==='entries'||resource==='papers'){
   if(action||request.method==='DELETE'){
    if(!id)throw new HttpError(404,'Record not found.');
    if(resource==='entries'){
     const entry=await db.resourceEntry.findUnique({where:{id},select:{kind:true}});
     if(!entry)throw new HttpError(404,'Resource not found.');
     requireAccess(user,entry.kind==='SETTING'?'settings':'resources',level);
    }
    const input=z.object({version:z.number().int(),confirm:z.string().optional(),revisionId:z.string().optional()}).parse(body);
    const result=await publishRecord(resource,id,request.method==='DELETE'?'delete':action,input.version,user.id,input.confirm,input.revisionId);
    revalidatePath('/','layout');
    return reply(result);
   }
   if(resource==='entries')requireAccess(user,body.kind==='SETTING'?'settings':'resources');
   const version=z.number().int().parse(body.version);
   const saved=resource==='entries'
    ?await saveResource(id||null,z.enum(kinds).parse(body.kind),z.string().trim().min(1).max(240).parse(body.key),version,body.document,user.id)
    :await savePaper(id||null,version,body.document,user.id);
   revalidatePath('/','layout');
   return reply(saved);
  }

  if(resource==='assets'&&id&&request.method==='DELETE'){
   z.object({confirm:z.literal('DELETE')}).parse(body);
   const asset=await db.paperAsset.delete({where:{id}});
   await unlink(path.join(mediaRoot(),'papers',asset.filename)).catch(()=>{});
   await db.auditLog.create({data:{actorId:user.id,action:'PAPER_DELETE_UNUSED_PDF',entityId:id,detail:asset.originalName}});
   return reply({ok:true});
  }

  if(resource==='imports'){
   if(!id){
    const csv=z.string().max(1_500_000).parse(body.csv);
    const approveAll=body.approveAll===true;
    const publish=body.publish===true;
    const batch='CSV '+new Date().toISOString();
    let candidates:SubjectCandidate[];
    try{candidates=csvCandidates(csv)}catch(e){throw new HttpError(422,(e as Error).message||'Invalid CSV file.')}
    const [faculties,semesters]=await Promise.all([db.faculty.findMany(),db.semester.findMany()]);
    const facultyBySlug=new Map(faculties.map(f=>[f.slug,f]));
    const semesterByKey=new Map(semesters.map(s=>[`${s.facultyId}|${s.number}`,s]));
    let added=0;
    const touchedRows:Awaited<ReturnType<typeof db.subjectImport.findMany>>=[];
    for(const candidate of candidates){
     const key=candidateFingerprint(candidate);
     const record=await db.subjectImport.upsert({where:{fingerprint:key},update:{},create:{fingerprint:key,batch,proposed:candidate,sourceUrl:candidate.sourceUrls[0]||'',findings:candidate.reviewNotes}});
     if(record.batch===batch)added++;
     touchedRows.push(record);
    }
    const uniqueBatchIds=[...new Set(touchedRows.map(r=>r.id))];
    const uniqueReviewRows=[...new Map(touchedRows.filter(r=>r.status==='REVIEW').map(r=>[r.id,r])).values()];
    const ready=uniqueReviewRows.filter(r=>{
     const p=r.proposed as unknown as SubjectCandidate;
     const f=facultyBySlug.get(p.facultySlug);
     return !!f&&!!p.code?.trim()&&!!p.semester&&semesterByKey.has(`${f.id}|${p.semester}`);
    }).length;
    const incomplete=uniqueReviewRows.length-ready;
    await db.auditLog.create({data:{actorId:user.id,action:'SUBJECT_CSV_PREVIEW',entityId:batch,detail:`${candidates.length} rows; ${added} new; ${ready} ready; ${incomplete} incomplete`}});
    if(approveAll&&uniqueReviewRows.length){
     const approvalResult=await approveImportRows(uniqueReviewRows,publish,user.id,batch);
     revalidatePath('/','layout');
     return reply({rows:candidates.length,added,batch,ready,incomplete,reviewIds:[],batchIds:uniqueBatchIds,approvalResult});
    }
    return reply({rows:candidates.length,added,batch,ready,incomplete,reviewIds:uniqueReviewRows.map(r=>r.id),batchIds:uniqueBatchIds});
   }
   if(id==='approve-bulk'&&request.method==='POST'){
    const input=z.object({ids:z.array(z.string().min(1)).min(1).max(200),publish:z.boolean().default(false)}).parse(body);
    const rows=await db.subjectImport.findMany({where:{id:{in:input.ids},status:'REVIEW'}});
    const result=await approveImportRows(rows,input.publish,user.id,'Selected '+rows.length);
    revalidatePath('/','layout');
    return reply(result);
   }
   if(id==='approve-all'&&request.method==='POST'){
    const input=z.object({ids:z.array(z.string().min(1)).max(3000).optional(),batch:z.string().max(240).optional(),facultySlug:z.string().max(80).optional(),q:z.string().max(200).optional(),publish:z.boolean().default(false)}).parse(body);
    const queryLower=(input.q||'').trim().toLowerCase();
    const candidates=await db.subjectImport.findMany({where:{status:'REVIEW',...(input.ids?.length?{id:{in:input.ids}}:input.batch?{batch:input.batch}:{})}});
    const filtered=candidates.filter(r=>{
     const p=r.proposed as unknown as SubjectCandidate;
     if(input.facultySlug&&p.facultySlug!==input.facultySlug)return false;
     if(queryLower&&!JSON.stringify(r).toLowerCase().includes(queryLower))return false;
     return true;
    });
    const label=input.batch||(input.facultySlug?`Faculty ${input.facultySlug}`:'All pending imports');
    const result=await approveImportRows(filtered,input.publish,user.id,label);
    revalidatePath('/','layout');
    return reply(result);
   }
   if(id==='clear-selected'&&request.method==='POST'){
    const input=z.object({ids:z.array(z.string().min(1)).min(1).max(3000),csvOnly:z.boolean().default(false),confirm:z.literal('CLEAR')}).parse(body);
    const deleted=await db.$transaction(async tx=>{
     const res=await tx.subjectImport.deleteMany({where:{id:{in:input.ids},...(input.csvOnly?{batch:{startsWith:'CSV '}}:{})}});
     await tx.auditLog.create({data:{actorId:user.id,action:'SUBJECT_IMPORT_CLEAR',entityId:'selected',detail:`${res.count} import record(s) cleared${input.csvOnly?' (CSV only)':''}`}});
     return res.count;
    });
    return reply({deleted});
   }
   if(id==='clear-all'&&request.method==='POST'){
    const input=z.object({batch:z.string().max(240).optional(),status:z.enum(['REVIEW','APPROVED','REJECTED','ALL']).default('ALL'),facultySlug:z.string().max(80).optional(),q:z.string().max(200).optional(),source:z.enum(['ALL','CSV','OFFICIAL']).optional(),csvOnly:z.boolean().default(true),incompleteOnly:z.boolean().default(false),confirm:z.literal('CLEAR')}).parse(body);
    const source=input.source??(input.batch?'ALL':input.csvOnly?'CSV':'ALL');
    const queryLower=(input.q||'').trim().toLowerCase();
    const whereSource=input.batch?{batch:input.batch}:source==='CSV'?{batch:{startsWith:'CSV '}}:source==='OFFICIAL'?{NOT:{batch:{startsWith:'CSV '}}}:{};
    const [rows,faculties,semesters]=await Promise.all([
     db.subjectImport.findMany({where:{...(input.status!=='ALL'?{status:input.status}:{}),...whereSource}}),
     input.incompleteOnly?db.faculty.findMany():Promise.resolve([]),
     input.incompleteOnly?db.semester.findMany():Promise.resolve([])
    ]);
    const facultyBySlug=new Map(faculties.map(f=>[f.slug,f]));
    const semesterByKey=new Set(semesters.map(s=>`${s.facultyId}|${s.number}`));
    const targetIds=rows.filter(r=>{
     const p=r.proposed as unknown as SubjectCandidate;
     if(input.facultySlug&&p.facultySlug!==input.facultySlug)return false;
     if(queryLower&&!JSON.stringify(r).toLowerCase().includes(queryLower))return false;
     if(input.incompleteOnly){
      const f=facultyBySlug.get(p.facultySlug);
      const isReady=!!f&&!!p.code?.trim()&&!!p.semester&&semesterByKey.has(`${f.id}|${p.semester}`);
      if(isReady)return false;
     }
     return true;
    }).map(r=>r.id);
    const deleted=await db.$transaction(async tx=>{
     const res=targetIds.length?await tx.subjectImport.deleteMany({where:{id:{in:targetIds}}}):{count:0};
     await tx.auditLog.create({data:{actorId:user.id,action:'SUBJECT_IMPORT_CLEAR_ALL',entityId:input.batch||(input.incompleteOnly?'incomplete-imports':source==='CSV'?'csv-imports':'filtered-imports'),detail:`${res.count} import record(s) cleared; status=${input.status}; source=${source}; incompleteOnly=${input.incompleteOnly}`}});
     return res.count;
    });
    return reply({deleted});
   }
   if(action==='reject'){
    await db.$transaction(async tx=>{
     await tx.subjectImport.update({where:{id},data:{status:'REJECTED',reviewedAt:new Date(),reviewedBy:user.id}});
     await tx.auditLog.create({data:{actorId:user.id,action:'SUBJECT_IMPORT_REJECT',entityId:id,detail:'Administrator rejected candidate'}});
    });
    return reply({ok:true});
   }
   if(action==='approve'){
    const res=await approveSubjectImport(id,body.document,!!body.publish,user.id);
    revalidatePath('/','layout');
    return reply(res);
   }
  }

  if(['faculties','units','semesters','subjects','categories'].includes(resource)){
   if(resource==='subjects'&&id==='bulk-status'&&request.method==='POST'){
    const input=z.object({
     status:z.enum(['DRAFT','PUBLISHED','ARCHIVED']),
     ids:z.array(z.string().min(1)).max(5000).optional(),
     facultyId:z.string().max(240).optional(),
     currentStatus:z.enum(['DRAFT','PUBLISHED','ARCHIVED']).optional(),
     q:z.string().max(200).optional()
    }).parse(body);
    const queryLower=(input.q||'').trim().toLowerCase();
    const candidates=await db.subject.findMany({
     where:{
      ...(input.ids?.length?{id:{in:input.ids}}:{}),
      ...(input.facultyId?{facultyId:input.facultyId}:{}),
      ...(input.currentStatus?{status:input.currentStatus}:{})
     },
     include:subjectInclude
    });
    const matched=queryLower?candidates.filter(s=>JSON.stringify(s).toLowerCase().includes(queryLower)):candidates;
    let skipped=0;
    const targetIds=matched.filter(s=>{
     if(input.status==='PUBLISHED'&&(!s.code.trim()||!s.semester||s.faculty.archived||s.semester.archived||s.unit?.archived)){
      skipped++;return false;
     }
     return true;
    }).map(s=>s.id);
    const updated=await db.$transaction(async tx=>{
     const res=targetIds.length?await tx.subject.updateMany({where:{id:{in:targetIds}},data:{status:input.status}}):{count:0};
     await tx.auditLog.create({
      data:{actorId:user.id,action:'SUBJECT_BULK_STATUS',entityId:input.status,detail:`${res.count} subject(s) set to ${input.status}${skipped?` (${skipped} skipped)`:''}`}
     });
     return res.count;
    });
    revalidatePath('/','layout');
    return reply({updated,skipped});
   }
   if(request.method==='DELETE'){
    if(!id)throw new HttpError(404,'Record not found.');
    z.object({confirm:z.literal('DELETE')}).parse(body);
    await db.$transaction(async tx=>{
     if(resource==='faculties')await tx.faculty.delete({where:{id}});
     if(resource==='units')await tx.academicUnit.delete({where:{id}});
     if(resource==='semesters')await tx.semester.delete({where:{id}});
     if(resource==='subjects')await tx.subject.delete({where:{id}});
     if(resource==='categories')await tx.resourceCategory.delete({where:{id}});
     await tx.auditLog.create({data:{actorId:user.id,action:'RESOURCE_TAXONOMY_DELETE',entityId:id,detail:resource}});
    });
    revalidatePath('/','layout');
    return reply({ok:true});
   }
   const short=z.string().trim().min(1).max(240);
   const order=z.number().int().min(0).max(9999);
   const archive=z.boolean();
   let data:unknown;
   if(resource==='faculties')data=z.object({name:short,slug:z.string().regex(/^[a-z0-9-]+$/).max(80),order,archived:archive}).parse(body);
   if(resource==='units')data=z.object({name:short,facultyId:short,kind:z.enum(['DEPARTMENT','PROGRAMME']),order,archived:archive}).parse(body);
   if(resource==='semesters')data=z.object({name:short,facultyId:short,number:z.number().int().min(1).max(99),order,archived:archive}).parse(body);
   if(resource==='subjects')data=await validateSubject(body);
   if(resource==='categories')data=z.object({kind:z.enum(kinds),name:short,order,archived:archive}).parse(body);
   const result=await db.$transaction(async tx=>{
    let record;
    if(resource==='faculties'){const input=data as Parameters<typeof tx.faculty.create>[0]['data'];record=id?await tx.faculty.update({where:{id},data:input}):await tx.faculty.create({data:input})}
    if(resource==='units'){const input=data as Parameters<typeof tx.academicUnit.create>[0]['data'];record=id?await tx.academicUnit.update({where:{id},data:input}):await tx.academicUnit.create({data:input})}
    if(resource==='semesters'){const input=data as Parameters<typeof tx.semester.create>[0]['data'];record=id?await tx.semester.update({where:{id},data:input}):await tx.semester.create({data:input})}
    if(resource==='subjects'){const input=data as Parameters<typeof tx.subject.create>[0]['data'];record=id?await tx.subject.update({where:{id},data:input}):await tx.subject.create({data:input})}
    if(resource==='categories'){const input=data as Parameters<typeof tx.resourceCategory.create>[0]['data'];record=id?await tx.resourceCategory.update({where:{id},data:input}):await tx.resourceCategory.create({data:input})}
    await tx.auditLog.create({data:{actorId:user.id,action:'RESOURCE_TAXONOMY_SAVE',entityId:record!.id,detail:resource}});
    return record;
   });
   revalidatePath('/','layout');
   return reply(result);
  }
  throw new HttpError(404,'Endpoint not found.');
 }catch(error){
  return errorResponse(error);
 }
}

export const POST=mutate;
export const PUT=mutate;
export const DELETE=mutate;
