"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {usePathname} from "next/navigation";
import {LibraryBig, ChevronDown, Menu, X, UserRound, ExternalLink, Phone, Mail, MapPin, ArrowUpRight, Clock3, Search} from "lucide-react";
import {site,nav} from "../content/site";

export type NavSettings=Record<string,{title:string;order:number;hidden?:boolean}>;

export function Header({aboutNav,resourceSettings}:{aboutNav:{slug:string;label:string}[];resourceSettings:NavSettings}){
 const [mobile,setMobile]=useState(false);
 const [open,setOpen]=useState<string|null>(null);
 const path=usePathname();
 useEffect(()=>{setMobile(false);setOpen(null)},[path]);
 useEffect(()=>{const handler=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(null);setMobile(false)}};document.addEventListener("keydown",handler);return()=>document.removeEventListener("keydown",handler)},[]);
 if(path.startsWith("/admin"))return null;
 const navigation=nav.map(g=>
  g.label==="About"
   ?{...g,items:aboutNav.map(n=>[n.label,n.slug])}
   :g.label==="Find Resources"
   ?{...g,items:g.items.filter(([,slug])=>!resourceSettings[slug]?.hidden).map(([title,slug])=>[resourceSettings[slug]?.title||title,slug]).sort((a,b)=>(resourceSettings[a[1]]?.order??99)-(resourceSettings[b[1]]?.order??99))}
   :g
 ).filter(g=>g.items.length);
 return <header>
  <div className="topline"><div className="wrap top-inner"><a href={site.universityUrl}><ArrowUpRight size={13}/> University website</a><div><Link href="/opening-hours"><Clock3 size={13}/> Opening hours</Link><Link href="/contact">Contact</Link><a href="http://staff.lib.sab.ac.lk/">Staff portal <ExternalLink size={12}/></a></div></div></div>
  <div className="wrap brand-row"><Link href="/" className="brand"><img src={site.officialLogo} alt="Main Library — Sabaragamuwa University of Sri Lanka" width={330} height={100} className="official-logo"/></Link><div className="brand-actions"><Link href="/search" className="icon-link" aria-label="Search website"><Search size={21}/></Link><Link href="/admin/login" className="account"><UserRound size={18}/> Admin Login</Link><button type="button" className="menu-toggle" onClick={()=>setMobile(!mobile)} aria-expanded={mobile} aria-label="Toggle navigation">{mobile?<X/>:<Menu/>}</button></div></div>
  <div className={"nav-shell "+(mobile?"mobile-open":"")}><nav className="wrap nav" aria-label="Main navigation"><Link href="/" className={path==="/"?"nav-home active":"nav-home"}>Home</Link>{navigation.map(group=><div className="nav-group" key={group.label}><button className={group.items.some(([,slug])=>path==="/"+slug)?"nav-button active":"nav-button"} aria-expanded={open===group.label} aria-controls={"nav-"+group.label.replaceAll(" ","-")} onClick={()=>setOpen(open===group.label?null:group.label)}>{group.label}<ChevronDown size={14}/></button><div id={"nav-"+group.label.replaceAll(" ","-")} className={"dropdown "+(open===group.label?"shown":"")}>{group.items.map(([title,slug])=><Link href={"/"+slug} key={slug} onClick={()=>{setOpen(null);setMobile(false)}}>{title}</Link>)}</div></div>)}</nav></div>
 </header>
}

export function Footer({resourceSettings={}}:{resourceSettings?:NavSettings}){
 const path=usePathname();
 if(path.startsWith("/admin"))return null;
 const explore=[["catalogue","Library catalogue"],["repository","E-Repository"],["databases","E-Databases"],["past-papers","Past papers"],["collections","Collections"]].filter(([slug])=>!resourceSettings[slug]?.hidden);
 return <footer><div className="wrap footer-grid"><div><Link href="/" className="footer-brand"><LibraryBig/> SUSL Library</Link><p>{site.university}</p><p><MapPin size={16}/>{site.address}</p><p><Phone size={16}/><a href="tel:+94452280045">{site.phone}</a></p><p><Mail size={16}/><a href={"mailto:"+site.email}>{site.email}</a></p></div><div><h3>Explore</h3>{explore.map(([slug,fallback])=><Link key={slug} href={"/"+slug}>{resourceSettings[slug]?.title||fallback}</Link>)}</div><div><h3>Library information</h3><Link href="/opening-hours">Opening hours</Link><Link href="/branches">Library network</Link><Link href="/membership">Membership</Link><Link href="/staff">Staff directory</Link></div><div><h3>Get in touch</h3><Link href="/contact">Contact us</Link><Link href="/feedback">Feedback</Link><a href={site.facebook}>Facebook <ArrowUpRight size={13}/></a><a href={site.youtube}>YouTube <ArrowUpRight size={13}/></a></div></div><div className="footer-bottom"><div className="wrap"><span>© {new Date().getFullYear()} {site.university}</span><a href={site.official}>Existing library website <ArrowUpRight size={13}/></a></div></div></footer>;
}
