import Link from "next/link";
import {ArrowRight,ArrowUpRight,Clock3,MapPin} from "lucide-react";
import SearchBox from "../components/search-box";
import {ResourceIcon} from "../components/icons";
import {Blocks,SiteImage} from "../components/site/blocks";
import {ArticleCards} from "../components/site/records";
import {site as assets} from "../content/site";
import {publishedPage} from "../lib/cms/repository";
import {currentAdmin} from "../lib/auth";
import {mediaAlts,publicArticles} from "../lib/site/repository";
import {websiteNavigation} from "../lib/site/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
 const [page,user,news] = await Promise.all([publishedPage("opening-hours"),currentAdmin(),publicArticles()]);
 const {site,isVisible} = await websiteNavigation(user?.role);
 const schedule = page?.document.sections.find(section=>section.kind==="hours");
 const hours = schedule?.kind==="hours"?schedule.rows[0]:null;
 const featured = news.filter(article=>article.data.featured);
 const banners = site.banners.length?site.banners:[{eyebrow:"",title:site.title,emphasis:"",body:site.metadataDescription,imageId:"",linkLabel:"",href:""}];
 const alts = await mediaAlts([site,featured]);
 const sections = {
  "Hero": <>{banners.map((banner,index)=><section key={index} className={"hero"+(index?" site-extra-banner":"")} style={{backgroundImage:"linear-gradient(90deg, rgba(57,9,25,.96), rgba(73,14,31,.38)), url("+(banner.imageId?"/media/"+encodeURIComponent(banner.imageId):assets.heroImage)+")"}}>
   <div className="wrap hero-content"><div className="hero-text">{banner.eyebrow&&<div className="eyebrow"><span/>{banner.eyebrow}</div>}
    {index?<h2>{banner.title} {banner.emphasis}</h2>:<h1>{banner.title}{banner.emphasis&&<><br/><em>{banner.emphasis}</em></>}</h1>}<p>{banner.body}</p>
    {banner.href&&banner.linkLabel&&isVisible({label:banner.linkLabel,href:banner.href})&&<Link className="button secondary" href={banner.href}>{banner.linkLabel}<ArrowRight size={16}/></Link>}
    {index===0&&<SearchBox/>}
   </div></div>
  </section>)}</>,
  "Opening hours": <section className="hours-strip"><div className="wrap strip-inner"><div><Clock3 size={23}/><span><strong>{site.hoursTitle}</strong><small>{site.hoursCaption}</small></span></div>
   <div><span><small>Monday – Friday</small><strong>{hours?.weekdays||"Confirm with the library"}</strong></span></div>
   <div><span><small>Saturday</small><strong>{hours?.saturday||"Confirm with the library"}</strong></span></div>
   {page&&<Link href="/opening-hours">View all hours <ArrowRight size={16}/></Link>}
  </div></section>,
  "Quick access": <section className="wrap section resources"><div className="section-heading"><div><h2>{site.quickHeading}</h2><p>{site.quickIntro}</p></div>
   {isVisible({label:"",href:"/collections"})&&<Link href="/collections" className="text-link">All collections <ArrowRight size={16}/></Link>}
   </div><div className="resource-grid">{site.quickLinks.filter(card=>isVisible({label:card.title,href:card.href})).map((item,i)=><Link href={item.href} className="resource-card" key={i}><span className="resource-icon">{item.imageId?<SiteImage id={item.imageId} alts={alts}/>:<ResourceIcon name={item.icon}/>}</span><div><h3>{item.title}</h3><p>{item.body}</p></div><ArrowUpRight className="corner-arrow" size={17}/></Link>)}</div></section>,
  "Services": <section className="services-shell"><div className="wrap section services-grid"><div className="services-intro"><span className="gold-line"/><h2>{site.servicesHeading}</h2><p>{site.servicesIntro}</p>
   {isVisible({label:"",href:"/research"})&&<Link className="button primary" href="/research">Research support <ArrowRight size={18}/></Link>}
   </div><div className="service-list">{site.serviceLinks.filter(card=>isVisible({label:card.title,href:card.href})).map((item,i)=><Link className="service-row" key={i} href={item.href}><span className="service-icon">{item.imageId?<SiteImage id={item.imageId} alts={alts}/>:<ResourceIcon name={item.icon}/>}</span><span><strong>{item.title}</strong><small>{item.body}</small></span><ArrowRight size={19}/></Link>)}</div></div></section>,
  "Highlights": <section className="wrap section"><div className="section-heading"><div><h2>{site.highlightsHeading}</h2><p>{site.highlightsIntro}</p></div>
   {isVisible({label:"",href:"/news"})&&<Link href="/news" className="text-link">Library news <ArrowRight size={16}/></Link>}
   </div>{featured.length>0&&<ArticleCards entries={featured} alts={alts}/>}<div className="highlight-grid">{site.highlights.filter(card=>isVisible({label:card.title,href:card.href})).map((item,i)=><article className="highlight" key={i}><div className={"highlight-image highlight-"+(i%3)}>{item.imageId?<SiteImage id={item.imageId} alts={alts}/>:<ResourceIcon name={item.icon} size={46}/>}</div><div className="highlight-body"><h3>{item.title}</h3><p>{item.body}</p><Link href={item.href}>Explore <ArrowRight size={15}/></Link></div></article>)}</div></section>,
  "Announcements": site.announcements.some(block=>block.visible)?<section className="wrap section"><h2>{site.announcementsHeading}</h2><Blocks blocks={site.announcements} alts={alts}/></section>:null,
  "Visit": <section className="wrap visit"><div><MapPin size={27}/><div><h2>{site.visitTitle}</h2><p>{site.visitIntro}</p></div></div>{isVisible(site.visitLink)&&<Link href={site.visitLink.href} className="button secondary">{site.visitLink.label} <ArrowRight size={18}/></Link>}</section>,
  "Content": site.homeBlocks.some(block=>block.visible)?<section className="wrap section"><Blocks blocks={site.homeBlocks} alts={alts}/></section>:null,
 };
 return <>{site.homeOrder.map(name=><div key={name}>{sections[name]}</div>)}{!site.homeOrder.includes("Hero")&&<section className="wrap section"><h1>{site.title}</h1><SearchBox/></section>}</>;
}
