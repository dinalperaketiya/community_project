import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {pages} from "../../content/site";
import SearchBox from "../../components/search-box";
export const metadata={title:"Search Website"};
export default async function SearchPage({searchParams}:{searchParams:Promise<{q?:string|string[]}>}){const params=await searchParams;const q=(typeof params.q==="string"?params.q:"").trim().slice(0,250);const terms=q.toLowerCase().split(/\s+/).filter(Boolean);const results=q?pages.filter(p=>{const hay=[p.title,p.intro,p.category,...p.sections.map(s=>s.body)].join(" ").toLowerCase();return terms.every(t=>hay.includes(t))}):[];return <section className="wrap search-page"><h1>Search library website</h1><SearchBox initial="website"/>{q?<><h2>{results.length} results for “{q}”</h2>{results.length?results.map(p=><Link key={p.slug} className="search-result" href={"/"+p.slug}><span><small>{p.category}</small><h3>{p.title}</h3><p>{p.intro}</p></span><ArrowRight size={19}/></Link>):<p>No matching pages. Try another keyword or use the catalogue search to find books.</p>}</>:<p>Enter a keyword to find pages, services, and library information.</p>}</section>}
