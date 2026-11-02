"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {usePathname} from "next/navigation";
import {LibraryBig, ChevronDown, Menu, X, UserRound, ExternalLink, Phone, Mail, MapPin, ArrowUpRight, Clock3, Search} from "lucide-react";
import {site,nav} from "../content/site";
export function Header(){
 const [mobile,setMobile]=useState(false);
 const [open,setOpen]=useState<string|null>(null);
 const path=usePathname();
 useEffect(()=>{setMobile(false);setOpen(null)},[path]);
 return <header>
  <div className="topline"><div className="wrap top-inner"><a href={site.universityUrl}><ArrowUpRight size={13}/> University website</a><div><Link href="/opening-hours"><Clock3 size={13}/> Opening hours</Link><Link href="/contact">Contact</Link><a href="http://staff.lib.sab.ac.lk/">Staff portal <ExternalLink size={12}/></a></div></div></div>
  <div className="wrap brand-row"><Link href="/" className="brand"><span className="brand-mark"><LibraryBig size={30}/></span><div><strong>SUSL <i>Library</i></strong><small>Sabaragamuwa University of Sri Lanka</small></div></Link><div className="brand-actions"><Link href="/search" className="icon-link" aria-label="Search website"><Search size={21}/></Link><Link href="/account" className="account"><UserRound size={18}/> My account</Link><button type="button" className="menu-toggle" onClick={()=>setMobile(!mobile)} aria-expanded={mobile} aria-label="Toggle navigation">{mobile?<X/>:<Menu/>}</button></div></div>
  <div className={"nav-shell "+(mobile?"mobile-open":"")}><nav className="wrap nav" aria-label="Main navigation"><Link href="/" className={path==="/"?"nav-home active":"nav-home"}>Home</Link>{nav.map(group=><div className="nav-group" key={group.label}><button className={group.items.some(([,slug])=>path==="/"+slug)?"nav-button active":"nav-button"} aria-expanded={open===group.label} onClick={()=>setOpen(open===group.label?null:group.label)}>{group.label}<ChevronDown size={14}/></button><div className={"dropdown "+(open===group.label?"shown":"")}>{group.items.map(([title,slug])=><Link href={"/"+slug} key={slug} onClick={()=>{setOpen(null);setMobile(false)}}>{title}</Link>)}</div></div>)}</nav></div>
 </header>
}
export function Footer(){return <footer><div className="wrap footer-grid"><div><Link href="/" className="footer-brand"><LibraryBig/> SUSL Library</Link><p>{site.university}</p><p><MapPin size={16}/>{site.address}</p><p><Phone size={16}/><a href="tel:+94452280045">{site.phone}</a></p><p><Mail size={16}/><a href={"mailto:"+site.email}>{site.email}</a></p></div><div><h3>Explore</h3><Link href="/catalogue">Library catalogue</Link><Link href="/repository">E-Repository</Link><Link href="/databases">E-Databases</Link><Link href="/collections">Collections</Link></div><div><h3>Library information</h3><Link href="/opening-hours">Opening hours</Link><Link href="/branches">Library network</Link><Link href="/membership">Membership</Link><Link href="/staff">Staff directory</Link></div><div><h3>Get in touch</h3><Link href="/contact">Contact us</Link><Link href="/feedback">Feedback</Link><a href={site.facebook}>Facebook <ArrowUpRight size={13}/></a><a href={site.youtube}>YouTube <ArrowUpRight size={13}/></a></div></div><div className="footer-bottom"><div className="wrap"><span>© {new Date().getFullYear()} {site.university}</span><a href={site.official}>Existing library website <ArrowUpRight size={13}/></a></div></div></footer>}
