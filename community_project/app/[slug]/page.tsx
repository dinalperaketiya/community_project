import {notFound} from "next/navigation";
import Link from "next/link";
import type {Metadata} from "next";
import {ArrowRight, ArrowUpRight, ChevronRight, Clock3, Phone, Mail, MapPin} from "lucide-react";
import {pages,nav,hours,site,faq,highlights} from "../../content/site";
import {integration} from "../../lib/integrations";
import SearchBox from "../../components/search-box";
export function generateStaticParams(){return pages.map(p=>({slug:p.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;return {title:pages.find(p=>p.slug===slug)?.title||"Library"}}
export default async function ContentPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=pages.find(x=>x.slug===slug);if(!p)notFound();
 const group=nav.find(g=>g.label===p.category);
 return <><section className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><ChevronRight size={14}/><span>{p.category}</span><ChevronRight size={14}/><span>{p.title}</span></div><h1>{p.title}</h1><p>{p.intro}</p></div></section><div className="wrap inner-layout"><aside className="sidebar"><h2>{p.category}</h2>{group?.items.map(([name,s])=><Link className={s===slug?"current":""} href={"/"+s} key={s}>{name}<ChevronRight size={15}/></Link>)}</aside><article className="content-panel">
 {p.sections.map(s=><section key={s.title}><h2>{s.title}</h2><p>{s.body}</p></section>)}
 {(slug==="catalogue"||slug==="repository")&&<><SearchBox initial={slug}/><p className="muted">The search is sent to the university's published public service. Live results and item availability remain in the existing system.</p><a className="button primary" href={slug==="catalogue"?integration.kohaCatalogue:integration.repository}>Open {slug==="catalogue"?"catalogue":"repository"} <ArrowUpRight size={16}/></a></>}
 {slug==="opening-hours"&&<><div className="table-wrap"><table><thead><tr><th>Library</th><th>Mon–Fri</th><th>Saturday</th><th>Sunday</th></tr></thead><tbody>{hours.map(h=><tr key={h.name}><th>{h.name}</th><td>{h.weekdays}</td><td>{h.saturday}</td><td>{h.sunday}</td></tr>)}</tbody></table></div><p>Opening times may change during examinations, study leave, Poya days and public holidays. Confirm with the library before visiting.</p></>}
 {slug==="branches"&&<div className="detail-grid">{hours.map(h=><div className="detail-card" key={h.name}><h3>{h.name}</h3><p><Clock3 size={16}/> {h.weekdays} (weekdays)</p><p>{h.note}</p><Link href="/opening-hours" className="text-link">Full opening hours <ArrowRight size={15}/></Link></div>)}</div>}
 {slug==="membership"&&<><h2>Undergraduate borrowing entitlements</h2><div className="table-wrap"><table><thead><tr><th>Year</th><th>Lending books</th><th>Reference books</th></tr></thead><tbody>{[[1,3,1],[2,4,1],[3,4,2],[4,5,2]].map(([year,l,r])=><tr key={year}><th>Year {year}</th><td>{l}</td><td>{r}</td></tr>)}</tbody></table></div><p className="muted">Published membership policy; confirm any updates with the library.</p></>}
 {(slug==="contact"||slug==="feedback")&&<div className="detail-grid"><div className="detail-card"><h3><Mail size={18}/> Email</h3><a href={"mailto:"+site.email}>{site.email}</a></div><div className="detail-card"><h3><Phone size={18}/> Telephone</h3><a href="tel:+94452280045">{site.phone}</a></div><div className="detail-card"><h3><MapPin size={18}/> Address</h3><p>{site.university}<br/>{site.address}</p></div></div>}
 {slug==="faq"&&<div className="faq-list">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>}
 {slug==="news"&&<div className="detail-grid">{highlights.map(h=><Link className="detail-card" href={h.href} key={h.href}><h3>{h.title}</h3><p>{h.desc}</p><span className="text-link">Read more <ArrowRight size={15}/></span></Link>)}</div>}
 {p.links?.length?<div className="link-list">{p.links.map(l=><a href={l.href} key={l.href}>{l.label}<ArrowUpRight size={17}/></a>)}</div>:null}
 {p.source&&<a className="button secondary" href={p.source}>View official library information <ArrowUpRight size={16}/></a>}
 </article></div></>
}
