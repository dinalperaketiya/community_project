"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {Eye,Plus,Save,Trash2} from "lucide-react";
import type {MediaOption} from "../admin/fields";
import {Blocks,Documents} from "./blocks";
import {ArticleBody,EventCard,FAQs,GuideBody} from "./records";
import {templates} from "../../lib/site/defaults";
import {schemas,type SiteData,type SiteKind} from "../../lib/site/schema";
import type {AdminSection} from "./admin-menu";
import {SiteFields,type FormObject} from "./admin-fields";
import {siteApi} from "./admin-api";

type Row = {
 id:string;key:string;version:number;draftRevisionId:string;publishedRevisionId:string|null;
 draftRevision:{data:FormObject};revisions?:{id:string;createdAt:string}[];
};
const editorSections = {
 identity:["title","summary","navLabel","group","order","visible","category","section","department","publicationDate","featured"],
 homepage:["homeOrder","banners","hoursTitle","hoursCaption","quickHeading","quickIntro","quickLinks","servicesHeading","servicesIntro","serviceLinks","highlightsHeading","highlightsIntro","highlights","announcementsHeading","announcements","visitTitle","visitIntro","visitLink","homeBlocks"],
 navigation:["navigation","footer","socials"],
 branding:["title","metadataTitle","metadataDescription","logo","university","universityUrl","officialUrl","staffUrl","contact"],
 integrations:["integrations"],
 review:["seoTitle","seoDescription","sourceUrls","reviewNotes"],
};
const fieldsets = [{title:"Homepage",fields:editorSections.homepage},{title:"Navigation, footer and social links",fields:editorSections.navigation},
 {title:"Branding, metadata and contact",fields:editorSections.branding},{title:"Approved integration URLs",fields:editorSections.integrations}];

function Preview({kind,data,media}:{kind:SiteKind;data:FormObject;media:MediaOption[]}) {
 const parsed = schemas[kind].safeParse(data);
 const alts = Object.fromEntries(media.map(item=>[item.id,item.alt]));
 if (!parsed.success) return <div className="admin-card"><strong>Complete these fields to show the preview</strong><ul>{parsed.error.issues.map((issue,i)=><li key={i}>{issue.path.join(" ")} {issue.message}</li>)}</ul></div>;
 return <article className="admin-card content-panel preview-panel"><div className="preview-banner">Draft preview</div>
  <h2>{String(data.title)}</h2>{typeof data.summary==="string"&&<p>{data.summary}</p>}
  {kind==="PAGE"&&<Blocks blocks={(parsed.data as SiteData<"PAGE">).blocks} alts={alts}/>}
  {kind==="ARTICLE"&&<ArticleBody data={parsed.data as SiteData<"ARTICLE">} alts={alts}/>}
  {kind==="GUIDE"&&<GuideBody data={parsed.data as SiteData<"GUIDE">} alts={alts}/>}
  {kind==="EVENT"&&<EventCard data={parsed.data as SiteData<"EVENT">} alts={alts}/>}
  {kind==="FORM"&&<Documents items={[parsed.data as SiteData<"FORM">]}/>}
  {kind==="FAQ"&&<FAQs items={[(parsed.data as SiteData<"FAQ">)]}/>}
  {kind==="SETTINGS"&&<>{(parsed.data as SiteData<"SETTINGS">).banners.map((banner,i)=><section key={i}><h2>{banner.title} {banner.emphasis}</h2><p>{banner.body}</p>{banner.imageId&&<img className="about-feature-image" src={"/media/"+banner.imageId} alt={alts[banner.imageId]||""}/>}</section>)}<Blocks blocks={[...(parsed.data as SiteData<"SETTINGS">).announcements,...(parsed.data as SiteData<"SETTINGS">).homeBlocks]} alts={alts}/></>}
 </article>;
}

function Editor({kind,rows,section,role,media,onUpload,reload}:{kind:SiteKind;rows:Row[];section:AdminSection;role:string;media:MediaOption[];onUpload:(item:MediaOption)=>void;reload:()=>Promise<void>}) {
 const [selected,setSelected] = useState<Row|null>(null);
 const [data,setData] = useState<FormObject|null>(null);
 const [key,setKey] = useState("");
 const [q,setQ] = useState("");
 const [preview,setPreview] = useState(false);
 const [dirty,setDirty] = useState(false);
 const [busy,setBusy] = useState(false);
 const [error,setError] = useState("");
 const [success,setSuccess] = useState("");
 const publisher = role!=="EDITOR";
 const prefix = kind+"/";
 const isSettings = kind==="SETTINGS";

 function newRecord() {
  setSelected(null);setPreview(false);setDirty(false);
  setKey(isSettings?"website":"");
  setData(structuredClone(kind==="PAGE"?{...templates.PAGE,group:section.group??templates.PAGE.group}:templates[kind]) as FormObject);
 }
 async function open(id:string) {
  const record = await siteApi<Row>(prefix+id);
  setSelected(record);setData(record.draftRevision.data);setKey(record.key);setDirty(false);setPreview(false);
 }
 async function run(work:()=>Promise<void>) {
  setError("");setSuccess("");setBusy(true);
  try {await work()} catch (failure) {setError((failure as Error).message)} finally {setBusy(false)}
 }
 function set(next:FormObject) {setData(next);setDirty(true)}
 async function apply(action:string,revisionId?:string) {
  if (!selected) return;
  if (action==="delete"&&!confirm("Permanently delete this record and its revisions?")) return;
  if ((action==="restore"||action==="unpublish")&&dirty&&!confirm("Discard unsaved changes?")) return;
  await siteApi(prefix+selected.id+(action==="delete"?"":"/"+action),action==="delete"?"DELETE":"POST",{
   version:selected.version,revisionId,...(action==="delete"?{confirm:"DELETE"}:{}),
  });
  if (action==="delete") {setSelected(null);setData(null)} else await open(selected.id);
  await reload();
  setSuccess({publish:"Published.",unpublish:"Unpublished.",restore:"Revision restored to draft.",delete:"Record deleted."}[action]||"Updated.");
 }
 const ordered = [...rows].sort((a,b)=>Number(a.draftRevision.data.order||0)-Number(b.draftRevision.data.order||0)||String(a.draftRevision.data.title).localeCompare(String(b.draftRevision.data.title)));
 const publicHref = kind==="PAGE"?"/"+key:kind==="ARTICLE"?"/news/"+key:kind==="GUIDE"?"/research/guides/"+key:null;
 const selectFields = (keys:string[]) => Object.fromEntries(Object.entries(data||{}).filter(([name])=>keys.includes(name)));
 function fieldGroup(keys:string[]) {
  return <SiteFields value={selectFields(keys)} onChange={next=>data&&set({...data,...next})} media={media} onUpload={onUpload}/>;
 }

 return <>
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {success&&<p role="status" className="admin-alert success">{success}</p>}
  {!data?<section className="admin-card">
   <div className="admin-list-heading"><h2>{section.entries.find(entry=>entry.kind===kind)?.label}</h2>
    {(!isSettings||!rows.length)&&<button className="button primary small" onClick={newRecord}><Plus size={16}/>{isSettings?"Initialize settings":"Create record"}</button>}
   </div>
   {!isSettings&&<label>Filter records<input type="search" value={q} onChange={e=>setQ(e.target.value)}/></label>}
   <div className="page-list">{ordered.filter(row=>String(row.draftRevision.data.title).toLowerCase().includes(q.toLowerCase())).map(row=><button className="site-list-row" type="button" key={row.id} disabled={busy} onClick={()=>void run(()=>open(row.id))}>
    <span><strong>{String(row.draftRevision.data.title)}</strong><small>{row.key}</small></span>
    <span className={"status-pill "+(row.publishedRevisionId?"published":"draft")}>{row.publishedRevisionId?"Published":"Draft"}</span>
    {row.publishedRevisionId&&row.publishedRevisionId!==row.draftRevisionId&&<small>Draft changes</small>}
   </button>)}</div>
  </section>:<>
   <div className="editor-toolbar"><button type="button" className="button secondary small" onClick={()=>{if(!dirty||confirm("Discard unsaved changes?")){setData(null);setError("");setSuccess("")}}}>Back to records</button>
    <button type="button" className="button secondary small" onClick={()=>setPreview(!preview)}><Eye size={16}/>{preview?"Continue editing":"Preview draft"}</button>
    <button type="submit" form="site-content-editor" className="button primary small" disabled={busy||preview}><Save size={16}/> Save draft</button>
    {selected&&publisher&&<button type="button" className="button primary small" disabled={busy||dirty} onClick={()=>void run(()=>apply("publish"))}>Publish</button>}
    {selected?.publishedRevisionId&&publicHref&&<Link className="button secondary small" href={publicHref}>View public page</Link>}
   </div>
   {preview?<Preview kind={kind} data={data} media={media}/>:<form id="site-content-editor" className="site-edit-form" onSubmit={e=>{
    e.preventDefault();
    void run(async()=>{
     const saved=await siteApi<{id:string}>(prefix+(selected?.id||""),selected?"PUT":"POST",{key,data,version:selected?.version||0});
     await open(saved.id);await reload();setSuccess("Draft saved.");
    });
   }}>
    {isSettings?<>
     {fieldsets.map(group=><details className="admin-card site-admin-details" key={group.title}><summary>{group.title}</summary>{fieldGroup(group.fields)}</details>)}
     <p className="site-settings-hours"><Link className="text-link" href="/admin/pages">Edit opening hours and branch details in About pages</Link></p>
    </>:<>
     <div className="admin-card site-admin-fields"><label>URL slug<input value={key} readOnly={!!selected} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required onChange={e=>{setKey(e.target.value);setDirty(true)}}/></label>
      {fieldGroup(editorSections.identity)}
     </div>
     <div className="admin-card">{fieldGroup(Object.keys(data).filter(field=>![...editorSections.identity,...editorSections.review].includes(field)))}</div>
    </>}
    <details className="admin-card site-admin-details"><summary>Search metadata and source review</summary>{fieldGroup(editorSections.review)}</details>
   </form>}
   {selected&&<details className="admin-card site-admin-details"><summary>Revision history</summary>
    {selected.revisions?.map(revision=><div className="row-toolbar" key={revision.id}><span>{new Date(revision.createdAt).toLocaleString()}{revision.id===selected.publishedRevisionId?" · Published":""}{revision.id===selected.draftRevisionId?" · Current draft":""}</span>
     {publisher&&<button className="text-link" disabled={busy} onClick={()=>void run(()=>apply("restore",revision.id))}>Restore to draft</button>}
    </div>)}
    {publisher&&<div className="danger-actions">{selected.publishedRevisionId&&<button className="button secondary small" disabled={busy} onClick={()=>void run(()=>apply("unpublish"))}>Unpublish</button>}
     {!isSettings&&<button className="button danger small" disabled={busy} onClick={()=>void run(()=>apply("delete"))}><Trash2 size={15}/> Delete record</button>}
    </div>}
   </details>}
  </>}
 </>;
}

export default function ContentAdmin({section,role,media,onUpload}:{section:AdminSection;role:string;media:MediaOption[];onUpload:(item:MediaOption)=>void}) {
 const view = useSearchParams().get("view");
 const [kind,setKind] = useState<SiteKind>(section.entries.find(entry=>entry.kind===view)?.kind??section.entries[0].kind);
 const [rows,setRows] = useState<Row[]>([]);
 const [error,setError] = useState("");
 const [loading,setLoading] = useState(true);
 useEffect(()=>{
  let active=true;
  setRows([]);setError("");setLoading(true);
  siteApi<Row[]>(kind).then(records=>{if(active)setRows(records)}).catch(failure=>{if(active)setError(failure.message)}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[kind]);
 return <>
  {section.entries.length>1&&<div className="tab-bar">{section.entries.map(entry=><button className={"button small "+(entry.kind===kind?"primary":"secondary")} type="button" key={entry.kind} onClick={()=>setKind(entry.kind)} aria-pressed={entry.kind===kind}>{entry.label}</button>)}</div>}
  {loading&&<p role="status">Loading records…</p>}{error&&<p role="alert">{error}</p>}
  {!loading&&!error&&<Editor key={kind} kind={kind} rows={section.group&&kind==="PAGE"?rows.filter(row=>row.draftRevision.data.group===section.group):rows} section={section} role={role} media={media} onUpload={onUpload} reload={async()=>setRows(await siteApi<Row[]>(kind))}/>}
 </>;
}
