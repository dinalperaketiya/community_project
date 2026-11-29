import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {pages} from "../../content/site";
import {db} from "../../lib/db";
import {currentAdmin} from "../../lib/auth";
import {toDocument,revisionInclude} from "../../lib/cms/repository";
import {publicSitePages,publicArticles,publicEntries} from "../../lib/site/repository";
import {isSettingHiddenFor,settings} from "../../lib/resources/service";
import SearchBox from "../../components/search-box";

export const metadata = {title:"Search Website"};
export default async function SearchPage({searchParams}:{searchParams:Promise<{q?:string|string[]}>}) {
 const params = await searchParams;
 const q = (typeof params.q==="string"?params.q:"").trim().slice(0,250);
 const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
 const [about,sitePages,articles,guides,resources,user] = await Promise.all([
  db.aboutPage.findMany({where:{publishedRevisionId:{not:null}},include:{publishedRevision:{include:revisionInclude}}}),
  publicSitePages(),publicArticles(),publicEntries("GUIDE"),settings(),currentAdmin(),
 ]);
 const searchable = [
  ...pages.filter(p=>p.category==="Find Resources"&&!isSettingHiddenFor(resources[p.slug],user?.role)).map(p=>({href:"/"+p.slug,title:resources[p.slug]?.title||p.title,intro:p.intro,category:p.category,text:p.sections.map(section=>section.body).join(" ")})),
  ...about.map(page=>{const data=toDocument(page.publishedRevision!);return {href:"/"+page.slug,title:data.title,intro:data.intro,category:"About",text:JSON.stringify(data.sections)}}),
  ...sitePages.map(({key,data})=>({href:"/"+key,title:data.title,intro:data.summary,category:data.group,text:JSON.stringify(data.blocks.filter(block=>block.visible))})),
  ...articles.map(({key,data})=>({href:"/news/"+key,title:data.title,intro:data.summary,category:data.category,text:JSON.stringify(data.blocks.filter(block=>block.visible))})),
  ...guides.map(({key,data})=>({href:"/research/guides/"+key,title:data.title,intro:data.summary,category:data.category,text:JSON.stringify(data.blocks.filter(block=>block.visible))})),
 ];
 const results = q?searchable.filter(p=>{const hay=[p.title,p.intro,p.category,p.text].join(" ").toLowerCase();return terms.every(t=>hay.includes(t))}):[];
 return <section className="wrap search-page"><h1>Search library website</h1><SearchBox initial="website"/>{q?<><h2>{results.length} results for “{q}”</h2>{results.length?results.map(p=><Link key={p.href} className="search-result" href={p.href}><span><small>{p.category}</small><h3>{p.title}</h3><p>{p.intro}</p></span><ArrowRight size={19}/></Link>):<p>No matching pages. Try another keyword or use the catalogue search to find books.</p>}</>:<p>Enter a keyword to find pages, services, and library information.</p>}</section>;
}
