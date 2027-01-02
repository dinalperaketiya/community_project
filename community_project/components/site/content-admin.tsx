"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {ArrowLeft,ArrowRight,CheckCircle2,ExternalLink,Eye,FileText,Plus,Save,Search,Settings,Trash2} from "lucide-react";
import type {MediaOption} from "../admin/fields";
import {Blocks,Documents} from "./blocks";
import {HomeBannerImage,HomeCardImage,HomeHighlightCards} from "./home-visuals";
import {ArticleBody,EventCard,FAQs,GuideBody} from "./records";
import {templates} from "../../lib/site/defaults";
import {schemas,type SiteData,type SiteKind,type SiteSettings} from "../../lib/site/schema";
import type {AdminSection} from "./admin-menu";
import {SiteFields,type FormObject} from "./admin-fields";
import {siteApi} from "./admin-api";

type Row = {
 id:string;key:string;version:number;draftRevisionId:string;publishedRevisionId:string|null;
 draftRevision:{data:FormObject};revisions?:{id:string;createdAt:string}[];
};
const primaryFields:Record<Exclude<SiteKind,"SETTINGS">,string[]> = {
 PAGE:["title","summary","navLabel"],
 FORM:["title","summary","category"],
 GUIDE:["title","summary","category"],
 EVENT:["title","summary","category"],
 ARTICLE:["title","summary","category","publicationDate"],
 FAQ:["title","summary","category"],
};
const advancedFields = ["group","order","visible","section","department","featured"];
const reviewFields = ["seoTitle","seoDescription","sourceUrls","reviewNotes"];
const homepageGroups:{title:string;fields:string[];open?:boolean}[] = [
 {title:"Section order",fields:["homeOrder"]},
 {title:"Hero banners",fields:["banners"],open:true},
 {title:"Opening hours strip",fields:["hoursTitle","hoursCaption"]},
 {title:"Quick access cards",fields:["quickHeading","quickIntro","quickLinks"]},
 {title:"Services preview",fields:["servicesHeading","servicesIntro","serviceLinks"]},
 {title:"Highlights",fields:["highlightsHeading","highlightsIntro","highlights"],open:true},
 {title:"Announcements",fields:["announcementsHeading","announcements"]},
 {title:"Visit callout & extra content",fields:["visitTitle","visitIntro","visitLink","homeBlocks"]},
];
const fieldsets = [
 {title:"Navigation, footer and social links",fields:["navigation","footer","socials"]},
 {title:"Branding, metadata and contact",fields:["title","metadataTitle","metadataDescription","logo","university","universityUrl","officialUrl","staffUrl","contact"]},
 {title:"Approved integration URLs",fields:["integrations"]},
];

function HomepagePreview({site,alts}:{site:SiteSettings;alts:Record<string,string>}) {
 const sections = {
  "Hero": site.banners.map((banner,i)=><section key={i} className="site-preview-banner">
   <HomeBannerImage banner={banner}/>
   <div className="site-preview-banner-content"><h2>{banner.title} {banner.emphasis}</h2><p>{banner.body}</p></div>
  </section>),
  "Quick access": <section><h2>{site.quickHeading}</h2><div className="resource-grid">{site.quickLinks.map((card,i)=><div className="resource-card" key={i}>
   <HomeCardImage card={card} placement="quick" alts={alts}/><div><h3>{card.title}</h3><p>{card.body}</p></div>
  </div>)}</div></section>,
  "Services": <section><h2>{site.servicesHeading}</h2><div className="service-list">{site.serviceLinks.map((card,i)=><div className="service-row" key={i}>
   <HomeCardImage card={card} placement="service" alts={alts}/><span><strong>{card.title}</strong><small>{card.body}</small></span>
  </div>)}</div></section>,
  "Highlights": <section><h2>{site.highlightsHeading}</h2><HomeHighlightCards cards={site.highlights} alts={alts} preview/></section>,
  "Announcements": <Blocks blocks={site.announcements} alts={alts}/>,
  "Content": <Blocks blocks={site.homeBlocks} alts={alts}/>,
  "Opening hours": null,
  "Visit": null,
 };
 return <>
  {site.logo.imageId&&<img className="official-logo" src={"/media/"+encodeURIComponent(site.logo.imageId)} alt={site.logo.caption}/>}
  {!site.homeOrder.includes("Highlights")&&site.highlights.length>0&&<p className="muted">Add Highlights to Homepage section order to display these cards.</p>}
  {site.homeOrder.map(name=><div key={name}>{sections[name]}</div>)}
 </>;
}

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
  {kind==="SETTINGS"&&<HomepagePreview site={parsed.data as SiteSettings} alts={alts}/>}
 </article>;
}

function Editor({kind,rows,section,role,media,onUpload,reload}:{kind:SiteKind;rows:Row[];section:AdminSection;role:string;media:MediaOption[];onUpload:(item:MediaOption)=>void;reload:()=>Promise<void>}) {
 const router = useRouter();
 const [selected,setSelected] = useState<Row|null>(null);
 const [data,setData] = useState<FormObject|null>(null);
 const [key,setKey] = useState("");
 const [q,setQ] = useState("");
 const [preview,setPreview] = useState(false);
 const [dirty,setDirty] = useState(false);
 const [busy,setBusy] = useState(false);
 const [uploads,setUploads] = useState(0);
 const [error,setError] = useState("");
 const [success,setSuccess] = useState("");
 const publisher = role!=="EDITOR";
 const prefix = kind+"/";
 const isSettings = kind==="SETTINGS";
 const locked = busy || uploads>0;

 useEffect(()=>{
  if (!dirty) return;
  function warn(event:BeforeUnloadEvent) {
   event.preventDefault();
   event.returnValue = "";
  }
  window.addEventListener("beforeunload",warn);
  return ()=>window.removeEventListener("beforeunload",warn);
 },[dirty]);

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
  if (action==="publish"||action==="unpublish") router.refresh();
  setSuccess({publish:"Published.",unpublish:"Unpublished.",restore:"Revision restored to draft.",delete:"Record deleted."}[action]||"Updated.");
 }
 const ordered = [...rows].sort((a,b)=>Number(a.draftRevision.data.order||0)-Number(b.draftRevision.data.order||0)||String(a.draftRevision.data.title).localeCompare(String(b.draftRevision.data.title)));
 const filtered = ordered.filter(row=>String(row.draftRevision.data.title).toLowerCase().includes(q.toLowerCase())||row.key.toLowerCase().includes(q.toLowerCase()));
 const publishedCount = rows.filter(row=>row.publishedRevisionId).length;
 const publicHref = kind==="SETTINGS"?"/":kind==="PAGE"?"/"+key:kind==="ARTICLE"?"/news/"+key:kind==="GUIDE"?"/research/guides/"+key:null;
 const selectFields = (keys:string[]) => Object.fromEntries(Object.entries(data||{}).filter(([name])=>keys.includes(name)));
 function fieldGroup(keys:string[]) {
  return <SiteFields value={selectFields(keys)} onChange={next=>data&&set({...data,...next})} media={media} onUpload={onUpload}
   onUploadStateChange={uploading=>setUploads(count=>count+(uploading?1:-1))}/>;
 }
 const mainKeys = isSettings?[]:primaryFields[kind];
 const metaKeys = isSettings?[]:advancedFields.filter(field=>data&&field in data);
 const bodyKeys = isSettings?[]:Object.keys(data||{}).filter(field=>![...mainKeys,...advancedFields,...reviewFields].includes(field));
 const statusText = dirty?"Unsaved changes":selected?.publishedRevisionId===selected?.draftRevisionId&&selected?"Published version":"Draft";
 const entryLabel = section.entries.find(entry=>entry.kind===kind)?.label;

 return <>
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {success&&<p role="status" className="admin-alert success">{success}</p>}
  {!data?<section className="admin-card">
   <div className="admin-list-heading">
    <div>
     <h2>{entryLabel}</h2>
     <p className="muted site-list-meta">{isSettings?"Click below to edit homepage banners, highlights, menus, footer and contact details.":`${publishedCount} of ${rows.length} published`}</p>
    </div>
    <div className="site-list-controls">
     {!isSettings&&<label className="admin-filter"><Search size={16}/><input aria-label="Filter records" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Find a record…"/></label>}
     {(!isSettings||!rows.length)&&<button className="button primary small" onClick={newRecord}><Plus size={16}/>{isSettings?"Initialize settings":"Create record"}</button>}
    </div>
   </div>
   <div className="page-list">
    {filtered.map(row=>{
     const Icon = isSettings?Settings:FileText;
     return <button className="site-list-row" type="button" key={row.id} disabled={busy} onClick={()=>void run(()=>open(row.id))}>
      <span className="page-list-icon"><Icon size={18}/></span>
      <span className="site-list-text"><strong>{String(row.draftRevision.data.title)}</strong><small>{isSettings?`${row.key} · Homepage, navigation, footer & contact`:row.key}</small></span>
      <span className={"status-pill "+(row.publishedRevisionId?"published":"draft")}>{row.publishedRevisionId?"Published":"Draft"}</span>
      {row.publishedRevisionId&&row.publishedRevisionId!==row.draftRevisionId&&<small className="draft-change">Draft changes</small>}
      <ArrowRight size={16}/>
     </button>;
    })}
    {!filtered.length&&<p className="admin-empty">{q?"No records match your filter.":"No records yet. Click Create record to add one."}</p>}
   </div>
   {isSettings&&<p className="site-settings-links"><Link className="text-link" href="/admin/resources-resource-settings">Find Resources headings & settings</Link><span aria-hidden="true">·</span><Link className="text-link" href="/admin/pages">Opening hours & branch details (About pages)</Link></p>}
  </section>:<>
   <div className="editor-toolbar">
    <span className={"status-pill "+(dirty||statusText==="Draft"?"draft":"published")}>{statusText}</span>
    <button type="button" className="button secondary small" disabled={locked} onClick={()=>{if(!dirty||confirm("Discard unsaved changes?")){setData(null);setError("");setSuccess("")}}}><ArrowLeft size={15}/> Back to records</button>
    <button type="button" className="button secondary small" disabled={locked} onClick={()=>setPreview(!preview)}><Eye size={16}/>{preview?"Continue editing":"Preview draft"}</button>
    {selected?.publishedRevisionId&&publicHref&&<Link className="button secondary small" href={publicHref} prefetch={false}>{isSettings?"View homepage":"View public page"} <ExternalLink size={14}/></Link>}
    <button type="submit" form="site-content-editor" className="button primary small" disabled={locked||preview}><Save size={16}/> Save draft</button>
    {selected&&publisher&&<button type="button" className="button primary small" disabled={locked||dirty} onClick={()=>void run(()=>apply("publish"))}><CheckCircle2 size={16}/> Publish</button>}
   </div>
   {preview?<Preview kind={kind} data={data} media={media}/>:<form id="site-content-editor" className="site-edit-form" onSubmit={e=>{
    e.preventDefault();
    if (locked) return;
    void run(async()=>{
     const saved=await siteApi<{id:string}>(prefix+(selected?.id||""),selected?"PUT":"POST",{key,data,version:selected?.version||0});
     await open(saved.id);await reload();setSuccess(isSettings?"Draft saved. Publish to update the homepage.":"Draft saved.");
    });
   }}>
    <fieldset className="site-edit-fields" disabled={locked}>
    {isSettings?<>
     <details className="admin-card site-admin-details"><summary>Homepage</summary>
      <div className="settings-subgroups">
       {homepageGroups.map(group=>(
        <details className="editor-advanced" key={group.title} open={group.open}>
         <summary>{group.title}</summary>
         <div className="editor-advanced-body">{fieldGroup(group.fields)}</div>
        </details>
       ))}
      </div>
     </details>
     {fieldsets.map(group=><details className="admin-card site-admin-details" key={group.title}><summary>{group.title}</summary>{fieldGroup(group.fields)}</details>)}
     <p className="site-settings-links"><Link className="text-link" href="/admin/pages">Edit opening hours and branch details in About pages</Link><span aria-hidden="true">·</span><Link className="text-link" href="/admin/resources-resource-settings">Find Resources headings & settings</Link></p>
    </>:<>
     <div className="admin-card site-admin-fields">
      <h2>Basics</h2>
      <label>URL slug<input value={key} readOnly={!!selected} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required onChange={e=>{setKey(e.target.value);setDirty(true)}}/><small>{selected?"Fixed after creation to keep existing links working.":"Lowercase letters, numbers and hyphens."}</small></label>
      {fieldGroup(mainKeys)}
      {metaKeys.length>0&&(
       <details className="editor-advanced">
        <summary>More options (order, visibility & placement)</summary>
        <div className="editor-advanced-body">{fieldGroup(metaKeys)}</div>
       </details>
      )}
     </div>
     {bodyKeys.length>0&&(
      <div className="admin-card">
       <h2>{kind==="PAGE"?"Content blocks":"Details"}</h2>
       {fieldGroup(bodyKeys)}
      </div>
     )}
    </>}
    <details className="admin-card site-admin-details editor-advanced"><summary>Search metadata and source review</summary><div className="editor-advanced-body">{fieldGroup(reviewFields)}</div></details>
    </fieldset>
   </form>}
   {selected&&(
    <>
     <details className="admin-card revisions">
      <summary className="revisions-summary">Revision history ({selected.revisions?.length??0} versions)</summary>
      <p>Restoring a revision updates your draft. Publish it to change the public website.</p>
      {selected.revisions?.map(revision=><div key={revision.id}><span>{new Date(revision.createdAt).toLocaleString()}{revision.id===selected.publishedRevisionId?" · Published":""}{revision.id===selected.draftRevisionId?" · Current draft":""}</span>
       {publisher&&<button className="text-link" disabled={locked} onClick={()=>void run(()=>apply("restore",revision.id))}>Restore to draft</button>}
      </div>)}
     </details>
     {publisher&&(selected.publishedRevisionId||!isSettings)&&(
      <div className="danger-actions page-danger-bar">
       {selected.publishedRevisionId&&<button className="button secondary small" disabled={locked} onClick={()=>void run(()=>apply("unpublish"))}>Unpublish</button>}
       {!isSettings&&<button className="button danger small" disabled={locked} onClick={()=>void run(()=>apply("delete"))}><Trash2 size={15}/> Delete record</button>}
      </div>
     )}
    </>
   )}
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
  const match=section.entries.find(entry=>entry.kind===view);
  if(match)setKind(match.kind);
 },[view,section.entries]);
 useEffect(()=>{
  let active=true;
  setRows([]);setError("");setLoading(true);
  siteApi<Row[]>(kind).then(records=>{if(active)setRows(records)}).catch(failure=>{if(active)setError(failure.message)}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[kind]);
 return <>
  {section.entries.length>1&&<div className="tab-bar">{section.entries.map(entry=><button className={"button small "+(entry.kind===kind?"primary":"secondary")} type="button" key={entry.kind} onClick={()=>setKind(entry.kind)} aria-pressed={entry.kind===kind}>{entry.label}</button>)}</div>}
  {loading&&<p className="muted" role="status">Loading records…</p>}{error&&<p className="admin-alert error" role="alert">{error}</p>}
  {!loading&&!error&&<Editor key={kind} kind={kind} rows={section.group&&kind==="PAGE"?rows.filter(row=>row.draftRevision.data.group===section.group):rows} section={section} role={role} media={media} onUpload={onUpload} reload={async()=>setRows(await siteApi<Row[]>(kind))}/>}
 </>;
}
