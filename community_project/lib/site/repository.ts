import {cache} from "react";
import type {Prisma} from "@prisma/client";
import {db} from "../db";
import {HttpError} from "../auth";
import {pages} from "../../content/site";
import {defaultSettings} from "./defaults";
import {mediaReferences, relativeDate, schemas, type SiteData, type SiteKind} from "./schema";

export type PublicEntry<K extends SiteKind> = {key: string; data: SiteData<K>};

export function publiclyVisible(kind: SiteKind, data: unknown) {
 if (kind === "PAGE") return schemas.PAGE.parse(data).visible;
 if (kind === "FAQ") return schemas.FAQ.parse(data).visible;
 if (kind === "ARTICLE") return schemas.ARTICLE.parse(data).publicationDate <= relativeDate();
 return true;
}

function publicEntry<K extends SiteKind>(kind: K, key: string, raw: unknown): PublicEntry<K> | null {
 const data = schemas[kind].parse(raw) as SiteData<K>;
 return publiclyVisible(kind, data) ? {key, data} : null;
}

export const publicEntries = cache(async <K extends SiteKind>(kind: K): Promise<PublicEntry<K>[]> => {
 const rows = await db.siteEntry.findMany({where:{kind,publishedRevisionId:{not:null}},include:{publishedRevision:true}});
 return rows.flatMap(row => {
  const entry = publicEntry(kind, row.key, row.publishedRevision!.data);
  return entry ? [entry] : [];
 });
});

export const publicByKey = cache(async <K extends SiteKind>(kind: K, key: string): Promise<PublicEntry<K> | null> => {
 const row = await db.siteEntry.findUnique({where:{kind_key:{kind,key}},include:{publishedRevision:true}});
 return row?.publishedRevision ? publicEntry(kind, key, row.publishedRevision.data) : null;
});

export const publishedSettings = cache(async () => (await publicByKey("SETTINGS", "website"))?.data ?? defaultSettings);
export const publicSitePages = cache(async () =>
 (await publicEntries("PAGE")).sort((a,b) => a.data.order - b.data.order || a.data.navLabel.localeCompare(b.data.navLabel))
);
export const publicArticles = cache(async () =>
 (await publicEntries("ARTICLE")).sort((a,b) => b.data.publicationDate.localeCompare(a.data.publicationDate) || a.data.title.localeCompare(b.data.title))
);

export async function updateSiteEntry(input: {
 kind: SiteKind; key: string; id?: string; version: number; data: unknown; actorId: string;
}) {
 const {kind, key, id, version, actorId} = input;
 const data = schemas[kind].parse(input.data);
 if (kind === "PAGE" && (["api","admin","login","media","papers","account","search"].includes(key) ||
     pages.some(page => page.slug === key && ["About","Find Resources"].includes(page.category)))) {
  throw new HttpError(422,"This address is used by an existing library page.");
 }
 const refs = mediaReferences(data);
 return db.$transaction(async tx => {
  if (kind === "PAGE" && !id) {
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
   if (await tx.aboutPage.findUnique({where:{slug:key},select:{id:true}})) {
    throw new HttpError(409,"This address is already used by an About page.");
   }
  }
  const current = id ? await tx.siteEntry.findFirst({where:{id,kind}}) : await tx.siteEntry.create({data:{kind,key}});
  if (!current) throw new HttpError(404,"Record not found.");
  if (id && current.version !== version) throw new HttpError(409,"This record changed. Reload it before saving.");
  // Keep the public address stable even while another revision is being edited.
  if (current.key !== key) throw new HttpError(422,"The address is fixed after creation.");
  const media = await tx.media.findMany({where:{id:{in:[...refs.keys()]}},select:{id:true,mimeType:true}});
  if (media.length !== refs.size || media.some(file => refs.get(file.id) === "image" ? !file.mimeType.startsWith("image/") : refs.get(file.id) !== "document" || file.mimeType !== "application/pdf")) {
   throw new HttpError(422,"Choose an existing image or PDF that matches each media field.");
  }
  const revision = await tx.siteRevision.create({data:{
   entryId:current.id, authorId:actorId, data:data as Prisma.InputJsonValue,
   mediaUsages:{create:[...refs.keys()].map(mediaId=>({mediaId}))},
  }});
  const changed = await tx.siteEntry.updateMany({where:{id:current.id,version:current.version},data:{draftRevisionId:revision.id,version:{increment:1}}});
  if (!changed.count) throw new HttpError(409,"This record changed. Reload it before saving.");
  await tx.auditLog.create({data:{actorId,action:id?"SAVE_SITE_DRAFT":"CREATE_SITE_ENTRY",entityId:current.id,detail:kind+" "+key}});
  return {id:current.id};
 });
}

export async function applySiteAction(input:{kind:SiteKind;id:string;version:number;action:string;actorId:string;revisionId?:string}) {
 const {kind,id,version,action,actorId,revisionId} = input;
 await db.$transaction(async tx => {
  const current = await tx.siteEntry.findFirst({where:{kind,id}});
  if (!current) throw new HttpError(404,"Record not found.");
  if (current.version !== version) throw new HttpError(409,"This record changed. Reload it before continuing.");
  const data:Prisma.SiteEntryUncheckedUpdateManyInput = {version:{increment:1}};
  if (action === "publish") {
   if (!current.draftRevisionId) throw new HttpError(422,"Save a draft first.");
   data.publishedRevisionId = current.draftRevisionId;
  } else if (action === "unpublish") {
   data.publishedRevisionId = null;
  } else if (action === "restore") {
   const rev = await tx.siteRevision.findFirst({where:{id:revisionId || "",entryId:id},select:{id:true}});
   if (!rev) throw new HttpError(404,"Revision not found.");
   data.draftRevisionId = rev.id;
  } else if (action !== "delete" || kind === "SETTINGS") {
   throw new HttpError(404,"Action not found.");
  }
  const changed = await tx.siteEntry.updateMany({where:{id,version},data});
  if (!changed.count) throw new HttpError(409,"This record changed. Reload it before continuing.");
  if (action === "delete") await tx.siteEntry.delete({where:{id}});
  await tx.auditLog.create({data:{actorId,action:action.toUpperCase()+"_SITE_ENTRY",entityId:id,detail:kind+" "+current.key}});
 });
}

export async function mediaAlts(value:unknown) {
 const ids = [...mediaReferences(value,true).keys()];
 if (!ids.length) return {};
 const rows = await db.media.findMany({where:{id:{in:ids}},select:{id:true,alt:true}});
 return Object.fromEntries(rows.map(row=>[row.id,row.alt]));
}
