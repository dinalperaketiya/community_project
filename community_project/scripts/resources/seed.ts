import {loadEnvConfig} from '@next/env';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {db} from '../../lib/db';
import {facultySeeds,defaultHeadings} from '../../lib/resources/catalogue';
import {emptyResource,resourceData} from '../../lib/resources/schema';
import {candidateFingerprint,type SubjectCandidate} from '../../lib/resources/imports';
import {storeMedia} from '../../lib/media';
import type {ResourceKind,Prisma} from '@prisma/client';

loadEnvConfig(process.cwd());

async function upsertAutoEntry(kind:ResourceKind,key:string,raw:unknown,publish:boolean){
 const data=resourceData.parse(raw);
 const existing=await db.resourceEntry.findUnique({where:{key},include:{revisions:{select:{authorId:true}}}});
 if(existing){
  // Never overwrite an entry created or edited by a human administrator.
  if(existing.revisions.some(r=>r.authorId!==null))return;
  const mediaIds=[data.imageId,data.documentId].filter(Boolean);
  await db.$transaction(async tx=>{
   const revision=await tx.resourceRevision.create({data:{entryId:existing.id,data:data as Prisma.InputJsonValue,mediaUsages:{create:mediaIds.map(mediaId=>({mediaId}))}}});
   await tx.resourceEntry.update({where:{id:existing.id},data:{draftRevisionId:revision.id,publishedRevisionId:publish?revision.id:null,archived:false}});
  });
  return;
 }
 const mediaIds=[data.imageId,data.documentId].filter(Boolean);
 await db.$transaction(async tx=>{
  const record=await tx.resourceEntry.create({data:{kind,key}});
  const revision=await tx.resourceRevision.create({data:{entryId:record.id,data:data as Prisma.InputJsonValue,mediaUsages:{create:mediaIds.map(mediaId=>({mediaId}))}}});
  await tx.resourceEntry.update({where:{id:record.id},data:{draftRevisionId:revision.id,...(publish?{publishedRevisionId:revision.id}:{})}});
  await tx.auditLog.create({data:{action:'RESOURCE_MIGRATION',entityId:record.id,detail:kind+'; '+data.title+(publish?'; published verified summary':'; review draft')}});
 });
}

async function ensureOfficialImage(sourceUrl:string,alt:string){
 const existing=await db.media.findFirst({where:{sourceUrl}});
 if(existing)return existing.id;
 try{
  const response=await fetch(sourceUrl,{redirect:'follow',signal:AbortSignal.timeout(15000)});
  if(!response.ok)return '';
  const mime=response.headers.get('content-type')?.split(';')[0].trim()||'image/jpeg';
  if(!['image/jpeg','image/png','image/webp'].includes(mime))return '';
  const buffer=Buffer.from(await response.arrayBuffer());
  const media=await storeMedia(buffer,{originalName:sourceUrl.split('/').pop()||'collection.jpg',alt,sourceUrl,rights:'Official SUSL Library website photograph; verify institutional reuse permission.'},mime);
  return media.id;
 }catch{
  return '';
 }
}

function normalizeDepartmentName(raw:string){
 const trimmed=raw.trim().replace(/\s+/g,' ');
 if(!trimmed)return '';
 if(trimmed===trimmed.toUpperCase()){
  return trimmed.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()).replace(/\bOf\b/g,'of').replace(/\bAnd\b/g,'and').replace(/\bIn\b/g,'in');
 }
 return trimmed;
}

async function main(){
 const facultyMap=new Map<string,string>();
 for(let order=0;order<facultySeeds.length;order++){
  const [slug,name]=facultySeeds[order];
  const faculty=await db.faculty.upsert({where:{slug},update:{},create:{slug,name,order}});
  facultyMap.set(slug,faculty.id);
  for(let number=1;number<=8;number++){
   await db.semester.upsert({where:{facultyId_number:{facultyId:faculty.id,number}},update:{},create:{facultyId:faculty.id,number,name:'Semester '+number,order:number}});
  }
 }

 const descriptions:Record<string,string>={
  catalogue:'Search books, authors, ISBNs and keywords in the university’s existing Koha catalogue.',
  repository:'Discover research and institutional publications in the university’s existing E-Repository.',
  'past-papers':'Find authorized examination papers by faculty, semester, subject and examination year.',
  databases:'Discover research platforms and scholarly database links. Access arrangements are shown for each verified resource.',
  journals:'Explore open-access and scholarly journal discovery platforms maintained by the library.',
  ebooks:'Find electronic books and open-access book collections by title, author, publisher or ISBN.',
  collections:'Explore the library’s lending, reference, permanent reference, periodical and special collections.',
  'government-publications':'Find information about government publications held by the library and authorized digital documents when available.'
 };
 for(const [pageKey,title] of Object.entries(defaultHeadings)){
  await upsertAutoEntry('SETTING','setting:'+pageKey,{
   ...emptyResource,title,description:descriptions[pageKey],pageKey,visibility:'PUBLIC',
   order:Object.keys(defaultHeadings).indexOf(pageKey),startingYear:1996,
   url:pageKey==='catalogue'?(process.env.NEXT_PUBLIC_KOHA_SEARCH_URL||'http://opac.lib.sab.ac.lk/cgi-bin/koha/opac-search.pl'):pageKey==='repository'?(process.env.NEXT_PUBLIC_REPOSITORY_SEARCH_URL||'http://repo.lib.sab.ac.lk:8080/xmlui/discover'):'',
   reviewNotes:pageKey==='past-papers'?'Public sharing requires institution-authorized PDFs. Staff-only access uses existing CMS staff sessions; patron authentication is not added.':''
  },true);
 }

 for(const kind of ['DATABASE','JOURNAL','EBOOK','COLLECTION','GOVERNMENT'] as const){
  const names=kind==='GOVERNMENT'
   ?['Acts','Gazettes','Bills','Parliamentary Publications','Circulars','Collection overview']
   :kind==='COLLECTION'
   ?['Lending','Reference','Permanent Reference','Periodicals','Special Collections','Other Collections']
   :['Open access','Institutional access — review','Electronic journals'];
  for(let order=0;order<names.length;order++){
   await db.resourceCategory.upsert({where:{kind_name:{kind,name:names[order]}},update:{},create:{kind,name:names[order],order}});
  }
 }

 const collected=JSON.parse(await readFile('.local/m3/subjects.json','utf8')) as {fetchedAt:string;candidates:SubjectCandidate[];findings:{url:string;status:string;detail:string}[]};
 const currentFingerprints=new Set<string>();
 let imported=0;
 for(const proposed of collected.candidates){
  const normalizedDept=normalizeDepartmentName(proposed.department);
  const candidate={...proposed,department:normalizedDept};
  const fingerprint=candidateFingerprint(candidate);
  currentFingerprints.add(fingerprint);
  if(await db.subjectImport.findUnique({where:{fingerprint}}))continue;
  await db.subjectImport.create({data:{fingerprint,batch:'Official public LMS/curricula '+collected.fetchedAt,proposed:candidate as unknown as Prisma.InputJsonValue,sourceUrl:candidate.sourceUrls[0]||'',findings:candidate.reviewNotes}});
  imported++;
 }
 // Remove untouched pending REVIEW imports from earlier uncleaned crawls (e.g. LMS test courses)
 await db.subjectImport.deleteMany({where:{status:'REVIEW',batch:{startsWith:'Official public LMS/curricula '},fingerprint:{notIn:[...currentFingerprints]}}});

 // Seed verified Departments & Degree Programmes extracted from official LMS / curricula
 const seenUnits=new Set<string>();
 let unitOrder=0;
 for(const c of collected.candidates){
  const facultyId=facultyMap.get(c.facultySlug);
  if(!facultyId)continue;
  const dept=normalizeDepartmentName(c.department);
  if(dept&&!/^Department of (?:SS|LAN|GEM|ELT|ES|CIS|DS|SE)$/i.test(dept)){
   const key=`${facultyId}|DEPARTMENT|${dept}`;
   if(!seenUnits.has(key)){
    seenUnits.add(key);
    await db.academicUnit.upsert({where:{facultyId_kind_name:{facultyId,kind:'DEPARTMENT',name:dept}},update:{},create:{facultyId,kind:'DEPARTMENT',name:dept,order:unitOrder++}});
   }
  }
  const prog=c.programme.trim();
  if(prog&&!/^BSc\.\s*Hons\s*\(/i.test(prog)){
   const key=`${facultyId}|PROGRAMME|${prog}`;
   if(!seenUnits.has(key)){
    seenUnits.add(key);
    await db.academicUnit.upsert({where:{facultyId_kind_name:{facultyId,kind:'PROGRAMME',name:prog}},update:{},create:{facultyId,kind:'PROGRAMME',name:prog,order:unitOrder++}});
   }
  }
 }

 const source=JSON.parse(await readFile('.local/m3/resources.json','utf8')) as {
  fetchedAt:string;
  resources:Record<string,unknown>[];
  evidence:{url:string;checksum?:string;status:string;hasReadableContent?:boolean;containsCredentialContext?:boolean;detail?:string}[];
  collectionImages?:Record<string,string>;
 };

 const expectedSourceKeys=new Set<string>();
 for(const r of source.resources){
  const key='source:'+r.kind+':'+createHash('sha256').update(String(r.url||'')+'|'+String(r.isbn||'')+'|'+String(r.title||'')).digest('hex');
  expectedSourceKeys.add(key);
  const openAccess=r.category==='Open access';
  const verified=!!r.destinationVerified&&!r.reviewNotes&&(openAccess||r.kind==='JOURNAL'&&r.category==='Open access');
  await upsertAutoEntry(r.kind as ResourceKind,key,{
   ...emptyResource,...r,visibility:'PUBLIC',
   reviewNotes:[r.reviewNotes,!r.destinationVerified&&r.url?'Destination could not be verified automatically; verify before publishing.':'',r.kind==='DATABASE'&&!openAccess?'No subscription or trial entitlement is asserted.':''].filter(Boolean).join(' ')
  },verified);
 }

 // Clean up old auto-migrated source entries that are expired trials or duplicates no longer in resources.json
 const oldSources=await db.resourceEntry.findMany({where:{key:{startsWith:'source:'}},include:{revisions:{select:{authorId:true}}}});
 for(const old of oldSources){
  if(!expectedSourceKeys.has(old.key)&&old.revisions.every(r=>r.authorId===null)){
   await db.resourceEntry.delete({where:{id:old.id}});
  }
 }

 const lendingImg=source.collectionImages?.['lending-section']?await ensureOfficialImage(source.collectionImages['lending-section'],'Main Library lending section bookshelves'):'';
 const referenceImg=source.collectionImages?.['reference-section']?await ensureOfficialImage(source.collectionImages['reference-section'],'Main Library reference section reading area'):'';
 const prImg=source.collectionImages?.['pr-section']?await ensureOfficialImage(source.collectionImages['pr-section'],'Main Library permanent reference and special collections'):'';

 const collections=[
  {key:'lending',title:'Lending collection',category:'Lending',imageId:lendingImg,description:'Borrowable books in the Main Library are organized using the Dewey Decimal Classification (DDC) system, catalogued under AACR II, and indexed with Library of Congress Subject Headings.',access:'Confirm current borrowing entitlements and loan periods with the circulation desk.',slug:'lending-section',relatedLinks:[{label:'Search lending books in Koha',href:'/catalogue'},{label:'Borrowing & regulations',href:'/borrowing'}]},
  {key:'reference',title:'Reference collection',category:'Reference',imageId:referenceImg,description:'Recommended textbooks and essential course readings held in limited numbers across the Main Library and faculty libraries.',access:'The official page notes overnight reference borrowing; confirm current issue hours and eligibility with library staff.',slug:'reference-section',relatedLinks:[{label:'Search library catalogue',href:'/catalogue'},{label:'Library membership',href:'/membership'}]},
  {key:'permanent-reference',title:'Permanent reference',category:'Permanent Reference',imageId:prImg,description:'Rare and valuable works, encyclopedias, thesauruses, dictionaries, atlases, maps, discipline glossaries, rare Geomatics notes, and Sabaragamuwa University academic publications.',access:'In-library reference use only, as stated in the official collection policy.',slug:'pr-section',relatedLinks:[{label:'University E-Repository',href:'/repository'}]},
  {key:'periodicals',title:'Periodicals',category:'Periodicals',imageId:'',description:'Academic journals, research proceedings, magazines, reports, handbooks, newsletters, theses and dissertations, newspaper cuttings, and past examination papers.',access:'Consult Periodicals Section staff for individual titles, bound volumes, and current holdings.',slug:'periodicals',relatedLinks:[{label:'Past Examination Papers',href:'/past-papers'},{label:'Open Access & E-Journals',href:'/journals'}]},
  {key:'special',title:'Special collections',category:'Special Collections',imageId:'',description:'Named donor collections organized separately by donor (including Prof. Dayananda Somasundara, Prof. I. Balasooriya, Oliver De Soyza, P. Wattegama, Prof. Rajiva Wijesinghe, Prof. Shiran Deraniyagala, and J.G.R. Sugatadasa) alongside the Sabaragamuwa Collection.',access:'Consult library staff for handling and in-library reference arrangements.',slug:'pr-section',relatedLinks:[{label:'Other collections overview',href:'https://www.sab.ac.lk/lib/other-collections'}]},
  {key:'other',title:'Other collections',category:'Other Collections',imageId:'',description:'Newspapers and subject clippings, accompanying CD/audio materials, undergraduate project reports, Sri Lanka Standards (SLSI), Staff Development materials, and government publications.',access:'Undergraduate project reports are available at the Periodicals Section for in-house reference; consult staff for standards and audiovisual items.',slug:'other-collections',relatedLinks:[{label:'Government Publications',href:'/government-publications'},{label:'Past Examination Papers',href:'/past-papers'}]}
 ];
 for(let order=0;order<collections.length;order++){
  const c=collections[order];
  await upsertAutoEntry('COLLECTION','collection:'+c.key,{
   ...emptyResource,title:c.title,category:c.category,description:c.description,access:c.access,
   imageId:c.imageId,originalImageId:c.imageId||undefined,
   sourceUrls:['https://www.sab.ac.lk/lib/'+c.slug],relatedLinks:c.relatedLinks,
   visibility:'PUBLIC',order,
   reviewNotes:'Undated collection counts and overdue fee figures are intentionally omitted until verified by the library.'
  },true);
 }

 await upsertAutoEntry('GOVERNMENT','government:collection-overview',{
  ...emptyResource,title:'Government publications collection',category:'Collection overview',
  description:'The official Other Collections page identifies Acts, Gazettes, Bills, Parliamentary Publications and Circulars among the government material available through the library.',
  access:'Contact library staff for particular publications. Individual digital documents appear here only after authorized upload and publication.',
  sourceUrls:['https://www.sab.ac.lk/lib/other-collections','https://www.sab.ac.lk/lib/government-publications'],
  relatedLinks:[{label:'Physical Collections',href:'/collections'}],
  visibility:'PUBLIC',
  reviewNotes:'The dedicated government-publications page has no readable collection content. This summary uses the official Other Collections fallback. No publication titles or PDFs were invented.'
 },true);

 for(const e of [...collected.findings.map(f=>({url:f.url,status:f.status,detail:f.detail})),...source.evidence]){
  const finding='detail' in e?e.detail||'Public source read.':'Public source read.';
  await db.sourceRecord.upsert({
   where:{url:e.url},update:{},
   create:{url:e.url,fetchedAt:new Date(source.fetchedAt),checksum:'checksum' in e?String(e.checksum||'not-recorded'):'metadata-only',status:e.status==='REVIEW'||('hasReadableContent' in e&&!e.hasReadableContent)?'REVIEW':'VERIFIED',findings:finding+('containsCredentialContext' in e&&e.containsCredentialContext?' Credential-related context was excluded from migration.':'')}
  });
 }

 const report={
  at:new Date().toISOString(),
  newSubjectCandidates:imported,
  subjectCandidates:await db.subjectImport.count(),
  subjectsByFaculty:Object.fromEntries(await Promise.all(facultySeeds.map(async([slug,name])=>[name,await db.subjectImport.count({where:{proposed:{path:['facultySlug'],equals:slug}}})]))),
  resourceCounts:await Promise.all((['DATABASE','JOURNAL','EBOOK','COLLECTION','GOVERNMENT'] as const).map(async kind=>({kind,total:await db.resourceEntry.count({where:{kind}}),published:await db.resourceEntry.count({where:{kind,publishedRevisionId:{not:null}}})}))),
  faculties:await db.faculty.count(),
  units:await db.academicUnit.count(),
  semesters:await db.semester.count(),
  papers:await db.pastPaper.count(),
  unavailableSources:collected.findings.filter(f=>f.status!=='READ'),
  sourceEvidence:source.evidence
 };
 await writeFile('.local/m3/import-report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}

main().catch(e=>{console.error('Resource migration failed:',e.message);process.exitCode=1}).finally(()=>db.$disconnect());
