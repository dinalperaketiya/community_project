"use client";
import Link from "next/link";
import {useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {
 LibraryBig,LayoutDashboard,FileText,Images,ShieldCheck,History,ExternalLink,LogOut,
 Plus,ArrowUp,ArrowDown,ArrowLeft,Trash2,Eye,Save,CheckCircle2,PanelLeft,Search,ArrowRight,
 BookOpen,Database,Newspaper,BookMarked,Library,Landmark,Building2,Layers,GraduationCap,Settings,FileCheck2
} from "lucide-react";
import type {PageDocument,Section} from "../../lib/cms/schema";
import {Fields,FieldValue,MediaOption,label,mediaUsageCount} from "./fields";
import AboutContent from "../about-content";
import AccessControl from "./access-control";
import DashboardFlow from "./dashboard-flow";
import ResourceAdmin from "../resources/admin";
import ContentAdmin from "../site/content-admin";
import Inbox from "../site/inbox";
import {adminSections} from "../site/admin-menu";

import {dashboardArea,permits,roleLabels,type AccountAccess} from "../../lib/accounts/permissions";

type User=AccountAccess&{id:string;name:string;email:string};
type Page={id:string;slug:string;version:number;publishedRevisionId:string|null;draftRevisionId:string|null;draftRevision:{title:string;navOrder:number}|null;publishedRevision:{title:string}|null};
type PageDetail=Page&{document:PageDocument;revisions:{id:string;title:string;createdAt:string;author:{name:string}|null}[]};
type NavItem={id:string;name:string;icon:typeof LayoutDashboard};
type NavGroup={label:string;items:NavItem[]};

const emptyDocument:PageDocument={title:"Untitled page",intro:"",navLabel:"New page",navOrder:20,seoTitle:"",seoDescription:"",sourceUrls:[],reviewNotes:"",sections:[]};
const templates:Record<Section["kind"],Section>={
 text:{kind:"text",title:"Introduction",body:"",imageId:""},vision:{kind:"vision",title:"Our purpose",vision:"",mission:""},message:{kind:"message",title:"A welcome from the Librarian",name:"",role:"",body:"",imageId:""},timeline:{kind:"timeline",title:"Our history",events:[]},staff:{kind:"staff",title:"Our team",category:"Academic staff",profiles:[]},branches:{kind:"branches",title:"Our libraries",branches:[]},hours:{kind:"hours",title:"Opening hours",rows:[],exceptions:[]},location:{kind:"location",title:"Find us",address:"",body:"",phone:"",email:"",directionsUrl:"",imageId:"",buildings:[]},gallery:{kind:"gallery",title:"In pictures",items:[]},documents:{kind:"documents",title:"Documents",items:[]}
};

async function api<T>(url:string,method="GET",body?:unknown):Promise<T>{
 const response=await fetch(url,{method,headers:body instanceof FormData?{}:{"Content-Type":"application/json"},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
 const data=await response.json();
 if(!response.ok){if(response.status===401)window.location.assign("/login");throw new Error(data.error+(data.issues?" "+data.issues.map((i:{path:string[];message:string})=>i.path.join(".")+": "+i.message).join("; "):""))}
 return data;
}

const sectionDescriptions:Record<string,string>={
 overview:"Follow the website structure from top to bottom. Click any section or tool to manage it.",
 pages:"Manage the pages shown under the About menu.",
 media:"Upload and manage images and PDFs used on the site.",
 sources:"Review source pages and verification notes.",
 audit:"Recent edits, uploads, approvals and access changes.",
 "access-control":"Invite team members and manage roles.",
 "resources-past-papers":"Upload and publish examination papers.",
 "resources-faculties":"Manage faculties, departments and degree programmes.",
 "resources-semesters":"Manage semesters for each faculty.",
 "resources-subjects":"Add, import and publish subjects for past papers.",
 "resources-databases":"Manage research database listings.",
 "resources-journals":"Manage e-journal and open-access links.",
 "resources-ebooks":"Manage e-book and open-access book listings.",
 "resources-collections":"Manage physical library collection sections.",
 "resources-government-publications":"Manage government publication records and PDFs.",
 "resources-resource-settings":"Edit page headings, descriptions, visibility and categories."
};

export default function Dashboard({user,path}:{user:User;path:string[]}){
 const router=useRouter();
 const rawTab=path[0]||"overview";
 const tab=rawTab==="dashboard"?"overview":rawTab;
 const pageId=path[1];
 const area=dashboardArea(tab);
 const canPublish=!!area&&permits(user,area,"publish");
 const canManageUsers=permits(user,"users");
 const canEditAbout=permits(user,"about");
 const canUseMedia=permits(user,"media");
 const siteSection=adminSections.find(section=>section.id===tab&&area&&permits(user,area));

 const [pages,setPages]=useState<Page[]>([]);
 const [media,setMedia]=useState<MediaOption[]>([]);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 const [busy,setBusy]=useState(false);
 const [open,setOpen]=useState(false);

 const load=useCallback(async()=>{
  try{
   const [p,m]=await Promise.all([canEditAbout?api<Page[]>("/api/admin/pages"):[],canUseMedia?api<MediaOption[]>("/api/admin/media"):[]]);
   setPages(p);setMedia(m);
  }catch(e){setError((e as Error).message)}
 },[canEditAbout,canUseMedia]);

 useEffect(()=>{load()},[load]);
 async function run(task:()=>Promise<void>){setBusy(true);setError("");setSuccess("");try{await task()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}

 const groups:NavGroup[]=[
  {label:"",items:[{id:"overview",name:"Dashboard",icon:LayoutDashboard}]},
  {label:"SITE PAGES",items:[
   {id:"pages",name:"About pages",icon:BookOpen},
   ...adminSections.filter(section=>section.group).map(section=>({id:section.id,name:section.title,icon:section.icon}))
  ]},
  {label:"FIND RESOURCES",items:[
   {id:"resources-past-papers",name:"Past Papers",icon:FileText},
   {id:"resources-databases",name:"E-Databases",icon:Database},
   {id:"resources-journals",name:"E-Journals",icon:Newspaper},
   {id:"resources-ebooks",name:"E-Books",icon:BookMarked},
   {id:"resources-collections",name:"Physical Collections",icon:Library},
   {id:"resources-government-publications",name:"Government Publications",icon:Landmark}
  ]},
  ...(permits(user,"taxonomy")?[{label:"PAST PAPER SETUP",items:[
   {id:"resources-faculties",name:"Faculties & Programmes",icon:Building2},
   {id:"resources-semesters",name:"Semesters",icon:Layers},
   {id:"resources-subjects",name:"Subjects",icon:GraduationCap}
  ]}]:[]),
  {label:"SETTINGS & TOOLS",items:[
   ...adminSections.filter(section=>!section.group).map(section=>({id:section.id,name:section.title,icon:section.icon})),
   {id:"resources-resource-settings",name:"Resource Settings",icon:Settings},
   {id:"media",name:"Media library",icon:Images},
   {id:"sources",name:"Source review",icon:FileCheck2},
   {id:"audit",name:"Audit history",icon:History},
   {id:"access-control",name:"Access control",icon:ShieldCheck}
  ]}
 ];
 const navigation=groups.map(group=>({...group,items:group.items.filter(item=>{
  const scope=dashboardArea(item.id);
  return !scope||permits(user,scope);
 })})).filter(group=>group.items.length);
 const links=navigation.flatMap(g=>g.items);
 const title=tab==="resources-units"?"Programmes & Departments":(links.find(l=>l.id===tab)?.name||"Page editor");

 return <div className="admin-shell">
  <aside className={"admin-sidebar "+(open?"open":"")}>
   <Link href="/admin" className="admin-brand"><LibraryBig size={26}/><span>SUSL Library<small>ADMINISTRATION</small></span></Link>
   <nav aria-label="Administration">
    {navigation.map((group,gi)=>(
     <div key={group.label||gi} className="sidebar-group">
      {group.label&&<span className="sidebar-group-label">{group.label}</span>}
      {group.items.map(l=>(
       <Link onClick={()=>setOpen(false)} href={l.id==="overview"?"/admin":"/admin/"+l.id} key={l.id} className={tab===l.id||(tab==="resources-units"&&l.id==="resources-faculties")?"active":""}>
        <l.icon size={17}/>{l.name}
       </Link>
      ))}
     </div>
    ))}
   </nav>
   <div className="admin-sidebar-bottom">
    <Link href="/"><ExternalLink size={16}/> View library website</Link>
    <button disabled={busy} onClick={()=>run(async()=>{await api("/api/auth/logout","POST",{});router.push("/login");router.refresh()})}><LogOut size={16}/> Sign out</button>
    <div className="admin-person"><span>{user.name[0]}</span><div><strong>{user.name}</strong><small>{roleLabels[user.role]}</small></div></div>
   </div>
  </aside>
  <div className="admin-workspace">
   <div className="admin-topbar">
    <button aria-label="Toggle admin menu" onClick={()=>setOpen(!open)}><PanelLeft size={20}/></button>
    <span>{tab==="overview"?"Dashboard":<><Link href="/admin" className="topbar-home">Dashboard</Link> <span>/</span> {pageId?"Edit About page":title}</>}</span>
    <span className="admin-role"><ShieldCheck size={14}/>{roleLabels[user.role]}</span>
   </div>
   <div className="admin-body">
    <div className="admin-page-heading">
     <div>
      {tab!=="overview"&&<Link href={pageId?"/admin/pages":"/admin"} className="back-to-flow"><ArrowLeft size={14}/> {pageId?"Back to About pages":"Back to Dashboard"}</Link>}
      <h1>{tab==="overview"?"Dashboard":pageId?"Edit About page":title}</h1>
      <p>{siteSection?.description||sectionDescriptions[tab]||"Keep your library information accurate and up to date."}</p>
     </div>
     {tab==="pages"&&!pageId&&<Link className="button primary" href="/admin/pages/new"><Plus size={16}/> Create page</Link>}
    </div>
    {error&&<div className="admin-alert error" role="alert">{error}</div>}
    {success&&<div className="admin-alert success" role="status">{success}</div>}
    {tab==="overview"&&<DashboardFlow access={user}/>}
    {tab==="pages"&&!pageId&&<PageList pages={pages}/>}
    {tab==="pages"&&pageId&&<PageEditor key={pageId} id={pageId} media={media} canPublish={canPublish} run={run} busy={busy} reload={load} notify={setSuccess} onMediaUploaded={item=>setMedia(previous=>[item,...previous.filter(m=>m.id!==item.id)])}/>}
    {tab==="media"&&<MediaLibrary media={media} run={run} busy={busy} reload={load} canPublish={canPublish} notify={setSuccess}/>}
    {tab==="sources"&&<SourceReview canPublish={canPublish} run={run} notify={setSuccess}/>}
    {tab==="audit"&&permits(user,"audit")&&<Audit/>}
    {tab==="access-control"&&canManageUsers&&<AccessControl run={run} notify={setSuccess} currentId={user.id} busy={busy}/>}
    {tab.startsWith("resources-")&&<ResourceAdmin key={tab} module={tab.slice(10)} access={user}/>}
    {siteSection&&(tab==="site-inbox"?<Inbox/>:<ContentAdmin key={tab} section={siteSection} publisher={canPublish} media={media} onUpload={item=>setMedia(previous=>[item,...previous.filter(file=>file.id!==item.id)])}/>)}
    {!links.some(l=>l.id===tab)&&tab!=="resources-units"&&<p>Page not found. Choose a section from the Dashboard.</p>}
   </div>
  </div>
 </div>;
}

function PageList({pages}:{pages:Page[]}){
 const [q,setQ]=useState("");
 return <div className="admin-card">
  <div className="admin-list-heading"><h2>About the library</h2><label className="admin-filter"><Search size={16}/><input aria-label="Filter pages" value={q} onChange={e=>setQ(e.target.value)} placeholder="Find a page…"/></label></div>
  <div className="page-list">
   {pages.filter(p=>(p.draftRevision?.title||p.slug).toLowerCase().includes(q.toLowerCase())).map(p=>(
    <Link key={p.id} href={"/admin/pages/"+p.id}>
     <span className="page-list-icon"><FileText size={19}/></span>
     <span><strong>{p.draftRevision?.title||p.slug}</strong><small>/{p.slug}</small></span>
     <span className={"status-pill "+(p.publishedRevisionId?"published":"draft")}>{p.publishedRevisionId?"Published":"Draft"}</span>
     {p.publishedRevisionId&&p.draftRevisionId!==p.publishedRevisionId&&<small className="draft-change">Draft changes</small>}
     <ArrowRight size={16}/>
    </Link>
   ))}
   {!pages.length&&<p className="admin-empty">No pages yet. Create a page or run the documented source import.</p>}
  </div>
 </div>;
}

type Runner=(task:()=>Promise<void>)=>Promise<void>;

function PageEditor({id,media,canPublish,run,busy,reload,notify,onMediaUploaded}:{id:string;media:MediaOption[];canPublish:boolean;run:Runner;busy:boolean;reload:()=>Promise<void>;notify:(s:string)=>void;onMediaUploaded:(media:MediaOption)=>void}){
 const router=useRouter();
 const [record,setRecord]=useState<PageDetail|null>(null);
 const [doc,setDoc]=useState<PageDocument>(structuredClone(emptyDocument));
 const [slug,setSlug]=useState("");
 const [kind,setKind]=useState<Section["kind"]>("text");
 const [preview,setPreview]=useState(false);
 const [dirty,setDirty]=useState(false);
 const refresh=useCallback(async()=>{if(id==="new")return;const p=await api<PageDetail>("/api/admin/pages/"+id);setRecord(p);setDoc(p.document);setSlug(p.slug);setDirty(false)},[id]);
 useEffect(()=>{run(refresh)},[refresh]);
 useEffect(()=>{const handler=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=""}};window.addEventListener("beforeunload",handler);return()=>window.removeEventListener("beforeunload",handler)},[dirty]);
 function update(next:PageDocument){setDoc(next);setDirty(true)}
 async function save(){const p=await api<{id:string}>("/api/admin/pages"+(id!=="new"?"/"+id:""),id==="new"?"POST":"PUT",{slug,version:record?.version||0,document:doc});await reload();if(id==="new")router.replace("/admin/pages/"+p.id);else await refresh();notify("Draft saved. The public page changes when you publish.")}
 async function action(name:string){if(!record)return;if(name==="delete"){const answer=prompt(`This permanently deletes the page and its revisions. Type ${slug} to confirm.`);if(answer!==slug)return;await api("/api/admin/pages/"+id,"DELETE",{version:record.version,confirm:answer});await reload();router.push("/admin/pages");return}if(!confirm(name==="publish"?"Publish the saved draft to the public library website?":"Remove this page from the public website?"))return;await api(`/api/admin/pages/${id}/${name}`,"POST",{version:record.version});await refresh();await reload();router.refresh();notify(name==="publish"?"Page published. The public website is up to date.":"Page unpublished.")}
 function move(i:number,offset:number){const sections=[...doc.sections];[sections[i],sections[i+offset]]=[sections[i+offset],sections[i]];update({...doc,sections})}
 const {sections}=doc;
 return <>
  <div className="editor-toolbar">
   <span className="status-pill draft">{dirty?"Unsaved changes":record?.publishedRevisionId===record?.draftRevisionId&&record?"Published version":"Draft"}</span>
   <button className="button secondary small" onClick={()=>setPreview(!preview)}><Eye size={16}/>{preview?"Continue editing":"Preview draft"}</button>
   {record?.publishedRevisionId&&<Link className="button secondary small" href={"/"+slug} target="_blank">View public page <ExternalLink size={15}/></Link>}
   <button className="button primary small" disabled={busy} onClick={()=>run(save)}><Save size={16}/>{busy?"Working…":"Save draft"}</button>
   {record&&canPublish&&<button className="button primary small" disabled={busy||dirty} onClick={()=>run(()=>action("publish"))}><CheckCircle2 size={16}/> Publish</button>}
  </div>
  {preview?(
   <div className="admin-card preview-panel"><div className="preview-banner">Draft preview · {dirty?"includes unsaved changes":"saved draft"}</div><h1>{doc.title}</h1><p>{doc.intro}</p><AboutContent document={doc} media={Object.fromEntries(media.map(m=>[m.id,m]))}/></div>
  ):(
   <>
    <div className="admin-card editor-settings">
     <h2>Page basics</h2>
     {id==="new"&&(
      <label>Page address<input value={slug} placeholder="e.g. visiting-the-library" onChange={e=>setSlug(e.target.value)}/><small>Lowercase letters, numbers and hyphens.</small></label>
     )}
     <label>Title<input aria-label="Title" value={doc.title} onChange={e=>update({...doc,title:e.target.value})}/></label>
     <label>Intro<textarea aria-label="Intro" rows={3} value={doc.intro} onChange={e=>update({...doc,intro:e.target.value})}/></label>
     <label>Navigation label<input aria-label="Navigation label" value={doc.navLabel} onChange={e=>update({...doc,navLabel:e.target.value})}/></label>
     <label>Navigation order<input aria-label="Navigation order" type="number" value={doc.navOrder} onChange={e=>update({...doc,navOrder:Number(e.target.value)})}/></label>
     <details className="editor-advanced" style={{gridColumn:"1 / -1"}}>
      <summary>More options (SEO & source notes)</summary>
      <div className="editor-advanced-body">
       <div className="form-grid">
        <label>SEO title<input aria-label="SEO title" value={doc.seoTitle} onChange={e=>update({...doc,seoTitle:e.target.value})}/></label>
        <label>SEO description<textarea aria-label="SEO description" rows={2} value={doc.seoDescription} onChange={e=>update({...doc,seoDescription:e.target.value})}/></label>
       </div>
       <label>Official source URLs<textarea aria-label="Official source URLs" rows={2} value={doc.sourceUrls.join("\n")} onChange={e=>update({...doc,sourceUrls:e.target.value.split("\n")})}/><small>One HTTPS URL per line.</small></label>
       <label>Administrator review notes<textarea aria-label="Administrator review notes" rows={2} value={doc.reviewNotes} onChange={e=>update({...doc,reviewNotes:e.target.value})}/></label>
       {id!=="new"&&<label>Page address (fixed)<input value={"/"+slug} disabled/></label>}
      </div>
     </details>
    </div>
    <h2 className="admin-subtitle">Content sections</h2>
    {sections.map((section,i)=>(
     <details className="admin-card section-editor" key={i} open>
      <summary><span>{String(i+1).padStart(2,"0")} · {section.title}</span><small>{label(section.kind)}</small></summary>
      <div className="section-editor-body">
       <div className="row-toolbar"><span>Section order</span><span><button aria-label={`Move section ${i+1} up`} disabled={i===0} onClick={()=>move(i,-1)}><ArrowUp size={16}/></button><button aria-label={`Move section ${i+1} down`} disabled={i===sections.length-1} onClick={()=>move(i,1)}><ArrowDown size={16}/></button><button aria-label={`Delete section ${i+1}`} onClick={()=>{if(confirm("Remove this section from the draft?"))update({...doc,sections:sections.filter((_,n)=>n!==i)})}}><Trash2 size={16}/></button></span></div>
       <Fields value={section as unknown as Record<string,FieldValue>} media={media} context={section.kind} onMediaUploaded={onMediaUploaded} onChange={v=>update({...doc,sections:sections.map((s,n)=>n===i?v as Section:s)})}/>
      </div>
     </details>
    ))}
    <div className="admin-card add-section"><label>Section type<select value={kind} onChange={e=>setKind(e.target.value as Section["kind"])}>{Object.keys(templates).map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label><button className="button secondary" onClick={()=>update({...doc,sections:[...sections,structuredClone(templates[kind])]})}><Plus size={16}/> Add section</button></div>
   </>
  )}
  {record&&(
   <>
    <details className="admin-card revisions">
     <summary className="revisions-summary">Revision history ({record.revisions.length} versions)</summary>
     <p>Restoring a revision creates a draft selection. Publish it to update the public website.</p>
     {record.revisions.map(r=>(
      <div key={r.id}>
       <span>{new Date(r.createdAt).toLocaleString()} · {r.author?.name||"Source import"}{r.id===record.publishedRevisionId?" · Public version":""}{r.id===record.draftRevisionId?" · Draft version":""}</span>
       {canPublish&&<button className="text-link" disabled={busy} onClick={()=>run(async()=>{if(dirty&&!confirm("Discard unsaved changes and restore this revision?"))return;await api(`/api/admin/pages/${id}/restore`,"POST",{version:record.version,revisionId:r.id});await refresh();await reload();notify("Revision restored as draft.")})}>Restore</button>}
      </div>
     ))}
    </details>
    {canPublish&&(
     <div className="danger-actions page-danger-bar">
      <button className="button secondary small" disabled={busy} onClick={()=>run(()=>action("unpublish"))}>Unpublish page</button>
      <button className="button danger small" disabled={busy} onClick={()=>run(()=>action("delete"))}><Trash2 size={15}/> Delete page</button>
     </div>
    )}
   </>
  )}
 </>;
}

function MediaLibrary({media,run,busy,reload,canPublish,notify}:{media:MediaOption[];run:Runner;busy:boolean;reload:()=>Promise<void>;canPublish:boolean;notify:(s:string)=>void}){
 const [editing,setEditing]=useState<MediaOption|null>(null);
 return <>
  <form className="admin-card upload-form" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);run(async()=>{await api("/api/admin/media","POST",data);form.reset();await reload();notify("File uploaded. Select it in a content section, then save and publish the page.")})}}>
   <h2>Upload an image or document</h2>
   <p>JPEG, PNG, WebP or PDF · up to 5 MB.</p>
   <div className="form-grid">
    <label>File<input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required/></label>
    <label>Alternative text / document title<input name="alt" required maxLength={240}/></label>
    <label>Usage permission / rights record<input name="rights" required minLength={8} maxLength={1000} placeholder="Record permission or ownership"/></label>
    <label>Official source URL (optional)<input name="sourceUrl" type="url" placeholder="https://"/></label>
   </div>
   <button className="button primary" disabled={busy}><Plus size={16}/> Upload file</button>
  </form>
  {editing&&<form className="admin-card" onSubmit={e=>{e.preventDefault();run(async()=>{await api("/api/admin/media/"+editing.id,"PUT",{alt:editing.alt,sourceUrl:editing.sourceUrl,rights:editing.rights});setEditing(null);await reload();notify("Media details updated.")})}}><h2>Edit media details</h2>{["alt","sourceUrl","rights"].map(k=><label key={k}>{label(k)}<input value={editing[k as "alt"|"sourceUrl"|"rights"]} onChange={e=>setEditing({...editing,[k]:e.target.value})}/></label>)}<button className="button primary small" disabled={busy}>Save details</button><button type="button" className="button secondary small" onClick={()=>setEditing(null)}>Cancel</button></form>}
  <div className="admin-media-grid">
   {media.map(m=>(
    <div className="admin-card media-card" key={m.id}>
     {m.mimeType.startsWith("image/")?<img alt={m.alt} src={"/media/"+m.id}/>:<div className="pdf-icon"><FileText size={40}/></div>}
     <div><h3>{m.alt}</h3><small>{mediaUsageCount(m)} revision references</small><p>{m.rights}</p><button className="text-link" onClick={()=>setEditing(m)}>Edit details</button>{canPublish&&<button className="text-link danger-text" disabled={busy||!!mediaUsageCount(m)} title={mediaUsageCount(m)?"Referenced media is retained for revision history":"Delete unused media"} onClick={()=>run(async()=>{if(!confirm("Permanently delete this unused file?"))return;await api("/api/admin/media/"+m.id,"DELETE",{confirm:"DELETE"});await reload();notify("Unused media deleted.")})}>Delete</button>}</div>
    </div>
   ))}
  </div>
 </>;
}

type Source={id:string;url:string;status:string;findings:string;fetchedAt:string;reviewedAt:string|null};
function SourceReview({canPublish,run,notify}:{canPublish:boolean;run:Runner;notify:(s:string)=>void}){
 const [sources,setSources]=useState<Source[]>([]);useEffect(()=>{run(async()=>setSources(await api<Source[]>("/api/admin/sources")))},[]);
 return <div className="source-review"><p>Source checks record what was publicly available at migration time. Confirm appointments, schedules and image rights before production publication.</p>{sources.map((s,i)=><form key={s.id} className="admin-card" onSubmit={e=>{e.preventDefault();run(async()=>{await api("/api/admin/sources/"+s.id,"PUT",{status:s.status,findings:s.findings});notify("Source review saved.")})}}><a className="text-link" href={s.url}>{s.url}<ExternalLink size={14}/></a><small>Retrieved {new Date(s.fetchedAt).toLocaleDateString()}</small><label>Review status<select disabled={!canPublish} value={s.status} onChange={e=>setSources(sources.map((r,n)=>n===i?{...r,status:e.target.value}:r))}>{["REVIEW","VERIFIED","OUTDATED","MISSING"].map(t=><option key={t}>{t}</option>)}</select></label><label>Findings<textarea rows={3} disabled={!canPublish} value={s.findings} onChange={e=>setSources(sources.map((r,n)=>n===i?{...r,findings:e.target.value}:r))}/></label>{canPublish&&<button className="button secondary small">Save review</button>}</form>)}</div>;
}

function Audit(){
 const [logs,setLogs]=useState<{id:string;action:string;detail:string;createdAt:string;actor:{name:string}|null}[]>([]);
 const [error,setError]=useState("");
 useEffect(()=>{api<typeof logs>("/api/admin/audit").then(setLogs).catch(e=>setError(e.message))},[]);
 return <div className="admin-card"><h2>Recent administrative activity</h2><p>Latest 200 events. Audit history cannot be edited through the dashboard.</p>{error&&<p role="alert">{error}</p>}<div className="table-wrap"><table><thead><tr><th>Time</th><th>Administrator</th><th>Action</th><th>Details</th></tr></thead><tbody>{logs.map(l=><tr key={l.id}><td>{new Date(l.createdAt).toLocaleString()}</td><td>{l.actor?.name||"System"}</td><td>{l.action}</td><td>{l.detail}</td></tr>)}</tbody></table></div></div>;
}
