import {notFound} from "next/navigation";
import Link from "next/link";
import type {Metadata} from "next";
import {ArrowRight, ArrowUpRight, ChevronRight, Phone, Mail, MapPin, FileText} from "lucide-react";
import {pages,nav,site,faq,highlights} from "../../content/site";
import {currentAdmin} from "../../lib/auth";
import type {ResourceData} from "../../lib/resources/schema";
import {isSettingHiddenFor,settings} from "../../lib/resources/service";
import {db} from "../../lib/db";
import {publishedPage,publishedNavigation} from "../../lib/cms/repository";
import {mediaIds} from "../../lib/cms/schema";
import AboutContent from "../../components/about-content";
import {integration} from "../../lib/integrations";
import SearchBox from "../../components/search-box";

export const dynamic="force-dynamic";

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;
 const registered=pages.find(p=>p.slug===slug&&p.category!=="About");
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
 const registered=pages.find(p=>p.slug===slug&&p.category!=="About");
 const content=registered?null:await publishedPage(slug);
 if(content){
  const {document}=content;const navigation=await publishedNavigation();
  const media=await db.media.findMany({where:{id:{in:mediaIds(document)}},select:{id:true,alt:true,mimeType:true}});
  return <><section className="page-top about-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><ChevronRight size={14}/><span>About</span></div><span className="section-kicker">SABARAGAMUWA UNIVERSITY LIBRARY</span><h1>{document.title}</h1><p>{document.intro}</p></div></section><div className="wrap about-mobile-nav">{navigation.map(n=><Link className={n.slug===slug?"current":""} href={"/"+n.slug} key={n.slug}>{n.label}</Link>)}</div><div className="wrap inner-layout"><aside className="sidebar"><h2>About the Library</h2>{navigation.map(n=><Link className={n.slug===slug?"current":""} key={n.slug} href={"/"+n.slug}>{n.label}<ChevronRight size={15}/></Link>)}</aside><article className="content-panel"><AboutContent document={document} media={Object.fromEntries(media.map(m=>[m.id,m]))}/></article></div></>;
 }
 let p=pages.find(x=>x.slug===slug&&x.category!=="About");if(!p)notFound();
 const [user,allSettings]=await Promise.all([currentAdmin().catch(()=>null),settings().catch(()=>({}) as Record<string,ResourceData>)]);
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
 {(slug==="catalogue"||slug==="repository")&&<><SearchBox initial={slug}/><p className="muted">The search is sent to the university’s published public service. Live results and item availability remain in the existing system.</p><a className="button primary" href={slug==="catalogue"?integration.kohaCatalogue:integration.repository}>Open {slug==="catalogue"?"catalogue":"repository"} <ArrowUpRight size={16}/></a></>}
 {resourceSetting?.documentId&&<div className="link-list"><a href={"/media/"+resourceSetting.documentId}><FileText size={16}/> Download document <ArrowUpRight size={17}/></a></div>}
 {resourceSetting?.relatedLinks?.length?<div className="link-list">{resourceSetting.relatedLinks.map((l,i)=>l.href.startsWith("/")?<Link href={l.href} key={i}>{l.label}<ArrowRight size={17}/></Link>:<a href={l.href} target="_blank" rel="noopener noreferrer" key={i}>{l.label}<ArrowUpRight size={17}/></a>)}</div>:null}
 {slug==="membership"&&<><h2>Undergraduate borrowing entitlements</h2><div className="table-wrap"><table><thead><tr><th>Year</th><th>Lending books</th><th>Reference books</th></tr></thead><tbody>{[[1,3,1],[2,4,1],[3,4,2],[4,5,2]].map(([year,l,r])=><tr key={year}><th>Year {year}</th><td>{l}</td><td>{r}</td></tr>)}</tbody></table></div><p className="muted">Published membership policy; confirm any updates with the library.</p></>}
 {(slug==="contact"||slug==="feedback")&&<div className="detail-grid"><div className="detail-card"><h3><Mail size={18}/> Email</h3><a href={"mailto:"+site.email}>{site.email}</a></div><div className="detail-card"><h3><Phone size={18}/> Telephone</h3><a href="tel:+94452280045">{site.phone}</a></div><div className="detail-card"><h3><MapPin size={18}/> Address</h3><p>{site.university}<br/>{site.address}</p></div></div>}
 {slug==="faq"&&<div className="faq-list">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>}
 {slug==="news"&&<div className="detail-grid">{highlights.map(h=><Link className="detail-card" href={h.href} key={h.href}><h3>{h.title}</h3><p>{h.desc}</p><span className="text-link">Read more <ArrowRight size={15}/></span></Link>)}</div>}
 {p.links?.length?<div className="link-list">{p.links.map(l=><a href={l.href} key={l.href}>{l.label}<ArrowUpRight size={17}/></a>)}</div>:null}
 {p.source&&<a className="button secondary" href={p.source}>View official library information <ArrowUpRight size={16}/></a>}
 </article></div></>
}
