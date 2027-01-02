"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {Search,ArrowUpRight,ArrowRight,LibraryBig,FileText,ChevronLeft,ChevronRight} from 'lucide-react';
import type {ResourceData} from '../../lib/resources/schema';

type Entry=ResourceData&{id:string};
type RelatedLink={label:string;href:string};
type Props={
 kind:string;
 heading:string;
 description:string;
 bannerImageId?:string;
 accessNote?:string;
 documentId?:string;
 externalUrl?:string;
 relatedLinks?:RelatedLink[];
};

const PAGE_SIZE=18;

export default function ResourceDirectory({kind,heading,description,bannerImageId,accessNote,documentId,externalUrl,relatedLinks}:Props){
 const [rows,setRows]=useState<Entry[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [q,setQ]=useState('');
 const [category,setCategory]=useState('');
 const [page,setPage]=useState(1);
 const [retry,setRetry]=useState(0);

 useEffect(()=>{
  setLoading(true);
  fetch('/api/resources/entries?kind='+kind)
   .then(async r=>{if(!r.ok)throw new Error('Resource information could not be loaded.');setRows(await r.json());setError('')})
   .catch(e=>setError(e.message))
   .finally(()=>setLoading(false));
 },[kind,retry]);

 const categories=[...new Set(rows.map(r=>r.category).filter(Boolean))];
 const filtered=rows.filter(r=>(!category||r.category===category)&&q.toLowerCase().split(/\s+/).filter(Boolean).every(term=>[r.title,r.description,r.author,r.isbn,r.publisher,r.category].join(' ').toLowerCase().includes(term)));
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
 const safePage=Math.min(page,pages);
 const pageItems=filtered.slice((safePage-1)*PAGE_SIZE,safePage*PAGE_SIZE);

 function reset(){setQ('');setCategory('');setPage(1)}

 return <>
  <section className="resource-hero">
   <div className="wrap">
    <span className="section-kicker">FIND RESOURCES · SUSL LIBRARY</span>
    <h1>{heading}</h1>
    <p>{description}</p>
    {accessNote&&<div className="resource-hero-note">{accessNote}</div>}
    {(externalUrl||documentId||(relatedLinks&&relatedLinks.length>0))&&(
     <div className="resource-hero-links">
      {externalUrl&&<a href={externalUrl} target="_blank" rel="noopener noreferrer">Open portal <ArrowUpRight size={15}/></a>}
      {documentId&&<a href={'/media/'+documentId}><FileText size={15}/> Download guide</a>}
      {relatedLinks?.map((l,i)=>l.href.startsWith('/')?<Link key={i} href={l.href}>{l.label} <ArrowRight size={15}/></Link>:<a key={i} href={l.href} target="_blank" rel="noopener noreferrer">{l.label} <ArrowUpRight size={15}/></a>)}
     </div>
    )}
   </div>
  </section>
  <section className="wrap resource-directory">
   {bannerImageId&&<img className="about-feature-image" src={'/media/'+bannerImageId} alt={heading}/>}
   <div className="directory-tools">
    <label className="directory-search">
     <Search size={19}/>
     <input aria-label="Search resources" value={q} placeholder="Search title, author, publisher or ISBN…" onChange={e=>{setQ(e.target.value);setPage(1)}}/>
    </label>
    {categories.length>1&&<select aria-label="Resource category" value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>}
   </div>
   {loading?<p role="status">Loading library resources…</p>:error?(
    <div className="resource-empty" role="alert"><p>{error}</p><button className="button secondary" onClick={()=>setRetry(r=>r+1)}>Try again</button></div>
   ):!filtered.length?(
    <div className="resource-empty">
     <LibraryBig size={42}/>
     <h2>{q||category?'No matching resources':'Information is being reviewed'}</h2>
     <p>{q||category?'Try another search or category.':'Verified entries will appear here when published by the library.'}</p>
     {(q||category)&&<button className="button secondary" onClick={reset}>Clear filters</button>}
    </div>
   ):(
    <>
     <p className="muted">{filtered.length} {filtered.length===1?'resource':'resources'}</p>
     <div className={'directory-grid '+(kind==='COLLECTION'?'collection-directory':'')}>
      {pageItems.map(r=>(
       <article className="directory-card" key={r.id}>
        {r.imageId&&<img src={'/media/'+r.imageId} alt={r.title}/>}
        <div>
         {r.category&&<span className="section-kicker">{r.category}</span>}
         <h2>{r.title}</h2>
         {r.author&&<p className="resource-author">{r.author}</p>}
         {r.publisher&&<p className="muted">{r.publisher}</p>}
         {r.isbn&&<p className="muted">ISBN {r.isbn}</p>}
         {r.description&&<p>{r.description}</p>}
         {r.access&&<div className="resource-access">{r.access}</div>}
         <div className="directory-links">
          {r.url&&<a href={r.url} target="_blank" rel="noopener noreferrer">Visit resource <ArrowUpRight size={16}/></a>}
          {r.documentId&&<a href={'/media/'+r.documentId}><FileText size={16}/> Download document</a>}
          {r.relatedLinks?.map((l,i)=>l.href.startsWith('/')?<Link key={i} href={l.href}>{l.label} <ArrowRight size={15}/></Link>:<a key={i} href={l.href} target="_blank" rel="noopener noreferrer">{l.label} <ArrowUpRight size={15}/></a>)}
          {r.sourceUrls.filter(Boolean).map(u=><a href={u} key={u} target="_blank" rel="noopener noreferrer" className="muted">Official source <ArrowUpRight size={13}/></a>)}
         </div>
        </div>
       </article>
      ))}
     </div>
     {pages>1&&(
      <nav className="resource-pagination" aria-label="Resource directory pages">
       <button disabled={safePage<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={17}/> Previous</button>
       <span>Page {safePage} of {pages}</span>
       <button disabled={safePage>=pages} onClick={()=>setPage(p=>p+1)}>Next <ChevronRight size={17}/></button>
      </nav>
     )}
    </>
   )}
  </section>
 </>;
}
