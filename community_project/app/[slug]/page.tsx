import {notFound} from "next/navigation";
import Link from "next/link";
import type {Metadata} from "next";
import {ArrowRight, ArrowUpRight, ChevronRight, FileText} from "lucide-react";
import {pages,nav} from "../../content/site";
import {currentAdmin} from "../../lib/auth";
import type {ResourceData} from "../../lib/resources/schema";
import {isSettingHiddenFor,settings} from "../../lib/resources/service";
import {db} from "../../lib/db";
import {publishedPage,publishedNavigation} from "../../lib/cms/repository";
import {mediaIds} from "../../lib/cms/schema";
import AboutContent from "../../components/about-content";
import {kohaDiscovery} from "../../lib/koha";
import {integration} from "../../lib/integrations";
import {publicByKey,publishedSettings} from "../../lib/site/repository";
import {PublicSitePage} from "../../components/site/public-page";
import SearchBox from "../../components/search-box";

export const dynamic="force-dynamic";

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;
 const milestonePage=await publicByKey("PAGE",slug);
 if(milestonePage)return {title:milestonePage.data.seoTitle||milestonePage.data.title,description:milestonePage.data.seoDescription||milestonePage.data.summary};
 const registered=pages.find(p=>p.slug===slug&&p.category==="Find Resources");
 if(registered){
  if(registered.category==="Find Resources"){
   const [user,allSettings]=await Promise.all([currentAdmin().catch(()=>null),settings()]);
   const c=allSettings[slug];
   if(isSettingHiddenFor(c,user?.role))return {title:"Page not found"};
   return {title:c?.title||registered.title,description:c?.description||registered.intro};
  }
  return {title:registered.title,description:registered.intro};
 }
 const content=await publishedPage(slug);
 if(content)return {title:content.document.seoTitle||content.document.title,description:content.document.seoDescription||content.document.intro};
 return {title:"Library"};
}

export default async function ContentPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const milestonePage=await publicByKey("PAGE",slug);
 if(milestonePage)return <PublicSitePage entry={milestonePage}/>;
 const registered=pages.find(p=>p.slug===slug&&p.category==="Find Resources");
 const content=registered?null:await publishedPage(slug);
 if(content){
  const {document}=content;const navigation=await publishedNavigation();
  const media=await db.media.findMany({where:{id:{in:mediaIds(document)}},select:{id:true,alt:true,mimeType:true}});
  return <><section className="page-top about-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><ChevronRight size={14}/><span>About</span></div><span className="section-kicker">SABARAGAMUWA UNIVERSITY LIBRARY</span><h1>{document.title}</h1><p>{document.intro}</p></div></section><div className="wrap about-mobile-nav">{navigation.map(n=><Link className={n.slug===slug?"current":""} href={"/"+n.slug} key={n.slug}>{n.label}</Link>)}</div><div className="wrap inner-layout"><aside className="sidebar"><h2>About the Library</h2>{navigation.map(n=><Link className={n.slug===slug?"current":""} key={n.slug} href={"/"+n.slug}>{n.label}<ChevronRight size={15}/></Link>)}</aside><article className="content-panel"><AboutContent document={document} media={Object.fromEntries(media.map(m=>[m.id,m]))}/></article></div></>;
 }
 let p=registered;if(!p)notFound();
 const [user,allSettings,website]=await Promise.all([currentAdmin().catch(()=>null),settings().catch(()=>({}) as Record<string,ResourceData>),publishedSettings()]);
 const resourceSetting=p.category==="Find Resources"?allSettings[slug]:undefined;
 if(p.category==="Find Resources"){
  if(isSettingHiddenFor(resourceSetting,user?.role))notFound();
  if(resourceSetting)p={...p,title:resourceSetting.title,intro:resourceSetting.description||p.intro};
 }
 const group=nav.find(g=>g.label===p.category);
 const sidebarItems=p.category==="Find Resources"
  ?(group?.items.filter(([,s])=>!isSettingHiddenFor(allSettings[s],user?.role)).map(([name,s])=>[allSettings[s]?.title||name,s] as [string,string]).sort((a,b)=>(allSettings[a[1]]?.order??99)-(allSettings[b[1]]?.order??99))||[])
  :(group?.items||[]);
 return <><section className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><ChevronRight size={14}/><span>{p.category}</span><ChevronRight size={14}/><span>{p.title}</span></div><h1>{p.title}</h1><p>{p.intro}</p></div></section><div className="wrap inner-layout"><aside className="sidebar"><h2>{p.category}</h2>{sidebarItems.map(([name,s])=><Link className={s===slug?"current":""} href={"/"+s} key={s}>{name}<ChevronRight size={15}/></Link>)}</aside><article className="content-panel">
 {resourceSetting?.imageId&&<img className="about-feature-image" src={"/media/"+resourceSetting.imageId} alt={p.title}/>}
 {p.sections.map(s=><section key={s.title}><h2>{s.title}</h2><p>{s.body}</p></section>)}
 {resourceSetting?.access&&<div className="resource-access">{resourceSetting.access}</div>}
 {(slug==="catalogue"||slug==="repository")&&<><SearchBox initial={slug}/><p className="muted">The search is sent to the university’s published public service. Live results and item availability remain in the existing system.</p><a className="button primary" href={slug==="catalogue"?(kohaDiscovery().catalogue||website.integrations.kohaCatalogue||integration.kohaCatalogue):(website.integrations.repository||integration.repository)}>Open {slug==="catalogue"?"catalogue":"repository"} <ArrowUpRight size={16}/></a></>}
 {resourceSetting?.documentId&&<div className="link-list"><a href={"/media/"+resourceSetting.documentId}><FileText size={16}/> Download document <ArrowUpRight size={17}/></a></div>}
 {resourceSetting?.relatedLinks?.length?<div className="link-list">{resourceSetting.relatedLinks.map((l,i)=>l.href.startsWith("/")?<Link href={l.href} key={i}>{l.label}<ArrowRight size={17}/></Link>:<a href={l.href} target="_blank" rel="noopener noreferrer" key={i}>{l.label}<ArrowUpRight size={17}/></a>)}</div>:null}
 {p.links?.length?<div className="link-list">{p.links.map(l=><a href={l.href} key={l.href}>{l.label}<ArrowUpRight size={17}/></a>)}</div>:null}
 {p.source&&<a className="button secondary" href={p.source}>View official library information <ArrowUpRight size={16}/></a>}
 </article></div></>
}
