"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {
 Globe,ArrowDown,ArrowRight,BookOpen,Building2,Layers,GraduationCap,FileText,
 Database,Newspaper,BookMarked,Library,Landmark,Settings,Images,FileCheck2,History,ShieldCheck,Plus,ExternalLink
} from "lucide-react";

import {adminSections,entryIcon} from "../site/admin-menu";

type OverviewData={
 aboutPages:{id:string;slug:string;title:string;published:boolean;hasDraftChanges:boolean}[];
 mediaCount:number;
 sourcesToReview:number;
 taxonomy:{faculties:number;units:number;semesters:number;subjectsTotal:number;subjectsPublished:number;subjectsDraft:number;importsPending:number};
 papers:{total:number;published:number};
 resources:Record<string,{total:number;published:number}>;
};

export default function DashboardFlow({role}:{role:string}){
 const [data,setData]=useState<OverviewData|null>(null);
 const [error,setError]=useState("");
 const isAdmin=role==="ADMIN";
 const canPublish=role!=="EDITOR";

 useEffect(()=>{
  fetch("/api/admin/overview")
   .then(async r=>{if(!r.ok)throw new Error("Could not load dashboard overview.");setData(await r.json())})
   .catch(e=>setError((e as Error).message));
 },[]);

 if(error)return <p role="alert" className="admin-alert error">{error}</p>;
 if(!data)return <div className="admin-card"><p className="muted" role="status">Loading website flow…</p></div>;

 const aboutPublished=data.aboutPages.filter(p=>p.published).length;
 const r=data.resources;
 const pastPaperSteps=[
  {href:isAdmin?"/admin/resources-faculties":null,icon:Building2,title:"Faculties & Programmes",meta:`${data.taxonomy.faculties} faculties · ${data.taxonomy.units} units`},
  {href:isAdmin?"/admin/resources-semesters":null,icon:Layers,title:"Semesters",meta:`${data.taxonomy.semesters} semesters`},
  {href:isAdmin?"/admin/resources-subjects":null,icon:GraduationCap,title:"Subjects",meta:data.taxonomy.importsPending>0?`${data.taxonomy.subjectsPublished} live · ${data.taxonomy.importsPending} to review`:`${data.taxonomy.subjectsPublished} live · ${data.taxonomy.subjectsDraft} draft`,warn:data.taxonomy.importsPending>0},
  {href:"/admin/resources-past-papers",icon:FileText,title:"Past Papers",meta:`${data.papers.published} published · ${data.papers.total} total`}
 ];
 const resourceItems=[
  {href:"/admin/resources-databases",icon:Database,title:"E-Databases",count:r.DATABASE},
  {href:"/admin/resources-journals",icon:Newspaper,title:"E-Journals",count:r.JOURNAL},
  {href:"/admin/resources-ebooks",icon:BookMarked,title:"E-Books",count:r.EBOOK},
  {href:"/admin/resources-collections",icon:Library,title:"Physical Collections",count:r.COLLECTION},
  {href:"/admin/resources-government-publications",icon:Landmark,title:"Government Publications",count:r.GOVERNMENT}
 ];

 return <div className="flow-board" aria-label="Library website content flow">
  <div className="flow-root">
   <div className="flow-root-card">
    <span className="flow-root-icon"><Globe size={22}/></span>
    <div>
     <strong>SUSL Library Website</strong>
     <small>Click any block below to edit that section</small>
    </div>
    <Link href="/" className="flow-view-link">View site <ExternalLink size={14}/></Link>
   </div>
   <span className="flow-stem" aria-hidden="true"/>
  </div>

  <div className="flow-branches">
   <section className="flow-branch">
    <Link href="/admin/pages" className="flow-branch-head">
     <span className="flow-branch-icon"><BookOpen size={20}/></span>
     <div>
      <span className="section-kicker">SECTION 1</span>
      <h2>About the Library</h2>
      <small>{aboutPublished} of {data.aboutPages.length} pages published</small>
     </div>
     <ArrowRight size={17}/>
    </Link>
    <div className="flow-node-list">
     {data.aboutPages.map(p=>(
      <Link key={p.id} href={"/admin/pages/"+p.id} className="flow-node">
       <span className={"flow-dot "+(p.published?(p.hasDraftChanges?"warn":"live"):"draft")}/>
       <span className="flow-node-text">
        <strong>{p.title}</strong>
        <small>/{p.slug}{p.hasDraftChanges?" · unsaved edits":""}</small>
       </span>
       <ArrowRight size={15}/>
      </Link>
     ))}
     <Link href="/admin/pages/new" className="flow-node flow-node-add">
      <Plus size={15}/>
      <span>Add new About page</span>
     </Link>
    </div>
   </section>

   <section className="flow-branch">
    <div className="flow-branch-head static">
     <span className="flow-branch-icon"><Library size={20}/></span>
     <div>
      <span className="section-kicker">SECTION 2</span>
      <h2>Find Resources</h2>
      <small>Past papers, collections & e-resources</small>
     </div>
    </div>

    <div className="flow-subgroup">
     <div className="flow-subgroup-label">Past Paper Repository <small>(follow top to bottom)</small></div>
     <div className="flow-step-chain">
      {pastPaperSteps.map((step,i)=>{
       const Icon=step.icon;
       const inner=<>
        <span className="flow-step-num">{i+1}</span>
        <Icon size={17}/>
        <span className="flow-node-text">
         <strong>{step.title}</strong>
         <small className={step.warn?"flow-warn-text":""}>{step.meta}</small>
        </span>
        {step.href?<ArrowRight size={15}/>:<small className="muted">Admin</small>}
       </>;
       return <div key={step.title} className="flow-chain-item">
        {step.href
         ?<Link href={step.href} className="flow-node">{inner}</Link>
         :<div className="flow-node locked">{inner}</div>}
        {i<pastPaperSteps.length-1&&<ArrowDown size={14} className="flow-chain-arrow" aria-hidden="true"/>}
       </div>;
      })}
     </div>
    </div>

    <div className="flow-subgroup">
     <div className="flow-subgroup-label">Collections & E-Resources</div>
     <div className="flow-node-list compact">
      {resourceItems.map(item=>{
       const Icon=item.icon;
       const draft=item.count.total-item.count.published;
       return <Link key={item.href} href={item.href} className="flow-node">
        <Icon size={17}/>
        <span className="flow-node-text">
         <strong>{item.title}</strong>
         <small>{item.count.published} live{draft>0?` · ${draft} draft`:""}</small>
        </span>
        <ArrowRight size={15}/>
       </Link>;
      })}
      {isAdmin&&(
       <Link href="/admin/resources-resource-settings" className="flow-node subtle">
        <Settings size={17}/>
        <span className="flow-node-text">
         <strong>Page Headings & Settings</strong>
         <small>Titles, descriptions, visibility & categories</small>
        </span>
        <ArrowRight size={15}/>
       </Link>
      )}
     </div>
    </div>
   </section>
   {adminSections.filter(section=>section.group).map((section,i)=><section className="flow-branch" key={section.id}>
    <Link href={"/admin/"+section.id} className="flow-branch-head"><span className="flow-branch-icon"><section.icon size={20}/></span><div><span className="section-kicker">SECTION {i+3}</span><h2>{section.title}</h2></div><ArrowRight size={17}/></Link>
    <div className="flow-node-list">{section.entries.map(entry=>{const Icon=entryIcon[entry.kind];return <Link key={entry.kind} href={"/admin/"+section.id+"?view="+entry.kind} className="flow-node"><Icon size={17}/><span className="flow-node-text"><strong>{entry.label}</strong></span><ArrowRight size={15}/></Link>})}</div>
   </section>)}
  </div>

  <div className="flow-tools-wrap">
   <span className="flow-stem short" aria-hidden="true"/>
   <div className="flow-subgroup-label centered">Supporting Tools</div>
   <div className="flow-tools-row">
    <Link href="/admin/media" className="flow-tool-chip">
     <Images size={17}/><span><strong>Media library</strong><small>{data.mediaCount} files</small></span>
    </Link>
    <Link href="/admin/sources" className="flow-tool-chip">
     <FileCheck2 size={17}/><span><strong>Source review</strong><small>{data.sourcesToReview} to review</small></span>
    </Link>
    {canPublish&&(
     <Link href="/admin/audit" className="flow-tool-chip">
      <History size={17}/><span><strong>Audit history</strong><small>Activity log</small></span>
     </Link>
    )}
    {isAdmin&&adminSections.filter(section=>!section.group).map(section=><Link href={"/admin/"+section.id} key={section.id} className="flow-tool-chip"><section.icon size={17}/><span><strong>{section.title}</strong></span></Link>)}
   {isAdmin&&(
     <Link href="/admin/access-control" className="flow-tool-chip">
      <ShieldCheck size={17}/><span><strong>Access control</strong><small>Team & invites</small></span>
     </Link>
    )}
   </div>
  </div>
 </div>;
}
