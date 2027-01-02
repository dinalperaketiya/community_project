import {loadEnvConfig} from "@next/env";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import {db} from "../lib/db";
import {documentSchema,PageDocument} from "../lib/cms/schema";
import {revisionData} from "../lib/cms/repository";
import {storeMedia} from "../lib/media";
loadEnvConfig(process.cwd());
type Seed={sources:{slug:string;findings:string;status:string}[];images:{key:string;url:string;alt:string}[];pages:{slug:string;document:PageDocument}[]};
async function main(){
 const seed=JSON.parse(await readFile('content/about-migration.json','utf8')) as Seed;
 const allowed=new Set(seed.sources.map(s=>'https://www.sab.ac.lk/lib/'+s.slug));
 const report:{type:string;item:string;detail:string}[]=[];
 for(const source of seed.sources){
  const url='https://www.sab.ac.lk/lib/'+source.slug;
  let evidence:{fetchedAt:string;checksum:string}|null=null;
  try{evidence=JSON.parse(await readFile('.local/sources/'+source.slug+'.json','utf8'))}catch{}
  await db.sourceRecord.upsert({where:{url},update:{},create:{url,fetchedAt:evidence?new Date(evidence.fetchedAt):new Date(),checksum:evidence?.checksum||'unavailable',status:evidence?source.status:'REVIEW',findings:source.findings+(evidence?'':' Source evidence has not been fetched in this environment.')}});
 }
 const keys:Record<string,string>={};
 for(const image of seed.images){
  const existing=await db.media.findFirst({where:{sourceUrl:image.url}});if(existing){keys[image.key]=existing.id;continue}
  const url=new URL(image.url);if(url.origin!=='https://www.sab.ac.lk'||!url.pathname.startsWith('/lib/sites/default/files/'))throw new Error('Unapproved image source');
  try{
   const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});if(!response.ok)throw new Error('HTTP '+response.status);
   const reader=response.body!.getReader();const chunks:Uint8Array[]=[];let length=0;
   while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>5*1024*1024){await reader.cancel();throw new Error('Image exceeds 5 MB')}chunks.push(value)}
   const buffer=Buffer.concat(chunks);const result=await storeMedia(buffer,{originalName:path.basename(url.pathname),alt:image.alt,sourceUrl:image.url,rights:'Official SUSL public image; local staging migration authorized by project owner. University clearance for production reuse is pending.'},response.headers.get('content-type')?.split(';')[0]||'');
   keys[image.key]=result.id;report.push({type:'MEDIA',item:image.url,detail:'Imported; SHA-256 '+createHash('sha256').update(buffer).digest('hex')});
  }catch(error){report.push({type:'REVIEW',item:image.url,detail:(error as Error).message})}
 }
 function replace(value:unknown):unknown{if(typeof value==='string'&&value.startsWith('asset:'))return keys[value.slice(6)]||'';if(Array.isArray(value))return value.map(replace);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,replace(v)]));return value}
 const publish=process.argv.includes('--publish');
 for(const input of seed.pages){
  if(await db.aboutPage.findUnique({where:{slug:input.slug}})){report.push({type:'SKIP',item:input.slug,detail:'Existing page preserved'});continue}
  const doc=documentSchema.parse(replace(input.document));if(doc.sourceUrls.some(s=>!allowed.has(s)))throw new Error('Unapproved page source URL');
  await db.$transaction(async tx=>{
   const page=await tx.aboutPage.create({data:{slug:input.slug}});
   const revision=await tx.pageRevision.create({data:{pageId:page.id,...revisionData(doc)}});
   await tx.aboutPage.update({where:{id:page.id},data:{draftRevisionId:revision.id,...(publish?{publishedRevisionId:revision.id}:{})}});
   await tx.auditLog.create({data:{action:'IMPORT_PAGE',entityId:page.id,detail:input.slug+(publish?'; published staging summary':'; draft')}});
  });report.push({type:'PAGE',item:input.slug,detail:publish?'Published staging summary':'Draft imported'});
 }
 await mkdir('.local',{recursive:true});await writeFile('.local/import-report.json',JSON.stringify({at:new Date().toISOString(),report},null,2));
 for(const row of report)console.log(row.type+': '+row.item+' — '+row.detail);
}
main().catch(e=>{console.error('Import failed:',e.message);process.exitCode=1}).finally(()=>db.$disconnect());
