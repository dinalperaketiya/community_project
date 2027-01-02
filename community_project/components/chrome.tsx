"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {usePathname} from "next/navigation";
import {LibraryBig, ChevronDown, Menu, X, UserRound, ExternalLink, Phone, Mail, MapPin, ArrowUpRight, Clock3, Search} from "lucide-react";
import {site as assets} from "../content/site";
import type {NavGroup} from "../lib/site/navigation";
import type {SiteSettings} from "../lib/site/schema";

export function Header({site,navigation,showHours,showContact}:{site:Pick<SiteSettings,"universityUrl"|"staffUrl"|"logo">;navigation:NavGroup[];showHours:boolean;showContact:boolean}) {
 const [mobile,setMobile]=useState(false);
 const [open,setOpen]=useState<number|null>(null);
 const path=usePathname();
 useEffect(()=>{setMobile(false);setOpen(null)},[path]);
 useEffect(()=>{
  const handler=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(null);setMobile(false)}};
  document.addEventListener("keydown",handler);
  return()=>document.removeEventListener("keydown",handler);
 },[]);
 if(path.startsWith("/admin")||path==="/login")return null;
 return <header>
  <div className="topline"><div className="wrap top-inner"><a href={site.universityUrl}><ArrowUpRight size={13}/> University website</a><div>
   {showHours&&<Link href="/opening-hours"><Clock3 size={13}/> Opening hours</Link>}{showContact&&<Link href="/contact">Contact</Link>}
   {site.staffUrl&&<a href={site.staffUrl}>Staff portal <ExternalLink size={12}/></a>}
  </div></div></div>
  <div className="wrap brand-row"><Link href="/" className="brand"><img src={site.logo.imageId?"/media/"+site.logo.imageId:assets.officialLogo} alt={site.logo.caption} width={330} height={100} className="official-logo"/></Link>
   <div className="brand-actions"><Link href="/search" className="icon-link" aria-label="Search website"><Search size={21}/></Link><Link href="/login" className="account"><UserRound size={18}/> Login</Link><button type="button" className="menu-toggle" onClick={()=>setMobile(!mobile)} aria-expanded={mobile} aria-label="Toggle navigation">{mobile?<X/>:<Menu/>}</button></div>
  </div>
  <div className={"nav-shell "+(mobile?"mobile-open":"")}><nav className="wrap nav" aria-label="Main navigation"><Link href="/" className={path==="/"?"nav-home active":"nav-home"}>Home</Link>
   {navigation.map((group,index)=><div className="nav-group" key={group.label}>
    <button className={group.items.some(item=>path===item.href)?"nav-button active":"nav-button"} aria-expanded={open===index} aria-controls={"nav-"+index} onClick={()=>setOpen(open===index?null:index)}>{group.label}<ChevronDown size={14}/></button>
    <div id={"nav-"+index} className={"dropdown "+(open===index?"shown":"")}>{group.items.map((item,i)=><Link href={item.href} key={i} onClick={()=>{setOpen(null);setMobile(false)}}>{item.label}</Link>)}</div>
   </div>)}
  </nav></div>
 </header>;
}

export function Footer({site,footer}:{site:Pick<SiteSettings,"title"|"university"|"contact"|"officialUrl"|"socials">;footer:NavGroup[]}) {
 const path=usePathname();
 if(path.startsWith("/admin")||path==="/login")return null;
 return <footer><div className="wrap footer-grid">
  <div><Link href="/" className="footer-brand"><LibraryBig/> {site.title}</Link><p>{site.university}</p><p><MapPin size={16}/>{site.contact.address}</p>
   <p><Phone size={16}/><a href={"tel:"+site.contact.phone.replace(/[^+0-9]/g,"")}>{site.contact.phone}</a></p><p><Mail size={16}/><a href={"mailto:"+site.contact.email}>{site.contact.email}</a></p>
  </div>
  {footer.map((group,i)=><div key={i}><h3>{group.label}</h3>{group.items.map((item,j)=><Link key={j} href={item.href}>{item.label}</Link>)}
   {i===footer.length-1&&site.socials.map((item,j)=><a key={j} href={item.href}>{item.label} <ArrowUpRight size={13}/></a>)}
  </div>)}
  {!footer.length&&site.socials.length>0&&<div>{site.socials.map((item,i)=><a key={i} href={item.href}>{item.label}</a>)}</div>}
 </div><div className="footer-bottom"><div className="wrap"><span>© {new Date().getFullYear()} {site.university}</span><a href={site.officialUrl}>Existing library website <ArrowUpRight size={13}/></a></div></div></footer>;
}
