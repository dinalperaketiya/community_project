import {loadEnvConfig} from "@next/env";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import type {Prisma} from "@prisma/client";
import {db} from "../lib/db";
import {schemas} from "../lib/site/schema";
import {migrationRecords,sourceReview} from "../content/site-migration";

loadEnvConfig(process.cwd());

async function main() {
 const publish = process.argv.includes("--publish");
 const records = migrationRecords.map(record=>({...record,data:schemas[record.kind].parse(record.data)}));
 const counts:Record<string,number> = {};
 let skipped = 0;
 const evidence = new Map<string,{fetchedAt:string;checksum:string}>();
 try {
  const manifest = JSON.parse(await readFile(".local/site-sources/manifest.json","utf8")) as {url:string;fetchedAt?:string;checksum?:string}[];
  for (const item of manifest) if (item.fetchedAt && item.checksum) evidence.set(item.url,{fetchedAt:item.fetchedAt,checksum:item.checksum});
 } catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
 }

 for (const record of records) {
  const {kind,key,data} = record;
  const created = await db.$transaction(async tx=>{
   const existing = await tx.siteEntry.createMany({data:[{kind,key}],skipDuplicates:true});
   if (!existing.count) return false;
   const entry = await tx.siteEntry.findUniqueOrThrow({where:{kind_key:{kind,key}}});
   const revision = await tx.siteRevision.create({data:{entryId:entry.id,data:data as Prisma.InputJsonValue}});
   await tx.siteEntry.update({where:{id:entry.id},data:{draftRevisionId:revision.id,publishedRevisionId:publish?revision.id:null}});
   await tx.auditLog.create({data:{action:"IMPORT_SITE_ENTRY",entityId:entry.id,detail:kind+" "+key}});
   return true;
  });
  if (created) counts[kind] = (counts[kind]||0)+1;
  else skipped++;
 }
 for (const [url,findings] of Object.entries(sourceReview)) {
  const source = evidence.get(url);
  await db.sourceRecord.upsert({where:{url},update:{},create:{
   url,findings,checksum:source?.checksum||createHash("sha256").update(findings).digest("hex"),fetchedAt:source?new Date(source.fetchedAt):new Date(),status:"REVIEW",
  }});
 }
 console.log(JSON.stringify({publishedNewEntries:publish,created:counts,existingEntriesPreserved:skipped,reviewSources:Object.keys(sourceReview).length},null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>db.$disconnect());
