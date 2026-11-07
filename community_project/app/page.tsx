import Link from "next/link";
import {ArrowRight, Clock3} from "lucide-react";
import SearchBox from "../components/search-box";
import {site,hours} from "../content/site";
export default function Home(){return <>
 <section className="hero" style={{backgroundImage:"linear-gradient(90deg, rgba(57,9,25,.96) 0%, rgba(73,14,31,.88) 38%, rgba(73,14,31,.38) 100%)"}}><div className="wrap hero-content"><div className="hero-text"><div className="eyebrow"><span/> Welcome to the university library</div><h1>Discover knowledge.<br/><em>Shape your future.</em></h1><p>{site.description}</p><SearchBox/></div></div></section>
 <section className="hours-strip"><div className="wrap strip-inner"><div><Clock3 size={23}/><span><strong>Main Library</strong><small>Regular opening hours</small></span></div><div><span><small>Monday – Friday</small><strong>{site.mainHours}</strong></span></div><div><span><small>Saturday</small><strong>{hours[0].saturday}</strong></span></div><Link href="/opening-hours">View all hours <ArrowRight size={16}/></Link></div></section>
 </>}
