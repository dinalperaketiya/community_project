"use client";
import {useState,useEffect} from "react";
import {Search,ArrowUpRight} from "lucide-react";
import {integration} from "../lib/integrations";
type Scope="catalogue"|"repository"|"website";
export default function SearchBox({initial="catalogue"}:{initial?:Scope}){
 const [destinations,setDestinations]=useState<{catalogue?:string;repository?:string;catalogueHome?:string;repositoryHome?:string}>({});
 useEffect(()=>{fetch('/api/public/integrations').then(response=>response.ok?response.json():{}).then(setDestinations).catch(()=>{})},[]);
 const [scope,setScope]=useState<Scope>(initial);
 const [query,setQuery]=useState("");
 const action=scope==="catalogue"?(destinations.catalogue||integration.kohaSearch):scope==="repository"?(destinations.repository||integration.repositorySearch):"/search";
 const field=scope==="catalogue"?"q":scope==="repository"?"query":"q";
 return <div className="search-module"><div className="search-tabs" aria-label="Search source">{([["catalogue","Library catalogue"],["repository","E-Repository"],["website","Website"]] as [Scope,string][]).map(([id,label])=><button type="button" key={id} className={scope===id?"selected":""} aria-pressed={scope===id} onClick={()=>setScope(id)}>{label}</button>)}</div><form action={action} method="get" className="search-form"><Search size={22}/><input aria-label={"Search "+scope} name={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder={scope==="catalogue"?"Search title, author, subject or ISBN":scope==="repository"?"Search publications and research":"Search library pages and services"} required maxLength={250}/><button className="search-button" type="submit">Search <Search size={18}/></button></form><div className="search-bottom">{scope==="catalogue"?<><span>Search the existing Koha catalogue.</span><a href={destinations.catalogueHome||integration.kohaCatalogue}>Advanced / catalogue search <ArrowUpRight size={13}/></a></>:scope==="repository"?<><span>Search the university’s institutional repository.</span><a href={destinations.repositoryHome||integration.repository}>Open repository <ArrowUpRight size={13}/></a></>:<span>Find information on this new library website.</span>}</div></div>
}
