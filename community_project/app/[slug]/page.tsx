import {notFound} from "next/navigation";
import Link from "next/link";
import type {Metadata} from "next";
import {ArrowUpRight, ChevronRight} from "lucide-react";
import {pages,nav} from "../../content/site";
export function generateStaticParams(){return pages.map(p=>({slug:p.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;return {title:pages.find(p=>p.slug===slug)?.title||"Library"}}
export default async function ContentPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=pages.find(x=>x.slug===slug);if(!p)notFound();
 const group=nav.find(g=>g.label===p.category);
 return <><section className="page-top"><div className="wrap"><div className="breadcrumbs"><Link href="/">Home</Link><ChevronRight size={14}/><span>{p.category}</span><ChevronRight size={14}/><span>{p.title}</span></div><h1>{p.title}</h1><p>{p.intro}</p></div></section><div className="wrap inner-layout"><aside className="sidebar"><h2>{p.category}</h2>{group?.items.map(([name,s])=><Link className={s===slug?"current":""} href={"/"+s} key={s}>{name}<ChevronRight size={15}/></Link>)}</aside><article className="content-panel">
 {p.sections.map(s=><section key={s.title}><h2>{s.title}</h2><p>{s.body}</p></section>)}
 {p.links?.length?<div className="link-list">{p.links.map(l=><a href={l.href} key={l.href}>{l.label}<ArrowUpRight size={17}/></a>)}</div>:null}
 {p.source&&<a className="button secondary" href={p.source}>View official library information <ArrowUpRight size={16}/></a>}
 </article></div></>
}
