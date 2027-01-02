"use client";
import {useEffect,useState} from 'react';
import {CheckCircle2,Trash2,X} from 'lucide-react';
import {resourceApi,Field,type Taxonomy} from './admin-common';
import type {SubjectCandidate} from '../../lib/resources/imports';

type Candidate={id:string;batch:string;proposed:SubjectCandidate;sourceUrl:string;findings:string;status:string};
type CsvUploadResult={rows:number;added:number;batch:string;ready:number;incomplete:number;reviewIds:string[];batchIds:string[];approvalResult?:{approved:number;duplicates:number;skipped:number}};

const isCsvImport=(r:Candidate)=>r.batch.startsWith('CSV ');

export default function SubjectImports({taxonomy:tax,onApproved}:{taxonomy:Taxonomy;onApproved:()=>Promise<void>}){
 const [rows,setRows]=useState<Candidate[]>([]);
 const [q,setQ]=useState('');
 const [facultyFilter,setFacultyFilter]=useState('');
 const [readiness,setReadiness]=useState<'ALL'|'READY'|'INCOMPLETE'>('ALL');
 const [sourceFilter,setSourceFilter]=useState<'ALL'|'CSV'|'OFFICIAL'>('ALL');
 const [statusFilter,setStatusFilter]=useState('REVIEW');
 const [selectedIds,setSelectedIds]=useState<string[]>([]);
 const [bulkPublish,setBulkPublish]=useState(false);
 const [autoApproveCsv,setAutoApproveCsv]=useState(false);
 const [lastBatch,setLastBatch]=useState<CsvUploadResult|null>(null);
 const [selected,setSelected]=useState<Candidate|null>(null);
 const [faculty,setFaculty]=useState('');
 const [semester,setSemester]=useState('');
 const [unit,setUnit]=useState('');
 const [name,setName]=useState('');
 const [code,setCode]=useState('');
 const [publish,setPublish]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');

 async function load(){setRows(await resourceApi<Candidate[]>('imports'))}
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}

 function choose(row:Candidate){
  setSelected(row);
  const f=tax.faculties.find(f=>f.slug===row.proposed.facultySlug);
  setFaculty(f?.id||'');
  setSemester(tax.semesters.find(s=>s.facultyId===f?.id&&s.number===row.proposed.semester)?.id||'');
  setUnit(tax.units.find(u=>u.facultyId===f?.id&&[row.proposed.programme.toLowerCase(),row.proposed.department.toLowerCase()].includes(u.name.toLowerCase()))?.id||'');
  setName(row.proposed.name);setCode(row.proposed.code);setPublish(false);
 }

 const isCandidateReady=(r:Candidate)=>{
  if(r.status!=='REVIEW'||!r.proposed.code?.trim()||!r.proposed.semester)return false;
  const f=tax.faculties.find(x=>x.slug===r.proposed.facultySlug);
  return !!f&&tax.semesters.some(s=>s.facultyId===f.id&&s.number===r.proposed.semester);
 };

 const matches=rows.filter(r=>{
  if(r.status!==statusFilter)return false;
  if(sourceFilter==='CSV'&&!isCsvImport(r))return false;
  if(sourceFilter==='OFFICIAL'&&isCsvImport(r))return false;
  if(facultyFilter&&r.proposed.facultySlug!==facultyFilter)return false;
  const ready=!!(r.proposed.code?.trim()&&r.proposed.semester);
  if(readiness==='READY'&&!ready)return false;
  if(readiness==='INCOMPLETE'&&ready)return false;
  return !q||JSON.stringify(r).toLowerCase().includes(q.toLowerCase());
 });

 const visibleMatches=matches.slice(0,100);
 const selectedReadyIds=rows.filter(r=>selectedIds.includes(r.id)&&isCandidateReady(r)).map(r=>r.id);
 const allMatchingReady=matches.filter(isCandidateReady);
 const allMatchingIncomplete=matches.length-allMatchingReady.length;
 const matchingCsvRows=matches.filter(isCsvImport);

 const batchAllIds=lastBatch?new Set(lastBatch.batchIds):null;
 const batchExistingCount=batchAllIds?rows.filter(r=>batchAllIds.has(r.id)).length:0;
 const batchPendingIds=lastBatch?new Set(lastBatch.reviewIds):null;
 const batchPendingReady=batchPendingIds?rows.filter(r=>batchPendingIds.has(r.id)&&isCandidateReady(r)).length:0;
 const batchPendingIncomplete=batchPendingIds?rows.filter(r=>batchPendingIds.has(r.id)&&r.status==='REVIEW'&&!isCandidateReady(r)).length:0;

 function toggleId(id:string){
  setSelectedIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
 }

 async function approveAll(options:{ids?:string[];batch?:string;count:number;incompleteCount:number;label:string}){
  const target=bulkPublish?'published':'draft';
  if(!confirm(`Approve all ${options.count} ready subject(s) from ${options.label} as ${target}?${options.incompleteCount>0?` ${options.incompleteCount} incomplete row(s) missing code/semester will remain in the review queue.`:''}`))return;
  const res=await resourceApi<{approved:number;duplicates:number;skipped:number}>('imports/approve-all','POST',{
   ...(options.ids?.length?{ids:options.ids,batch:options.batch}:{facultySlug:facultyFilter||undefined,q:q||undefined}),
   publish:bulkPublish
  });
  setSelectedIds([]);
  await load();
  await onApproved();
  setNotice(`${res.approved} candidate(s) approved as ${target} (${res.duplicates} existing matched; ${res.skipped} incomplete skipped).`);
 }

 async function clearSelected(){
  if(!selectedIds.length)return;
  if(!confirm(`Clear ${selectedIds.length} selected import record(s) from the queue? Already-approved subjects in the Subjects directory will NOT be deleted.`))return;
  const res=await resourceApi<{deleted:number}>('imports/clear-selected','POST',{ids:selectedIds,confirm:'CLEAR'});
  setSelectedIds([]);
  if(selected&&selectedIds.includes(selected.id))setSelected(null);
  await load();
  setNotice(`${res.deleted} selected import record(s) cleared from the queue.`);
 }

 async function clearAll(options:{batch?:string;count:number;label:string;source?:'ALL'|'CSV'|'OFFICIAL';incompleteOnly?:boolean}){
  if(!confirm(`Clear ${options.count} ${options.label} from the import queue? Already-approved subjects in the Subjects directory will NOT be deleted.`))return;
  const res=await resourceApi<{deleted:number}>('imports/clear-all','POST',{
   ...(options.batch?{batch:options.batch,source:'ALL'}:{status:statusFilter,facultySlug:facultyFilter||undefined,q:q||undefined,source:options.source??'CSV',incompleteOnly:!!options.incompleteOnly}),
   confirm:'CLEAR'
  });
  setSelectedIds([]);
  if(options.batch)setLastBatch(null);
  setSelected(null);
  await load();
  setNotice(`${res.deleted} import record(s) cleared from the queue.`);
 }

 return <div className="admin-card import-preview">
  <h2>Subject import preview and approval</h2>
  <p>Official-source candidates remain unpublished until reviewed. Missing codes and semester assignments must be verified before publishing. Repeated imports match existing identities rather than creating duplicates.</p>
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {notice&&<p role="status" className="admin-alert success">{notice}</p>}
  <label>CSV file
   <input aria-label="Subject CSV file" type="file" accept=".csv,text/csv" disabled={busy} onChange={e=>{
    const input=e.currentTarget;
    const file=input.files?.[0];
    if(file)run(async()=>{
     if(file.size>1_500_000)throw new Error('CSV is too large.');
     const csvText=await file.text();
     input.value='';
     const result=await resourceApi<CsvUploadResult>('imports','POST',{csv:csvText,approveAll:autoApproveCsv,publish:bulkPublish});
     await load();
     setLastBatch(result);
     if(result.approvalResult){
      await onApproved();
      const r=result.approvalResult;
      setNotice(`${result.rows} rows read (${result.added} new). Approved ${r.approved} ready subject(s) as ${bulkPublish?'published':'draft'} (${r.duplicates} existing matched; ${r.skipped} incomplete kept in review).`);
     }else{
      setNotice(`${result.rows} rows read; ${result.added} new candidate(s) (${result.ready} ready, ${result.incomplete} incomplete). Review or approve all below.`);
     }
    });
   }}/>
  </label>
  <div className="resource-admin-tools" style={{marginBottom:'10px'}}>
   <label className="checkbox-label" style={{marginBottom:0}}><input type="checkbox" checked={autoApproveCsv} onChange={e=>setAutoApproveCsv(e.target.checked)}/> Approve all valid rows automatically on CSV import</label>
   <label className="checkbox-label" style={{marginBottom:0}}><input type="checkbox" checked={bulkPublish} onChange={e=>setBulkPublish(e.target.checked)}/> Publish approved subjects</label>
  </div>
  <p className="muted">CSV columns: faculty (slug), code, name, semester, department, programme, source_url, review_notes. Missing code/semester rows stay in the unpublished review queue.</p>
  {lastBatch&&batchExistingCount>0&&(
   <div className="bulk-bar" role="region" aria-label="Uploaded CSV batch approval">
    <span><strong>Uploaded CSV batch:</strong> {lastBatch.rows} read · {lastBatch.added} new · {batchPendingReady} ready{batchPendingIncomplete>0?` · ${batchPendingIncomplete} incomplete`:''}</span>
    {batchPendingReady>0&&(
     <button type="button" className="button primary small" disabled={busy} onClick={()=>run(()=>approveAll({ids:lastBatch.reviewIds,batch:lastBatch.batch,count:batchPendingReady,incompleteCount:batchPendingIncomplete,label:'the uploaded CSV'}))}>
      <CheckCircle2 size={15}/> Approve all from CSV ({batchPendingReady})
     </button>
    )}
    <button type="button" className="button danger small" disabled={busy} onClick={()=>run(()=>clearAll({batch:lastBatch.batch,count:batchExistingCount,label:'uploaded CSV record(s)'}))}>
     <Trash2 size={14}/> Clear CSV batch ({batchExistingCount})
    </button>
    <button type="button" className="button secondary small" aria-label="Dismiss CSV batch banner" onClick={()=>setLastBatch(null)}><X size={14}/></button>
   </div>
  )}
  <div className="form-grid">
   <Field label="Faculty filter">
    <select aria-label="Import faculty filter" value={facultyFilter} onChange={e=>{setFacultyFilter(e.target.value);setSelectedIds([])}}>
     <option value="">All faculties</option>
     {tax.faculties.map(f=><option key={f.id} value={f.slug}>{f.name}</option>)}
    </select>
   </Field>
   <Field label="Source">
    <select aria-label="Import source filter" value={sourceFilter} onChange={e=>{setSourceFilter(e.target.value as typeof sourceFilter);setSelectedIds([])}}>
     <option value="ALL">All sources</option>
     <option value="CSV">CSV imports only</option>
     <option value="OFFICIAL">Official LMS / curricula</option>
    </select>
   </Field>
   <Field label="Completeness">
    <select aria-label="Import readiness filter" value={readiness} onChange={e=>{setReadiness(e.target.value as typeof readiness);setSelectedIds([])}}>
     <option value="ALL">All candidates</option>
     <option value="READY">Ready (has code & semester)</option>
     <option value="INCOMPLETE">Needs review (missing code or semester)</option>
    </select>
   </Field>
   <Field label="Queue status">
    <select aria-label="Import queue status" value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setSelectedIds([])}}>
     <option value="REVIEW">Pending review</option>
     <option value="APPROVED">Approved</option>
     <option value="REJECTED">Rejected</option>
    </select>
   </Field>
   <Field label="Search import candidates">
    <input aria-label="Search import candidates" value={q} onChange={e=>setQ(e.target.value)} placeholder="Faculty, code, subject or source…"/>
   </Field>
  </div>
  <p className="muted">{matches.length} matching candidates ({statusFilter.toLowerCase()}). Showing the first 100 matches.</p>
  {(visibleMatches.length>0||matchingCsvRows.length>0)&&(
   <div className="bulk-bar">
    {visibleMatches.length>0&&(
     <button type="button" className="button secondary small" onClick={()=>setSelectedIds(selectedIds.length===visibleMatches.length?[]:visibleMatches.map(r=>r.id))}>
      {selectedIds.length===visibleMatches.length?'Clear selection':`Select ${visibleMatches.length} visible`}
     </button>
    )}
    {statusFilter==='REVIEW'&&allMatchingReady.length>0&&(
     <>
      <button type="button" className="button secondary small" disabled={busy||!selectedReadyIds.length} onClick={()=>run(async()=>{
       const res=await resourceApi<{approved:number;duplicates:number;skipped:number}>('imports/approve-bulk','POST',{ids:selectedReadyIds,publish:bulkPublish});
       setSelectedIds([]);await load();await onApproved();
       setNotice(`${res.approved} candidate(s) approved (${res.duplicates} existing matched; ${res.skipped} incomplete skipped).`);
      })}><CheckCircle2 size={15}/> Approve selected ({selectedReadyIds.length})</button>
      <button type="button" className="button primary small" disabled={busy} onClick={()=>run(()=>approveAll({count:allMatchingReady.length,incompleteCount:allMatchingIncomplete,label:facultyFilter||q?'the filtered queue':'all pending imports'}))}>
       <CheckCircle2 size={15}/> Approve all ready ({allMatchingReady.length})
      </button>
     </>
    )}
    <button type="button" className="button danger small" disabled={busy||!selectedIds.length} onClick={()=>run(clearSelected)}>
     <Trash2 size={14}/> Clear selected ({selectedIds.length})
    </button>
    {statusFilter==='REVIEW'&&allMatchingIncomplete>0&&(
     <button type="button" className="button danger small" disabled={busy} onClick={()=>run(()=>clearAll({count:allMatchingIncomplete,label:`incomplete/unclean record(s) missing code or semester (${sourceFilter==='ALL'?'all sources':sourceFilter==='CSV'?'CSV imports':'official LMS / curricula'})`,source:sourceFilter,incompleteOnly:true}))}>
      <Trash2 size={14}/> Clear all incomplete ({allMatchingIncomplete})
     </button>
    )}
    {matchingCsvRows.length>0&&sourceFilter!=='OFFICIAL'&&(
     <button type="button" className="button danger small" disabled={busy} onClick={()=>run(()=>clearAll({count:matchingCsvRows.length,label:`CSV import record(s) (${statusFilter.toLowerCase()})`,source:'CSV'}))}>
      <Trash2 size={14}/> Clear all CSV ({matchingCsvRows.length})
     </button>
    )}
   </div>
  )}
  {selected&&(
   <div className="import-review-form">
    <h3>Review: {selected.proposed.name}</h3>
    <p>{selected.findings}</p>
    <p className="muted">Source department: {selected.proposed.department||'Not supplied'} · Programme: {selected.proposed.programme||'Not supplied'}</p>
    {selected.proposed.sourceUrls.map(u=><a key={u} className="text-link" href={u} target="_blank" rel="noopener noreferrer">Official evidence ↗</a>)}
    <div className="form-grid">
     <Field label="Faculty"><select aria-label="Import faculty" value={faculty} onChange={e=>{setFaculty(e.target.value);setSemester('');setUnit('')}}><option value="">Select faculty</option>{tax.faculties.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>
     <Field label="Semester"><select aria-label="Import semester" value={semester} onChange={e=>setSemester(e.target.value)}><option value="">Unassigned</option>{tax.semesters.filter(s=>s.facultyId===faculty).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
     <Field label="Programme / department"><select aria-label="Import programme" value={unit} onChange={e=>setUnit(e.target.value)}><option value="">Not assigned</option>{tax.units.filter(u=>u.facultyId===faculty).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
     <Field label="Verified subject code"><input aria-label="Import subject code" value={code} onChange={e=>setCode(e.target.value)}/></Field>
     <Field label="Verified subject name"><input aria-label="Import subject name" value={name} onChange={e=>setName(e.target.value)}/></Field>
     <label className="checkbox-label"><input type="checkbox" checked={publish} onChange={e=>setPublish(e.target.checked)}/> Publish approved subject</label>
    </div>
    <div className="resource-admin-tools">
     <button className="button primary small" disabled={busy} onClick={()=>run(async()=>{
      const res=await resourceApi<{duplicate:boolean}>('imports/'+selected.id+'/approve','POST',{publish,document:{facultyId:faculty,semesterId:semester||null,unitId:unit||null,code,name,sourceUrls:selected.proposed.sourceUrls,reviewNotes:selected.findings,order:0}});
      setSelected(null);await load();await onApproved();
      setNotice(res.duplicate?'Candidate matched existing subject; duplicate skipped.':'Candidate approved.');
     })}>Approve import</button>
     <button className="button danger small" disabled={busy} onClick={()=>run(async()=>{if(!confirm('Reject this candidate?'))return;await resourceApi('imports/'+selected.id+'/reject','POST',{});setSelected(null);await load()})}>Reject</button>
     <button className="button secondary small" onClick={()=>setSelected(null)}>Close review</button>
    </div>
   </div>
  )}
  <div className="table-wrap">
   <table>
    <thead><tr><th/><th>Code</th><th>Subject</th><th>Faculty</th><th>Semester</th><th/></tr></thead>
    <tbody>
     {visibleMatches.map(r=>(
      <tr key={r.id}>
       <td><input type="checkbox" style={{width:'auto'}} aria-label={`Select ${r.proposed.code||r.proposed.name}`} checked={selectedIds.includes(r.id)} onChange={()=>toggleId(r.id)}/></td>
       <td>{r.proposed.code||'Review needed'}</td>
       <td>{r.proposed.name}{isCsvImport(r)&&<small className="muted">CSV import</small>}</td>
       <td>{r.proposed.facultySlug}</td>
       <td>{r.proposed.semester||'Unassigned'}</td>
       <td>{r.status==='REVIEW'&&<button className="button secondary small" onClick={()=>choose(r)}>Review</button>}</td>
      </tr>
     ))}
    </tbody>
   </table>
  </div>
 </div>;
}
