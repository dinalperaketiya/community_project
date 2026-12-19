import Link from "next/link";
import {ArrowRight, CalendarDays, Newspaper} from "lucide-react";
import {Blocks, Documents, Gallery, RichText, SiteImage} from "./blocks";
import {displayedImageId,isUpcoming, registrationOpen, relativeDate, type SiteData} from "../../lib/site/schema";
import type {PublicEntry} from "../../lib/site/repository";

export function formatDate(value:string) {
 return value ? new Intl.DateTimeFormat("en-GB",{dateStyle:"long",timeZone:"UTC"}).format(new Date(value+"T00:00:00Z")) : "";
}

export function ArticleCards({entries,alts}:{entries:PublicEntry<"ARTICLE">[];alts?:Record<string,string>}) {
 return entries.length ? <div className="highlight-grid site-articles">{entries.map(({key,data})=><article className="highlight" key={key}>
  <Link className="site-card-image" href={"/news/"+key} tabIndex={-1} aria-hidden="true">{displayedImageId(data)?<SiteImage id={data.imageId} imageBlur={data.imageBlur} alts={alts} decorative/>:<Newspaper size={41}/>}</Link>
  <div className="highlight-body"><span>{data.category}</span><h3><Link href={"/news/"+key}>{data.title}</Link></h3><p>{data.summary}</p>
   <time dateTime={data.publicationDate}>{formatDate(data.publicationDate)}</time><Link className="text-link" href={"/news/"+key}>Read article <ArrowRight size={16}/></Link>
  </div>
 </article>)}</div> : <p className="muted">There are no published articles in this section.</p>;
}

export function ArticleBody({data,alts}:{data:SiteData<"ARTICLE">;alts?:Record<string,string>}) {
 return <><p className="site-byline">{data.department} · <time dateTime={data.publicationDate}>{formatDate(data.publicationDate)}</time></p>
  <SiteImage id={data.imageId} imageVisible={data.imageVisible} imageBlur={data.imageBlur} alts={alts} className="about-feature-image"/><Blocks blocks={data.blocks} alts={alts}/>
  {data.gallery.some(displayedImageId)&&<section><h2>Gallery</h2><Gallery images={data.gallery} alts={alts}/></section>}
  {!!data.attachments.length&&<section><h2>Attachments</h2><Documents items={data.attachments}/></section>}
 </>;
}

export function GuideBody({data,alts}:{data:SiteData<"GUIDE">;alts?:Record<string,string>}) {
 return <><SiteImage id={data.imageId} imageVisible={data.imageVisible} imageBlur={data.imageBlur} className="about-feature-image" alts={alts}/><Blocks blocks={data.blocks} alts={alts}/>
  <div className="link-list">{data.links.map((item,i)=><a key={i} href={item.href}>{item.label}<ArrowRight size={16}/></a>)}</div>
  <Documents items={data.attachments}/>
 </>;
}

export function EventCard({data,alts,today=relativeDate()}:{data:SiteData<"EVENT">;alts?:Record<string,string>;today?:string}) {
 return <article className="detail-card site-event">
  <SiteImage id={data.imageId} imageVisible={data.imageVisible} imageBlur={data.imageBlur} alts={alts}/>
  <p className="site-byline"><CalendarDays size={17}/> <time dateTime={data.date}>{formatDate(data.date)}</time>{data.endDate&&data.endDate!==data.date&&<> – <time dateTime={data.endDate}>{formatDate(data.endDate)}</time></>}</p>
  <h3>{data.title}</h3><p>{data.category}{data.venue&&" · "+data.venue}</p><p>{data.summary}</p>
  {registrationOpen(data,today)&&<a className="button secondary small" href={data.registrationUrl}>Register <ArrowRight size={16}/></a>}
  {(data.blocks.length>0||data.attachments.length>0)&&<details><summary>Event details</summary><Blocks blocks={data.blocks} alts={alts}/><Documents items={data.attachments}/></details>}
 </article>;
}

export function Events({entries,alts}:{entries:PublicEntry<"EVENT">[];alts?:Record<string,string>}) {
 const today = relativeDate();
 const upcoming = entries.filter(entry=>isUpcoming(entry.data,today)).sort((a,b)=>a.data.date.localeCompare(b.data.date));
 const previous = entries.filter(entry=>!isUpcoming(entry.data,today)).sort((a,b)=>b.data.date.localeCompare(a.data.date));
 return <>{[{heading:"Upcoming workshops and webinars",items:upcoming,empty:"There are no confirmed upcoming sessions."},
  {heading:"Past workshops and webinars",items:previous,empty:"There are no published past sessions."}].map(group=><section key={group.heading}>
  <h2>{group.heading}</h2>{group.items.length?<div className="detail-grid">{group.items.map(item=><EventCard key={item.key} data={item.data} alts={alts} today={today}/>)}</div>:<p>{group.empty}</p>}
 </section>)}</>;
}

export function groupRecords<T extends {category:string}>(items:T[]) {
 const groups = new Map<string,T[]>();
 for (const item of items) {
  const group = groups.get(item.category) ?? [];
  group.push(item);
  groups.set(item.category,group);
 }
 return groups;
}

export function FAQs({items}:{items:SiteData<"FAQ">[]}) {
 return items.length ? <>{[...groupRecords(items)].map(([category,entries])=><section key={category}><h2>{category}</h2><div className="faq-list">
  {entries.map((item,i)=><details key={i}><summary>{item.title}</summary><RichText body={item.answer}/></details>)}
 </div></section>)}</> : <p>Contact the library for help with your question.</p>;
}
