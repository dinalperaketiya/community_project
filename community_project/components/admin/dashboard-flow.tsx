"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {
 Globe,ArrowDown,ArrowRight,BookOpen,Building2,Layers,GraduationCap,FileText,
 Database,Newspaper,BookMarked,Library,Landmark,Settings,Images,FileCheck2,History,ShieldCheck,Plus,ExternalLink,Inbox
} from "lucide-react";

import {dashboardArea,permits,type AccountAccess} from "../../lib/accounts/permissions";
import {adminSections,entryIcon} from "../site/admin-menu";

type CountPair={total:number;published:number};
type OverviewData={
 aboutPages:{id:string;slug:string;title:string;published:boolean;hasDraftChanges:boolean}[];
 mediaCount:number;
 sourcesToReview:number;
 taxonomy:{faculties:number;units:number;semesters:number;subjectsTotal:number;subjectsPublished:number;subjectsDraft:number;importsPending:number};
 papers:{total:number;published:number};
 resources:Record<string,CountPair>;
 site?:{pagesByGroup:Record<string,CountPair>;entriesByKind:Record<string,CountPair>};
 enquiries?:{total:number;newCount:number};
};

function countSummary(count?:CountPair){
 if(!count||count.total===0)return "0 items";
 const draft=count.total-count.published;
 return draft>0?`${count.published} live · ${draft} draft`:`${count.published} live`;
}

export default function DashboardFlow({access}:{access:AccountAccess}){
 const [data,setData]=useState<OverviewData|null>(null);
 const [error,setError]=useState("");
 const canManageSettings=permits(access,"settings");
 const canEditPapers=permits(access,"papers");
 const canEditTaxonomy=permits(access,"taxonomy");
 const canEditAbout=permits(access,"about");
 const canEditResources=permits(access,"resources");
 const hasAbout=canEditAbout;
 const hasResources=canEditPapers||canEditTaxonomy||canEditResources;
 const hasPrimary=hasAbout||hasResources;
 const hasTools=canManageSettings||permits(access,"media")||permits(access,"sources")||permits(access,"audit")||permits(access,"users");

 useEffect(()=>{
  fetch("/api/admin/overview")
   .then(async r=>{if(!r.ok)throw new Error("Could not load dashboard overview.");setData(await r.json())})
   .catch(e=>setError((e as Error).message));
 },[]);

 if(error)return <p role="alert" className="admin-alert error">{error}</p>;
 if(!data)return <div className="admin-card"><p className="muted" role="status">Loading website flow…</p></div>;

 const aboutPublished=data.aboutPages.filter(p=>p.published).length;
 const r=data.resources;
 const siteSections=adminSections.filter(section=>section.group&&permits(access,dashboardArea(section.id)!));
 const settingsSection=adminSections.find(section=>section.id==="site-settings");
 const inboxSection=adminSections.find(section=>section.id==="site-inbox");
 const settingsCount=data.site?.entriesByKind.SETTINGS;
 const enquiryNew=data.enquiries?.newCount??0;
 const enquiryTotal=data.enquiries?.total??0;

 const pastPaperSteps=[
  {href:canEditTaxonomy?"/admin/resources-faculties":null,icon:Building2,title:"Faculties & Programmes",meta:`${data.taxonomy.faculties} faculties · ${data.taxonomy.units} units`},
  {href:canEditTaxonomy?"/admin/resources-semesters":null,icon:Layers,title:"Semesters",meta:`${data.taxonomy.semesters} semesters`},
  {href:canEditTaxonomy?"/admin/resources-subjects":null,icon:GraduationCap,title:"Subjects",meta:data.taxonomy.importsPending>0?`${data.taxonomy.subjectsPublished} live · ${data.taxonomy.importsPending} to review`:`${data.taxonomy.subjectsPublished} live · ${data.taxonomy.subjectsDraft} draft`,warn:data.taxonomy.importsPending>0},
  {href:canEditPapers?"/admin/resources-past-papers":null,icon:FileText,title:"Past Papers",meta:`${data.papers.published} published · ${data.papers.total} total`}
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

  {hasPrimary&&<div className={"flow-branches"+(hasAbout!==hasResources?" single":"")}>
   {canEditAbout&&<section className="flow-branch">
    <Link href="/admin/pages" className="flow-branch-head">
     <span className="flow-branch-icon"><BookOpen size={20}/></span>
     <div>
      <span className="section-kicker">ABOUT</span>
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
        <small>/{p.slug}{p.hasDraftChanges?" · draft edits":""}</small>
       </span>
       <ArrowRight size={15}/>
      </Link>
     ))}
     <Link href="/admin/pages/new" className="flow-node flow-node-add">
      <Plus size={15}/>
      <span>Add new About page</span>
     </Link>
    </div>
   </section>}

   {(canEditPapers||canEditTaxonomy||permits(access,"resources"))&&<section className="flow-branch">
    <div className="flow-branch-head static">
     <span className="flow-branch-icon"><Library size={20}/></span>
     <div>
      <span className="section-kicker">RESOURCES</span>
      <h2>Find Resources</h2>
      <small>Past papers, collections & e-resources</small>
     </div>
    </div>

    {(canEditPapers||canEditTaxonomy)&&<div className="flow-subgroup">
     <div className="flow-subgroup-label">Past Paper Repository <small>(follow 1 → 4)</small></div>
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
        {step.href?<ArrowRight size={15}/>:<small className="muted">Restricted</small>}
       </>;
       return <div key={step.title} className="flow-chain-item">
        {step.href
         ?<Link href={step.href} className="flow-node">{inner}</Link>
         :<div className="flow-node locked">{inner}</div>}
        {i<pastPaperSteps.length-1&&<ArrowDown size={14} className="flow-chain-arrow" aria-hidden="true"/>}
       </div>;
      })}
     </div>
    </div>}

    {permits(access,"resources")&&<div className="flow-subgroup">
     <div className="flow-subgroup-label">Collections & E-Resources</div>
     <div className="flow-node-list compact">
      {resourceItems.map(item=>{
       const Icon=item.icon;
       return <Link key={item.href} href={item.href} className="flow-node">
        <Icon size={17}/>
        <span className="flow-node-text">
         <strong>{item.title}</strong>
         <small>{countSummary(item.count)}</small>
        </span>
        <ArrowRight size={15}/>
       </Link>;
      })}
     </div>
    </div>}
   </section>}
  </div>}

  {siteSections.length>0&&<div className="flow-secondary-wrap">
   <span className="flow-stem short" aria-hidden="true"/>
   <div className="flow-subgroup-label centered">Services, Research, News & Help</div>
   <div className="flow-secondary-branches">
    {siteSections.map(section=>{
     const sectionTotal=section.entries.reduce((acc,entry)=>{
      const c=entry.kind==="PAGE"?data.site?.pagesByGroup[section.group!]:data.site?.entriesByKind[entry.kind];
      return {total:acc.total+(c?.total??0),published:acc.published+(c?.published??0)};
     },{total:0,published:0});
     return <section className="flow-branch compact" key={section.id}>
      <Link href={"/admin/"+section.id} className="flow-branch-head compact">
       <span className="flow-branch-icon"><section.icon size={18}/></span>
       <div>
        <h2>{section.title}</h2>
        <small>{countSummary(sectionTotal)}</small>
       </div>
       <ArrowRight size={15}/>
      </Link>
      <div className="flow-node-list compact">
       {section.entries.map(entry=>{
        const Icon=entryIcon[entry.kind];
        const c=entry.kind==="PAGE"?data.site?.pagesByGroup[section.group!]:data.site?.entriesByKind[entry.kind];
        return <div className="flow-node flow-node-row" key={entry.kind}>
         <Icon size={16}/>
         <Link href={"/admin/"+section.id+"?view="+entry.kind} className="flow-node-link">{entry.label}</Link>
         <small className="flow-count">{countSummary(c)}</small>
        </div>;
       })}
       {section.id==="site-help"&&permits(access,"inbox")&&inboxSection&&(
        <div className="flow-node flow-node-row flow-node-connected">
         <Inbox size={16}/>
         <Link href={"/admin/"+inboxSection.id} className="flow-node-link">{inboxSection.title}</Link>
         <small className={"flow-count"+(enquiryNew>0?" flow-warn-text":"")}>
          {enquiryNew>0?`${enquiryNew} new`:`${enquiryTotal} total`}
         </small>
        </div>
       )}
      </div>
     </section>;
    })}
   </div>
  </div>}

  {hasTools&&<div className="flow-tools-wrap">
   <span className="flow-stem short" aria-hidden="true"/>
   <div className="flow-subgroup-label centered">Settings & Tools</div>
   <div className="flow-tools-row">
    {canManageSettings&&settingsSection&&(
     <Link href={"/admin/"+settingsSection.id} className="flow-tool-chip">
      <settingsSection.icon size={17}/>
      <span><strong>{settingsSection.title}</strong><small>{settingsCount?.published?"Homepage & menus live":"Setup homepage & menus"}</small></span>
     </Link>
    )}
    {canManageSettings&&(
     <Link href="/admin/resources-resource-settings" className="flow-tool-chip">
      <Settings size={17}/>
      <span><strong>Resource Settings</strong><small>Find Resources headings</small></span>
     </Link>
    )}
    {permits(access,"media")&&<Link href="/admin/media" className="flow-tool-chip">
     <Images size={17}/><span><strong>Media library</strong><small>{data.mediaCount} files</small></span>
    </Link>}
    {permits(access,"sources")&&<Link href="/admin/sources" className="flow-tool-chip">
     <FileCheck2 size={17}/><span><strong>Source review</strong><small>{data.sourcesToReview} to review</small></span>
    </Link>}
    {permits(access,"audit")&&(
     <Link href="/admin/audit" className="flow-tool-chip">
      <History size={17}/><span><strong>Audit history</strong><small>Activity log</small></span>
     </Link>
    )}
    {permits(access,"users")&&(
     <Link href="/admin/access-control" className="flow-tool-chip">
      <ShieldCheck size={17}/><span><strong>Access control</strong><small>Team & invites</small></span>
     </Link>
    )}
   </div>
  </div>}
 </div>;
}
