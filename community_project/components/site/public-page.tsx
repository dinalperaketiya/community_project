import Link from "next/link";
import {ArrowRight, ChevronRight, Mail, MapPin, Phone} from "lucide-react";
import AboutContent from "../about-content";
import EnquiryForm from "./enquiry-form";
import {Blocks, Documents, SiteImage} from "./blocks";
import {ArticleCards, Events, FAQs, groupRecords} from "./records";
import {articleSections} from "../../lib/site/schema";
import {mediaAlts, publicArticles, publicEntries, publicSitePages, publishedSettings, type PublicEntry} from "../../lib/site/repository";
import {publishedPage} from "../../lib/cms/repository";

export function PageHeading({title,summary,category}:{title:string;summary:string;category:string}) {
 return <section className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><ChevronRight size={14}/><span>{category}</span></div><h1>{title}</h1>{summary&&<p>{summary}</p>}</div></section>;
}

async function AdditionalContent({slug}:{slug:string}) {
 if (slug==="downloads") {
  const forms = (await publicEntries("FORM")).map(row=>row.data).sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title));
  return forms.length ? <>{[...groupRecords(forms)].map(([category,items])=><section key={category}><h2>{category}</h2><div className="detail-grid">
   {items.map(item=><article className="detail-card" key={item.title}><h3>{item.title}</h3><p>{item.summary}</p><Documents items={[item]}/></article>)}
  </div></section>)}</> : <p>Contact the library for a copy of the form you need.</p>;
 }
 if (slug==="training") {
  const entries = await publicEntries("EVENT");
  return <Events entries={entries} alts={await mediaAlts(entries)}/>;
 }
 if (slug==="research") {
  const entries = (await publicEntries("GUIDE")).sort((a,b)=>a.data.title.localeCompare(b.data.title));
  const alts = await mediaAlts(entries);
  return entries.length ? <section><h2>Research guides</h2><div className="detail-grid">{entries.map(({key,data})=><article className="detail-card" key={key}><SiteImage id={data.imageId} imageVisible={data.imageVisible} imageBlur={data.imageBlur} alts={alts}/><p className="muted">{data.category}</p><h3>{data.title}</h3><p>{data.summary}</p><Link className="text-link" href={"/research/guides/"+key}>Open guide <ArrowRight size={16}/></Link></article>)}</div></section> : null;
 }
 if (articleSections.some(section=>section===slug)) {
  const rows = await publicArticles();
  const entries = slug==="news" ? rows : rows.filter(({data})=>data.section===slug);
  const alts = await mediaAlts(entries);
  const featured = slug==="news" ? entries.filter(({data})=>data.featured) : [];
  return <>{featured.length>0&&<section><h2>Featured news</h2><ArticleCards entries={featured} alts={alts}/></section>}
  <section><h2>{slug==="news"?"Latest articles":"Related articles"}</h2><ArticleCards entries={entries} alts={alts}/></section></>;
 }
 if (slug==="faq") {
  const items = (await publicEntries("FAQ")).map(row=>row.data).sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title));
  return <FAQs items={items}/>;
 }
 if (slug==="contact") {
  const [settings,branches] = await Promise.all([publishedSettings(),publishedPage("branches")]);
  const {address,phone,email} = settings.contact;
  const sections = branches?.document.sections.filter(section=>section.kind==="branches") ?? [];
  return <><div className="detail-grid">
   <div className="detail-card"><h3><MapPin size={18}/> Address</h3><p>{address}</p></div>
   <div className="detail-card"><h3><Phone size={18}/> Main Library telephone</h3><a href={"tel:"+phone.replace(/[^+0-9]/g,"")}>{phone}</a></div>
   <div className="detail-card"><h3><Mail size={18}/> Email</h3><a href={"mailto:"+email}>{email}</a></div>
  </div>{branches&&sections.length>0&&<AboutContent document={{...branches.document,sections}} media={{}}/>}<EnquiryForm kind="CONTACT"/></>;
 }
 return slug==="feedback"?<EnquiryForm kind="FEEDBACK"/>:null;
}

export async function PublicSitePage({entry}:{entry:PublicEntry<"PAGE">}) {
 const {key,data} = entry;
 const [siblings,alts] = await Promise.all([publicSitePages(),mediaAlts(data)]);
 const items = siblings.filter(item=>item.data.group===data.group);
 return <><PageHeading title={data.title} summary={data.summary} category={data.group}/>
  <div className="wrap about-mobile-nav">{items.map(item=><Link href={"/"+item.key} key={item.key} className={item.key===key?"current":""}>{item.data.navLabel}</Link>)}</div>
  <div className="wrap inner-layout">
   <aside className="sidebar"><h2>{data.group}</h2>{items.map(item=><Link href={"/"+item.key} key={item.key} className={item.key===key?"current":""} aria-current={item.key===key?"page":undefined}>{item.data.navLabel}<ChevronRight size={15}/></Link>)}</aside>
   <article className="content-panel"><Blocks blocks={data.blocks} alts={alts}/><AdditionalContent slug={key}/></article>
  </div>
 </>;
}
