import {db} from '../db';
import {HttpError} from '../auth';
import {resourceData,resourceMediaIds,subjectInput,subjectIdentity,paperInput,paperIdentity,type ResourceData} from './schema';
import type {SubjectCandidate} from './imports';
import type {Prisma,ResourceKind,Role,SubjectImport} from '@prisma/client';

export const subjectInclude={faculty:true,semester:true,unit:true};
export const paperInclude={subject:{include:subjectInclude},asset:{select:{id:true,originalName:true,size:true,rights:true}}};

export function visible(role?:Role){
 return (role==='ADMIN'||role==='SUPER_ADMIN')?['PUBLIC','STAFF_ONLY','ADMIN_ONLY']:role?['PUBLIC','STAFF_ONLY']:['PUBLIC'];
}

export const subjectPublic:Prisma.SubjectWhereInput={
 status:'PUBLISHED',
 faculty:{archived:false},
 semester:{is:{archived:false}},
 OR:[{unitId:null},{unit:{archived:false}}]
};

export function paperPublic(role?:Role):Prisma.PastPaperWhereInput{
 return {archived:false,publishedRevision:{is:{visibility:{in:visible(role) as ('PUBLIC'|'STAFF_ONLY'|'ADMIN_ONLY')[]},subject:subjectPublic}}};
}

export async function settings(role?:Role,respectVisibility=false):Promise<Record<string,ResourceData>>{
 const rows=await db.resourceEntry.findMany({where:{kind:'SETTING',archived:false,publishedRevisionId:{not:null}},include:{publishedRevision:true}});
 const allowed=visible(role);
 const entries=rows
  .map(r=>[r.key.replace(/^setting:/,''),resourceData.parse(r.publishedRevision!.data)] as const)
  .filter(([,data])=>!respectVisibility||allowed.includes(data.visibility));
 return Object.fromEntries(entries);
}

export function isSettingHiddenFor(config:ResourceData|undefined,role?:Role){
 if(!config)return false;
 return !!config.hidden||!visible(role).includes(config.visibility);
}

export async function validateSubject(raw:unknown){
 const input=subjectInput.parse(raw);
 const [faculty,semester,unit]=await Promise.all([
  db.faculty.findUnique({where:{id:input.facultyId}}),
  input.semesterId?db.semester.findUnique({where:{id:input.semesterId}}):null,
  input.unitId?db.academicUnit.findUnique({where:{id:input.unitId}}):null
 ]);
 if(!faculty||semester&&semester.facultyId!==input.facultyId||unit&&unit.facultyId!==input.facultyId||input.semesterId&&!semester||input.unitId&&!unit){
  throw new HttpError(422,'Choose a matching faculty, semester and programme/department.');
 }
 if(input.status==='PUBLISHED'&&(!input.code||!semester||faculty.archived||semester.archived||unit?.archived)){
  throw new HttpError(422,'A published subject needs a verified code and active faculty/semester.');
 }
 return {...input,identity:subjectIdentity(input)};
}

export async function saveResource(id:string|null,kind:ResourceKind,key:string,version:number,raw:unknown,actorId:string){
 const data=resourceData.parse(raw);
 const ids=resourceMediaIds(data);
 const media=await db.media.findMany({where:{id:{in:ids}}});
 if(media.length!==ids.length)throw new HttpError(422,'A selected media file does not exist.');
 for(const image of [data.imageId,data.originalImageId,data.uploadedImageId].filter(Boolean)){
  if(!media.find(m=>m.id===image)?.mimeType.startsWith('image/'))throw new HttpError(422,'Image fields require an image.');
 }
 return db.$transaction(async tx=>{
  const entry=id?await tx.resourceEntry.findUnique({where:{id}}):await tx.resourceEntry.create({data:{kind,key}});
  if(!entry)throw new HttpError(404,'Resource not found.');
  if(entry.kind!==kind||entry.key!==key)throw new HttpError(422,'Resource kind and key cannot be changed.');
  if(id&&entry.version!==version)throw new HttpError(409,'Resource changed. Reload before saving.');
  const revision=await tx.resourceRevision.create({
   data:{entryId:entry.id,authorId:actorId,data:data as Prisma.InputJsonValue,mediaUsages:{create:ids.map(mediaId=>({mediaId}))}}
  });
  const result=await tx.resourceEntry.updateMany({where:{id:entry.id,version:entry.version},data:{draftRevisionId:revision.id,version:{increment:1}}});
  if(!result.count)throw new HttpError(409,'Resource changed.');
  await tx.auditLog.create({data:{actorId,action:'RESOURCE_SAVE_DRAFT',entityId:entry.id,detail:kind+': '+data.title}});
  return {id:entry.id,version:entry.version+1};
 });
}

export async function savePaper(id:string|null,version:number,raw:unknown,actorId:string){
 const input=paperInput.parse(raw);
 const subject=await db.subject.findUnique({where:{id:input.subjectId},include:subjectInclude});
 if(!subject||!subject.semesterId)throw new HttpError(422,'Choose a subject with a verified semester.');
 if(!await db.paperAsset.findUnique({where:{id:input.assetId}}))throw new HttpError(422,'Upload a validated PDF first.');
 const config=await settings();
 const start=config['past-papers']?.startingYear||1996;
 if(input.year<start)throw new HttpError(422,'Examination year precedes the configured starting year.');
 return db.$transaction(async tx=>{
  const paper=id?await tx.pastPaper.findUnique({where:{id}}):await tx.pastPaper.create({data:{identity:paperIdentity(input)}});
  if(!paper)throw new HttpError(404,'Paper not found.');
  if(id&&paper.version!==version)throw new HttpError(409,'Paper changed. Reload before saving.');
  const revision=await tx.paperRevision.create({data:{paperId:paper.id,authorId:actorId,...input}});
  const changed=await tx.pastPaper.updateMany({
   where:{id:paper.id,version:paper.version},
   data:{identity:paperIdentity(input),draftRevisionId:revision.id,version:{increment:1}}
  });
  if(!changed.count)throw new HttpError(409,'Paper changed.');
  await tx.auditLog.create({data:{actorId,action:'PAPER_SAVE_DRAFT',entityId:paper.id,detail:subject.code+'; '+input.year+'; '+input.examType+'; '+input.sitting}});
  return {id:paper.id,version:paper.version+1};
 });
}

export async function publishRecord(resource:'papers'|'entries',id:string,action:string,version:number,actorId:string,confirm?:string,revisionId?:string){
 return db.$transaction(async tx=>{
  const paper=resource==='papers';
  const record=paper?await tx.pastPaper.findUnique({where:{id}}):await tx.resourceEntry.findUnique({where:{id}});
  if(!record)throw new HttpError(404,'Record not found.');
  if(record.version!==version)throw new HttpError(409,'Record changed. Reload first.');
  let data:Prisma.PastPaperUncheckedUpdateManyInput={version:{increment:1}};
  if(action==='delete'){
   const locked=paper?await tx.pastPaper.updateMany({where:{id,version},data:{version:{increment:1}}}):await tx.resourceEntry.updateMany({where:{id,version},data:{version:{increment:1}}});
   if(!locked.count)throw new HttpError(409,'Record changed.');
   if(confirm!=='DELETE')throw new HttpError(422,'Confirm deletion.');
   if(paper)await tx.pastPaper.delete({where:{id}});else await tx.resourceEntry.delete({where:{id}});
  }else{
   if(action==='publish'){
    if(!record.draftRevisionId)throw new HttpError(422,'Save a draft first.');
    if(paper){
     const revision=await tx.paperRevision.findUniqueOrThrow({where:{id:record.draftRevisionId},include:{subject:{include:subjectInclude}}});
     if(revision.subject.status!=='PUBLISHED'||revision.subject.faculty.archived||!revision.subject.semester||revision.subject.semester.archived||revision.subject.unit?.archived){
      throw new HttpError(422,'Publish the subject and activate its faculty/semester first.');
     }
    }
    data={...data,publishedRevisionId:record.draftRevisionId,archived:false};
   }else if(action==='unpublish'){
    data={...data,publishedRevisionId:null};
   }else if(action==='archive'){
    data={...data,publishedRevisionId:null,archived:true};
   }else if(action==='restore'){
    if(!revisionId)throw new HttpError(422,'Choose a revision to restore.');
    const valid=paper?await tx.paperRevision.findFirst({where:{id:revisionId,paperId:id}}):await tx.resourceRevision.findFirst({where:{id:revisionId,entryId:id}});
    if(!valid)throw new HttpError(404,'Revision not found.');
    data={...data,draftRevisionId:valid.id};
   }else{
    throw new HttpError(404,'Unknown publishing action.');
   }
   const changed=paper?await tx.pastPaper.updateMany({where:{id,version},data}):await tx.resourceEntry.updateMany({where:{id,version},data});
   if(!changed.count)throw new HttpError(409,'Record changed.');
  }
  await tx.auditLog.create({data:{actorId,action:(paper?'PAPER_':'RESOURCE_')+action.toUpperCase(),entityId:id,detail:'Version '+version}});
  return {ok:true};
 });
}

export async function approveSubjectImport(id:string,rawDocument:unknown,publish:boolean,actorId:string){
 const input=await validateSubject({...((rawDocument&&typeof rawDocument==='object')?rawDocument:{}),status:publish?'PUBLISHED':'DRAFT'});
 return db.$transaction(async tx=>{
  const row=await tx.subjectImport.findUniqueOrThrow({where:{id}});
  if(row.status==='APPROVED')throw new HttpError(409,'Candidate already approved.');
  const duplicate=await tx.subject.findUnique({where:{identity:input.identity}});
  const subject=duplicate||await tx.subject.create({data:input});
  await tx.subjectImport.update({where:{id},data:{status:'APPROVED',reviewedAt:new Date(),reviewedBy:actorId}});
  await tx.auditLog.create({
   data:{actorId,action:'SUBJECT_IMPORT_APPROVE',entityId:id,detail:duplicate?'Existing subject matched; no duplicate created':subject.code+' '+subject.name}
  });
  return {id:subject.id,duplicate:!!duplicate};
 });
}

export async function approveImportRows(rows:SubjectImport[],publish:boolean,actorId:string,batchLabel:string){
 const [faculties,semesters,units,existingSubjects]=await Promise.all([
  db.faculty.findMany(),
  db.semester.findMany(),
  db.academicUnit.findMany(),
  db.subject.findMany({select:{identity:true}})
 ]);
 const facultyBySlug=new Map(faculties.map(f=>[f.slug,f]));
 const semesterByKey=new Map(semesters.map(s=>[`${s.facultyId}|${s.number}`,s]));
 const unitByKey=new Map(units.map(u=>[`${u.facultyId}|${u.name.toLowerCase()}`,u]));
 const seenIdentities=new Set(existingSubjects.map(s=>s.identity));

 const toCreate:(Prisma.SubjectCreateManyInput)[]=[];
 const approveIds:string[]=[];
 let duplicates=0;
 let skipped=0;

 for(const row of rows){
  if(row.status!=='REVIEW')continue;
  const proposed=row.proposed as unknown as SubjectCandidate;
  const faculty=facultyBySlug.get(proposed.facultySlug);
  const semester=faculty&&proposed.semester?semesterByKey.get(`${faculty.id}|${proposed.semester}`):undefined;
  const unit=faculty
   ?(unitByKey.get(`${faculty.id}|${(proposed.programme||'').toLowerCase()}`)||unitByKey.get(`${faculty.id}|${(proposed.department||'').toLowerCase()}`))
   :undefined;
  if(!faculty||!semester||!proposed.code?.trim()){skipped++;continue}
  if(publish&&(faculty.archived||semester.archived||unit?.archived)){skipped++;continue}

  const parsed=subjectInput.safeParse({
   facultyId:faculty.id,
   semesterId:semester.id,
   unitId:unit?.id||null,
   code:proposed.code,
   name:proposed.name,
   sourceUrls:Array.isArray(proposed.sourceUrls)?proposed.sourceUrls:[],
   reviewNotes:row.findings||'',
   status:publish?'PUBLISHED':'DRAFT',
   order:0
  });
  if(!parsed.success){skipped++;continue}

  const identity=subjectIdentity(parsed.data);
  if(seenIdentities.has(identity)){
   duplicates++;
  }else{
   seenIdentities.add(identity);
   toCreate.push({...parsed.data,identity});
  }
  approveIds.push(row.id);
 }

 if(!approveIds.length){
  return {approved:0,duplicates:0,skipped};
 }

 return db.$transaction(async tx=>{
  if(toCreate.length){
   await tx.subject.createMany({data:toCreate,skipDuplicates:true});
  }
  const updated=await tx.subjectImport.updateMany({
   where:{id:{in:approveIds},status:'REVIEW'},
   data:{status:'APPROVED',reviewedAt:new Date(),reviewedBy:actorId}
  });
  await tx.auditLog.create({
   data:{
    actorId,
    action:'SUBJECT_IMPORT_APPROVE_ALL',
    entityId:batchLabel.slice(0,240),
    detail:`${updated.count} approved (${toCreate.length} created, ${duplicates} duplicate matched, ${skipped} incomplete skipped); status=${publish?'PUBLISHED':'DRAFT'}`
   }
  });
  return {approved:updated.count,duplicates,skipped};
 },{timeout:60000});
}
