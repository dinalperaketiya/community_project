"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {Search,FileText,Download,Eye,LibraryBig,ChevronLeft,ChevronRight,X,ArrowRight,ArrowUpRight} from 'lucide-react';

type Faculty={id:string;name:string;slug:string};
type Unit={id:string;name:string;facultyId:string};
type Semester={id:string;name:string;facultyId:string};
type Paper={id:string;year:number;academicYear:string;examType:string;sitting:string;description:string;subject:{code:string;name:string;faculty:string;semester:string;unit?:string};fileUrl:string};
type RelatedLink={label:string;href:string};

export default function PastPaperPortal({heading,description,startingYear,bannerImageId,accessNote,documentId,relatedLinks}:{
 heading:string;
 description:string;
 startingYear:number;
 bannerImageId?:string;
 accessNote?:string;
 documentId?:string;
 relatedLinks?:RelatedLink[];
}){
 const [taxonomy,setTaxonomy]=useState<{faculties:Faculty[];units:Unit[];semesters:Semester[]}>({faculties:[],units:[],semesters:[]});
 const [faculty,setFaculty]=useState('');
 const [semester,setSemester]=useState('');
 const [unit,setUnit]=useState('');
 const [q,setQ]=useState('');
 const [year,setYear]=useState('');
 const [page,setPage]=useState(1);
 const [data,setData]=useState<{total:number;pages:number;items:Paper[]}>({total:0,pages:0,items:[]});
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [taxError,setTaxError]=useState('');
 const [preview,setPreview]=useState<Paper|null>(null);
 const [retry,setRetry]=useState(0);

 useEffect(()=>{
  fetch('/api/resources/taxonomy')
   .then(async r=>{if(!r.ok)throw new Error('Cannot load faculty filters.');setTaxonomy(await r.json());setTaxError('')})
   .catch(e=>setTaxError(e.message));
 },[retry]);

 useEffect(()=>{
  const abort=new AbortController();
  setLoading(true);setError('');
  const delay=q?150:0;
  const timer=setTimeout(()=>{
   const params=new URLSearchParams({faculty,semester,unit,q,year,page:String(page)});
   fetch('/api/resources/papers?'+params,{signal:abort.signal})
    .then(async r=>{if(!r.ok)throw new Error('Examination papers could not be loaded. Please try again.');setData(await r.json())})
    .catch(e=>{if(e.name!=='AbortError')setError(e.message)})
    .finally(()=>{if(!abort.signal.aborted)setLoading(false)});
  },delay);
  return()=>{clearTimeout(timer);abort.abort()};
 },[faculty,semester,unit,q,year,page,retry]);

 useEffect(()=>{
  if(!preview)return;
  const listener=(e:KeyboardEvent)=>{if(e.key==='Escape')setPreview(null)};
  document.addEventListener('keydown',listener);
  return()=>document.removeEventListener('keydown',listener);
 },[preview]);

 const years=Array.from({length:Math.max(0,new Date().getFullYear()-startingYear+1)},(_,i)=>new Date().getFullYear()-i);
 function reset(){setFaculty('');setSemester('');setUnit('');setYear('');setQ('');setPage(1)}
 const combinedError=error||taxError;

 return <>
  <section className="resource-hero">
   <div className="wrap">
    <span className="section-kicker">FIND RESOURCES · EXAMINATION ARCHIVE</span>
    <h1>{heading}</h1>
    <p>{description}</p>
    {accessNote&&<div className="resource-hero-note">{accessNote}</div>}
    {(documentId||(relatedLinks&&relatedLinks.length>0))&&(
     <div className="resource-hero-links">
      {documentId&&<a href={'/media/'+documentId}><FileText size={15}/> Download guide</a>}
      {relatedLinks?.map((l,i)=>l.href.startsWith('/')?<Link key={i} href={l.href}>{l.label} <ArrowRight size={15}/></Link>:<a key={i} href={l.href} target="_blank" rel="noopener noreferrer">{l.label} <ArrowUpRight size={15}/></a>)}
     </div>
    )}
    <div className="paper-search">
     <Search size={21}/>
     <input aria-label="Search subjects" placeholder="Search by subject name or course code…" value={q} onChange={e=>{setQ(e.target.value);setPage(1)}}/>
    </div>
   </div>
  </section>
  {bannerImageId&&<div className="wrap" style={{paddingTop:'28px'}}><img className="about-feature-image" style={{marginBottom:0}} src={'/media/'+bannerImageId} alt={heading}/></div>}
  <div className="wrap repository-layout">
   <aside className="paper-filters">
    <h2>Refine your search</h2>
    <label>Faculty
     <select aria-label="Filter faculty" value={faculty} onChange={e=>{setFaculty(e.target.value);setSemester('');setUnit('');setPage(1)}}>
      <option value="">All faculties</option>
      {taxonomy.faculties.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
     </select>
    </label>
    <label>Semester
     <select aria-label="Filter semester" value={semester} disabled={!faculty} onChange={e=>{setSemester(e.target.value);setPage(1)}}>
      <option value="">All semesters</option>
      {taxonomy.semesters.filter(s=>s.facultyId===faculty).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
     </select>
    </label>
    {taxonomy.units.some(u=>!faculty||u.facultyId===faculty)&&(
     <label>Department / programme
      <select aria-label="Filter programme" value={unit} onChange={e=>{setUnit(e.target.value);setPage(1)}}>
       <option value="">All programmes</option>
       {taxonomy.units.filter(u=>!faculty||u.facultyId===faculty).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
     </label>
    )}
    <label>Examination year
     <select aria-label="Filter examination year" value={year} onChange={e=>{setYear(e.target.value);setPage(1)}}>
      <option value="">All years</option>
      {years.map(y=><option key={y}>{y}</option>)}
     </select>
    </label>
    <button className="text-link" onClick={reset}>Clear filters</button>
    <div className="repository-help"><LibraryBig size={22}/><p>Looking for a paper that isn’t here? Contact the library’s periodicals section for assistance.</p></div>
   </aside>
   <section className="paper-results" aria-live="polite" aria-busy={loading}>
    <div className="resource-results-heading">
     <h2>{loading?'Finding papers…':`${data.total} examination ${data.total===1?'paper':'papers'}`}</h2>
     <span>Authorized digital copies</span>
    </div>
    {combinedError?(
     <div className="resource-empty" role="alert"><p>{combinedError}</p><button className="button secondary" onClick={()=>setRetry(n=>n+1)}>Try again</button></div>
    ):loading?(
     <div className="paper-grid">{[1,2,3].map(i=><div key={i} className="paper-skeleton"/>)}</div>
    ):!data.items.length?(
     <div className="resource-empty">
      <FileText size={45}/>
      <h3>No papers match your search</h3>
      <p>{q||faculty||year||semester||unit?'Try another subject, year or faculty.':'The digital repository is ready for authorized papers. Published papers will appear here when the library adds them.'}</p>
      <button className="button secondary" onClick={reset}>Reset filters</button>
     </div>
    ):(
     <>
      <div className="paper-grid">
       {data.items.map(p=>(
        <article className="paper-card" key={p.id}>
         <div className="paper-card-top"><span><FileText size={24}/></span><small>{p.year} · {p.examType}</small></div>
         <span className="course-code">{p.subject.code}</span>
         <h3>{p.subject.name}</h3>
         <p>{p.subject.faculty}<br/>{p.subject.semester}{p.subject.unit?' · '+p.subject.unit:''}</p>
         <small>{p.sitting}{p.academicYear?' · Academic year '+p.academicYear:''}</small>
         {p.description&&<p>{p.description}</p>}
         <div className="paper-card-actions">
          <button onClick={()=>setPreview(p)}><Eye size={15}/> Preview</button>
          <a href={p.fileUrl+'?download=1'}><Download size={15}/> Download PDF</a>
         </div>
        </article>
       ))}
      </div>
      <nav className="resource-pagination" aria-label="Past paper result pages">
       <button disabled={page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={17}/> Previous</button>
       <span>Page {page} of {data.pages}</span>
       <button disabled={page>=data.pages} onClick={()=>setPage(p=>p+1)}>Next <ChevronRight size={17}/></button>
      </nav>
     </>
    )}
   </section>
  </div>
  {preview&&(
   <div className="pdf-modal" role="dialog" aria-modal="true" aria-label="Past paper PDF preview">
    <div className="pdf-modal-toolbar">
     <strong>{preview.subject.code} · {preview.subject.name} · {preview.year}</strong>
     <a className="button secondary small" href={preview.fileUrl+'?download=1'}>Download PDF</a>
     <button autoFocus onClick={()=>setPreview(null)} aria-label="Close PDF preview"><X/></button>
    </div>
    <iframe title="Past paper PDF" src={preview.fileUrl}/>
    <p>If your browser cannot display this PDF, use the download link.</p>
   </div>
  )}
 </>;
}
