"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {Plus,Upload,Save,Eye,Download,Trash2,CheckCircle2} from 'lucide-react';
import {resourceApi,Field,Status,type Taxonomy} from './admin-common';
import HierarchyStepper from './hierarchy-stepper';

type PaperData={subjectId:string;assetId:string;year:number;academicYear:string;examType:string;sitting:string;description:string;visibility:string};
type Paper={
 id:string;version:number;archived:boolean;publishedRevisionId:string|null;draftRevisionId:string|null;
 draftRevision:PaperData&{id:string;subject:{name:string;code:string;facultyId:string;semesterId:string;unitId:string|null};asset:{id:string;originalName:string;size:number}};
 revisions?:{id:string;createdAt:string}[];
};
const fresh:PaperData={subjectId:'',assetId:'',year:new Date().getFullYear(),academicYear:'',examType:'Final',sitting:'Main sitting',description:'',visibility:'ADMIN_ONLY'};

import {permits,type AccountAccess} from "../../lib/accounts/permissions";

export default function PaperAdmin({access}:{access:AccountAccess}){
 const [tax,setTax]=useState<Taxonomy>({faculties:[],units:[],semesters:[],subjects:[]});
 const [rows,setRows]=useState<Paper[]>([]);
 const [edit,setEdit]=useState<Paper|null>(null);
 const [data,setData]=useState<PaperData>({...fresh});
 const [faculty,setFaculty]=useState('');
 const [semester,setSemester]=useState('');
 const [unit,setUnit]=useState('');
 const [subjectQuery,setSubjectQuery]=useState('');
 const [q,setQ]=useState('');
 const [start,setStart]=useState(1996);
 const [file,setFile]=useState<File|null>(null);
 const [rights,setRights]=useState('');
 const [progress,setProgress]=useState<number|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [preview,setPreview]=useState(false);
 const [status,setStatus]=useState('DRAFT');
 const [assets,setAssets]=useState<{id:string;originalName:string;_count:{revisions:number}}[]>([]);
 const canPublish=permits(access,'papers','publish');
 const canManageTaxonomy=permits(access,'taxonomy');

 async function load(){
  const [t,p,s,a]=await Promise.all([
   resourceApi<Taxonomy>('taxonomy'),
   resourceApi<Paper[]>('papers'),
   fetch('/api/resources/settings').then(r=>r.json()),
   resourceApi<typeof assets>('assets')
  ]);
  setTax(t);setRows(p);setStart(s['past-papers']?.startingYear||1996);setAssets(a);
 }

 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');setNotice('');try{await fn()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 function change(key:keyof PaperData,value:string|number){setData(previous=>({...previous,[key]:value}))}

 async function open(id:string){
  const p=await resourceApi<Paper>('papers/'+id);
  setEdit(p);
  setData({
   subjectId:p.draftRevision.subjectId,assetId:p.draftRevision.assetId,year:p.draftRevision.year,
   academicYear:p.draftRevision.academicYear,examType:p.draftRevision.examType,sitting:p.draftRevision.sitting,
   description:p.draftRevision.description,visibility:p.draftRevision.visibility
  });
  setFaculty(p.draftRevision.subject.facultyId);
  setSemester(p.draftRevision.subject.semesterId||'');
  setUnit(p.draftRevision.subject.unitId||'');
  setSubjectQuery('');setFile(null);setRights('');setProgress(null);setStatus('DRAFT');setPreview(false);
 }

 async function upload(){
  if(!file||file.type!=='application/pdf'||file.size>25*1024*1024)throw new Error('Choose a PDF up to 25 MB.');
  if(rights.trim().length<8)throw new Error('Record permission to store and share this examination paper.');
  const form=new FormData();
  form.set('file',file);form.set('rights',rights.trim());
  setProgress(0);
  try{
   const asset=await new Promise<{id:string}>((resolve,reject)=>{
    const xhr=new XMLHttpRequest();
    xhr.open('POST','/api/resources/admin/assets');
    xhr.upload.onprogress=e=>{if(e.lengthComputable)setProgress(Math.round(e.loaded/e.total*100))};
    xhr.onload=()=>{try{const response=JSON.parse(xhr.responseText);if(xhr.status>=200&&xhr.status<300)resolve(response);else reject(new Error(response.error||'PDF upload failed.'))}catch{reject(new Error('Unreadable upload response.'))}};
    xhr.onerror=()=>reject(new Error('PDF upload failed. Check the connection.'));
    xhr.timeout=120000;
    xhr.ontimeout=()=>reject(new Error('The PDF upload timed out.'));
    xhr.send(form);
   });
   change('assetId',asset.id);
   setNotice('PDF validated and stored privately. Save to attach it.');
   await load();
  }finally{setProgress(null)}
 }

 async function action(name:string){
  if(!edit?.id)return;
  if(!confirm(name==='delete'?'Permanently delete this paper and its revisions?':name+' this saved paper?'))return;
  await resourceApi('papers/'+edit.id+(name==='delete'?'':'/'+name),name==='delete'?'DELETE':'POST',{version:edit.version,confirm:'DELETE'});
  await load();
  if(name==='delete')setEdit(null);
  else await open(edit.id);
  setNotice('Paper '+name+' completed.');
 }

 const facultyUnits=tax.units.filter(u=>u.facultyId===faculty&&!u.archived);
 const matchingSubjects=tax.subjects.filter(s=>
  (s.id===data.subjectId)||(
   s.facultyId===faculty&&s.semesterId===semester&&(!unit||s.unitId===unit)&&s.status!=='ARCHIVED'&&[s.code,s.name].join(' ').toLowerCase().includes(subjectQuery.toLowerCase())
  )
 );

 return <>
  <HierarchyStepper current="past-papers" canManageTaxonomy={canManageTaxonomy}/>
  {!tax.subjects.length&&canManageTaxonomy&&(
   <p className="admin-alert success">Start by adding or importing subjects first: <Link className="text-link" href="/admin/resources-subjects">Open Subjects →</Link></p>
  )}
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {notice&&<p role="status" className="admin-alert success">{notice}</p>}
  <div className="resource-admin-tools">
   <button className="button primary small" onClick={()=>{
    setEdit({id:'',version:0,archived:false,publishedRevisionId:null,draftRevisionId:null,draftRevision:{...fresh,id:'',subject:{name:'',code:'',facultyId:'',semesterId:'',unitId:null},asset:{id:'',originalName:'',size:0}}});
    setData({...fresh});setFaculty('');setSemester('');setUnit('');setSubjectQuery('');setStatus('DRAFT');setFile(null);setRights('');setPreview(false);
   }}><Plus size={15}/> Add past paper</button>
   <input aria-label="Search managed papers" placeholder="Search papers…" value={q} onChange={e=>setQ(e.target.value)}/>
  </div>
  {edit&&(
   <form className="admin-card paper-editor" onSubmit={e=>{
    e.preventDefault();
    run(async()=>{
     const result=await resourceApi<{id:string;version:number}>('papers'+(edit.id?'/'+edit.id:''),edit.id?'PUT':'POST',{version:edit.version,document:data});
     if(status==='PUBLISHED')await resourceApi('papers/'+result.id+'/publish','POST',{version:result.version});
     await open(result.id);await load();
     setNotice(status==='PUBLISHED'?(data.visibility==='PUBLIC'?'Paper published to the public repository.':'Paper published with restricted visibility ('+data.visibility+').'):'Paper draft saved.');
    });
   }}>
    <h2>{edit.id?'Edit examination paper':'Upload examination paper'}</h2>
    <div className="form-grid">
     <Field label="Faculty">
      <select aria-label="Paper faculty" required value={faculty} onChange={e=>{setFaculty(e.target.value);setSemester('');setUnit('');change('subjectId','')}}>
       <option value="">Select faculty</option>
       {tax.faculties.filter(f=>!f.archived).map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
     </Field>
     <Field label="Semester">
      <select aria-label="Paper semester" required value={semester} disabled={!faculty} onChange={e=>{setSemester(e.target.value);change('subjectId','')}}>
       <option value="">Select semester</option>
       {tax.semesters.filter(s=>s.facultyId===faculty&&!s.archived).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
     </Field>
     {facultyUnits.length>0&&(
      <Field label="Department / degree programme">
       <select aria-label="Paper programme" value={unit} onChange={e=>{setUnit(e.target.value);change('subjectId','')}}>
        <option value="">All programmes / departments</option>
        {facultyUnits.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
       </select>
      </Field>
     )}
     <Field label="Search subject code or name">
      <input aria-label="Search paper subjects" value={subjectQuery} onChange={e=>setSubjectQuery(e.target.value)} placeholder="Type code or name…"/>
     </Field>
     <Field label={`Subject (${matchingSubjects.length} matching)`}>
      <select aria-label="Paper subject" required value={data.subjectId} onChange={e=>change('subjectId',e.target.value)}>
       <option value="">Select subject</option>
       {matchingSubjects.map(s=><option key={s.id} value={s.id}>{s.code||'No code'} — {s.name}{s.status==='DRAFT'?' [Draft]':''}</option>)}
      </select>
     </Field>
     <Field label="Examination year">
      <select aria-label="Paper examination year" value={data.year} onChange={e=>change('year',Number(e.target.value))}>
       {Array.from({length:Math.max(1,new Date().getFullYear()-start+1)},(_,i)=>new Date().getFullYear()-i).map(y=><option key={y}>{y}</option>)}
      </select>
     </Field>
     <Field label="Examination type">
      <select aria-label="Paper examination type" value={data.examType} onChange={e=>change('examType',e.target.value)}>
       {['Final','Mid-semester','Repeat','Supplementary','Other'].map(type=><option key={type}>{type}</option>)}
      </select>
     </Field>
     <Field label="Sitting / version">
      <input aria-label="Paper sitting" required value={data.sitting} onChange={e=>change('sitting',e.target.value)}/>
     </Field>
     <Field label="Visibility">
      <select aria-label="Paper visibility" value={data.visibility} onChange={e=>change('visibility',e.target.value)}>
       <option value="ADMIN_ONLY">Administrators only</option>
       <option value="STAFF_ONLY">Signed-in library staff</option>
       <option value="PUBLIC">Public — student access</option>
      </select>
     </Field>
     <Field label="After saving">
      <select aria-label="Paper publication status" value={status} onChange={e=>setStatus(e.target.value)}>
       <option value="DRAFT">Save as draft</option>
       {canPublish&&<option value="PUBLISHED">Publish</option>}
      </select>
     </Field>
    </div>
    {status==='PUBLISHED'&&data.visibility!=='PUBLIC'&&(
     <p className="admin-alert error">Visibility is “{data.visibility}”. Change it to “Public — student access” so students can see this paper.</p>
    )}
    <div className="paper-upload-box">
     <h3>{data.assetId?'PDF attached — replace or preview':'1. Upload PDF file'}</h3>
     <Field label="Past paper PDF"><input aria-label="Past paper PDF" type="file" accept="application/pdf,.pdf" onChange={e=>setFile(e.target.files?.[0]||null)} disabled={busy}/></Field>
     <Field label="Permission record"><input aria-label="Paper upload permission" value={rights} onChange={e=>setRights(e.target.value)} placeholder="Who authorized sharing this paper?"/></Field>
     <button type="button" disabled={busy} className="button secondary small" onClick={()=>run(upload)}><Upload size={15}/> {data.assetId?'Upload replacement PDF':'Upload PDF'}</button>
     {data.assetId&&(
      <>
       <button type="button" className="button secondary small" onClick={()=>setPreview(!preview)}><Eye size={15}/> {preview?'Hide preview':'Preview PDF'}</button>
       <a className="button secondary small" href={'/papers/files/'+data.assetId+'?download=1'}><Download size={15}/> Download PDF</a>
      </>
     )}
     {progress!==null&&<div role="status"><progress value={progress} max={100}/><span>{progress}% uploaded · validating PDF</span></div>}
     {preview&&data.assetId&&<iframe className="admin-pdf-preview" title="Admin past paper preview" src={'/papers/files/'+data.assetId}/>}
     <p className="muted">PDF up to 25 MB. Stays private until published with Public visibility.</p>
    </div>
    <details className="editor-advanced">
     <summary>Optional details (academic year & notes)</summary>
     <div className="editor-advanced-body">
      <div className="form-grid">
       <Field label="Academic year (optional)">
        <input aria-label="Paper academic year" value={data.academicYear} onChange={e=>change('academicYear',e.target.value)} placeholder="e.g. 2025/2026"/>
       </Field>
      </div>
      <Field label="Description (optional)">
       <textarea aria-label="Paper description" rows={2} value={data.description} onChange={e=>change('description',e.target.value)}/>
      </Field>
     </div>
    </details>
    <div className="resource-admin-tools" style={{marginTop:'18px'}}>
     <button className="button primary small" disabled={busy||!data.assetId}><Save size={15}/> Save paper</button>
     {!!edit.id&&canPublish&&<button type="button" className="button primary small" disabled={busy} onClick={()=>run(()=>action('publish'))}><CheckCircle2 size={15}/> Publish saved draft</button>}
     <button type="button" className="button secondary small" onClick={()=>setEdit(null)}>Close</button>
     {!!edit.id&&canPublish&&(
      <>
       <button type="button" className="button secondary small" disabled={busy} onClick={()=>run(()=>action('unpublish'))}>Unpublish paper</button>
       <button type="button" className="button secondary small" disabled={busy} onClick={()=>run(()=>action('archive'))}>Archive paper</button>
       <button type="button" className="button danger small" disabled={busy} onClick={()=>run(()=>action('delete'))}><Trash2 size={14}/> Delete paper</button>
      </>
     )}
    </div>
    {edit.revisions&&edit.revisions.length>0&&(
     <details className="editor-advanced">
      <summary>Revision history ({edit.revisions.length})</summary>
      <div className="editor-advanced-body">
       {edit.revisions.map(r=>(
        <div key={r.id} className="revision-line">
         <span>{new Date(r.createdAt).toLocaleString()}</span>
         {canPublish&&<button type="button" className="text-link" onClick={()=>run(async()=>{await resourceApi('papers/'+edit.id+'/restore','POST',{version:edit.version,revisionId:r.id});await open(edit.id);setNotice('Paper revision restored as draft.')})}>Restore draft</button>}
        </div>
       ))}
      </div>
     </details>
    )}
   </form>
  )}
  <div className="admin-card">
   <div className="table-wrap">
    <table>
     <thead><tr><th>Subject</th><th>Year / type / sitting</th><th>Visibility</th><th>Status</th><th/></tr></thead>
     <tbody>
      {rows.filter(r=>JSON.stringify(r.draftRevision).toLowerCase().includes(q.toLowerCase())).map(r=>(
       <tr key={r.id}>
        <td><strong>{r.draftRevision.subject.code}</strong><br/>{r.draftRevision.subject.name}</td>
        <td>{r.draftRevision.year} · {r.draftRevision.examType}{r.draftRevision.academicYear?` (${r.draftRevision.academicYear})`:''}<br/>{r.draftRevision.sitting}</td>
        <td>{r.draftRevision.visibility}</td>
        <td><Status published={!!r.publishedRevisionId} archived={r.archived}/></td>
        <td><button className="button secondary small" onClick={()=>run(()=>open(r.id))}>Edit paper</button></td>
       </tr>
      ))}
     </tbody>
    </table>
   </div>
   {!rows.length&&<p className="muted">No examination papers uploaded yet.</p>}
  </div>
  {canPublish&&assets.some(a=>!a._count.revisions)&&(
   <details className="admin-card">
    <summary>Unused PDF files ({assets.filter(a=>!a._count.revisions).length})</summary>
    <p>Referenced files are retained for draft and revision history.</p>
    {assets.filter(a=>!a._count.revisions).map(a=>(
     <div key={a.id} className="revision-line">
      <span>{a.originalName}</span>
      <button className="text-link danger-text" disabled={busy} onClick={()=>run(async()=>{if(!confirm('Permanently delete this unused PDF?'))return;await resourceApi('assets/'+a.id,'DELETE',{confirm:'DELETE'});await load()})}>Delete PDF</button>
     </div>
    ))}
   </details>
  )}
 </>;
}
