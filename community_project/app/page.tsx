import Link from "next/link";
import {ArrowRight, ArrowUpRight, Clock3, MapPin, GraduationCap} from "lucide-react";
import SearchBox from "../components/search-box";
import {ResourceIcon} from "../components/icons";
import {site,quickLinks,services,highlights} from "../content/site";
import {publishedPage} from "../lib/cms/repository";
import {currentAdmin} from "../lib/auth";
import type {ResourceData} from "../lib/resources/schema";
import {isSettingHiddenFor,settings} from "../lib/resources/service";

export const dynamic="force-dynamic";

export default async function Home(){
 const [page,user,resourceSettings]=await Promise.all([
  publishedPage("opening-hours").catch(()=>null),
  currentAdmin().catch(()=>null),
  settings().catch(()=>({}) as Record<string,ResourceData>)
 ]);
 const schedule=page?.document.sections.find(s=>s.kind==="hours");
 const mainHours=schedule?.kind==="hours"?schedule.rows[0]:null;
 const visibleQuickLinks=quickLinks.filter(item=>!isSettingHiddenFor(resourceSettings[item.href.slice(1)],user?.role));
 const visibleHighlights=highlights.filter(item=>!isSettingHiddenFor(resourceSettings[item.href.slice(1)],user?.role));
 return <>
 <section className="hero" style={{backgroundImage:"linear-gradient(90deg, rgba(57,9,25,.96) 0%, rgba(73,14,31,.88) 38%, rgba(73,14,31,.38) 100%), url("+site.heroImage+")"}}><div className="wrap hero-content"><div className="hero-text"><div className="eyebrow"><span/> Welcome to the university library</div><h1>Discover knowledge.<br/><em>Shape your future.</em></h1><p>{site.description}</p><SearchBox/></div></div></section>
 <section className="hours-strip"><div className="wrap strip-inner"><div><Clock3 size={23}/><span><strong>Main Library</strong><small>Regular opening hours</small></span></div><div><span><small>Monday – Friday</small><strong>{mainHours?.weekdays||"Confirm with the library"}</strong></span></div><div><span><small>Saturday</small><strong>{mainHours?.saturday||"Confirm with the library"}</strong></span></div><Link href="/opening-hours">View all hours <ArrowRight size={16}/></Link></div></section>
 <section className="wrap section resources"><div className="section-heading"><div><h2>Explore library resources</h2><p>Find the information you need, wherever you are.</p></div>{!isSettingHiddenFor(resourceSettings.collections,user?.role)&&<Link href="/collections" className="text-link">All collections <ArrowRight size={16}/></Link>}</div><div className="resource-grid">{visibleQuickLinks.map(item=><Link href={item.href} className="resource-card" key={item.href}><span className="resource-icon"><ResourceIcon name={item.icon}/></span><div><h3>{resourceSettings[item.href.slice(1)]?.title||item.title}</h3><p>{item.desc}</p></div><ArrowUpRight className="corner-arrow" size={17}/></Link>)}</div></section>
 <section className="services-shell"><div className="wrap section services-grid"><div className="services-intro"><span className="gold-line"/><h2>Here to support<br/>your next step.</h2><p>From your first day on campus to your next publication, the library is your partner in learning.</p><Link className="button primary" href="/research">Research support <ArrowRight size={18}/></Link></div><div className="service-list">{services.map(item=><Link className="service-row" key={item.href} href={item.href}><span className="service-icon"><ResourceIcon name={item.icon}/></span><span><strong>{item.title}</strong><small>{item.desc}</small></span><ArrowRight size={19}/></Link>)}</div></div></section>
 <section className="wrap section"><div className="section-heading"><div><h2>Library highlights</h2><p>Discover the services and collections available to you.</p></div><Link href="/news" className="text-link">Library news <ArrowRight size={16}/></Link></div><div className="highlight-grid">{visibleHighlights.map((item,i)=><article className="highlight" key={item.href}><div className={"highlight-image highlight-"+i} >{i===1?<ResourceIcon name="database" size={46}/>:i===2?<GraduationCap size={48} strokeWidth={1.2}/>:<ResourceIcon name="book" size={46}/>}</div><div className="highlight-body"><span>{item.category}</span><h3>{item.title}</h3><p>{item.desc}</p><Link href={item.href}>Explore <ArrowRight size={15}/></Link></div></article>)}</div></section>
 <section className="wrap visit"><div><MapPin size={27}/><div><h2>Visit our libraries</h2><p>Main Library and faculty libraries across the university.</p></div></div><Link href="/branches" className="button secondary">Library network <ArrowRight size={18}/></Link></section>
 </>
}
