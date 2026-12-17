"use client";
import {useEffect,useState} from 'react';
import {Plus,Save,Trash2,CheckCircle2} from 'lucide-react';
import {resourceApi,Field,type Taxonomy} from './admin-common';
import SubjectImports from './subject-imports';
import HierarchyStepper from './hierarchy-stepper';

type BulkStatus='DRAFT'|'PUBLISHED'|'ARCHIVED';

function slugifyFaculty(name:string){
 return name.toLowerCase().replace(/^faculty of\s+/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
}

export default function TaxonomyAdmin({module:initialModule}:{module:string}){
 const [activeTab,setActiveTab]=useState(initialModule);
 const [tax,setTax]=useState<Taxonomy>({faculties:[],units:[],semesters:[],subjects:[]});
 const [rows,setRows]=useState<Record<string,unknown>[]>([]);
 const [edit,setEdit]=useState<Record<string,unknown>|null>(null);
 const [slugEdited,setSlugEdited]=useState(false);
 const [q,setQ]=useState('');
 const [facultyFilter,setFacultyFilter]=useState('');
 const [statusFilter,setStatusFilter]=useState('');
 const [selectedIds,setSelectedIds]=useState<string[]>([]);
 const [bulkStatus,setBulkStatus]=useState<BulkStatus>('PUBLISHED');
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [imports,setImports]=useState(false);

 useEffect(()=>{setActiveTab(initialModule)},[initialModule]);
 const module=activeTab;

 async function load(target=module){
  const [t,r]=await Promise.all([resourceApi<Taxonomy>('taxonomy'),resourceApi<Record<string,unknown>[]>(target)]);
  setTax(t);setRows(r);
 }

 useEffect(()=>{setEdit(null);setImports(false);setFacultyFilter('');setStatusFilter('');setSelectedIds([]);load(module).catch(e=>setError(e.message))},[module]);

 function nextSemesterFor(facultyId:string){
  const nums=tax.semesters.filter(s=>s.facultyId===facultyId).map(s=>s.number);
  const next=nums.length?Math.max(...nums)+1:1;
  return {number:next,name:'Semester '+next,order:next};
 }

 function fresh(){
  const facId=facultyFilter||tax.faculties[0]?.id||'';
  setSlugEdited(false);
  if(module==='subjects')setEdit({facultyId:facId,semesterId:null,unitId:null,code:'',name:'',sourceUrls:[],reviewNotes:'',status:'DRAFT',order:0});
  else if(module==='faculties')setEdit({slug:'',name:'',order:tax.faculties.length,archived:false});
  else if(module==='units')setEdit({facultyId:facId,kind:'PROGRAMME',name:'',order:0,archived:false});
  else if(module==='categories')setEdit({kind:'DATABASE',name:'',order:0,archived:false});
  else{const s=nextSemesterFor(facId);setEdit({facultyId:facId,...s,archived:false})}
 }

 async function run(action:()=>Promise<void>){setBusy(true);setError('');setNotice('');try{await action()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const change=(key:string,value:unknown)=>setEdit({...edit,[key]:value});

 const filtered=rows.filter(r=>{
  if(facultyFilter&&r.facultyId!==facultyFilter)return false;
  if(statusFilter&&r.status!==statusFilter)return false;
  return JSON.stringify(r).toLowerCase().includes(q.toLowerCase());
 });

 function toggleId(id:string){
  setSelectedIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
 }

 async function applyBulkStatus(scope:'selected'|'all'){
  const count=scope==='selected'?selectedIds.length:filtered.length;
  if(!count)return;
  const label=scope==='selected'?`${count} selected subject(s)`:`all ${count} matching subject(s)`;
  const publishNote=bulkStatus==='PUBLISHED'?' Subjects missing a verified code/semester or under an archived faculty/semester/programme will be skipped.':'';
  if(!confirm(`Change ${label} to ${bulkStatus}?${publishNote}`))return;
  const res=await resourceApi<{updated:number;skipped:number}>('subjects/bulk-status','POST',{
   status:bulkStatus,
   ...(scope==='selected'
    ?{ids:selectedIds}
    :{facultyId:facultyFilter||undefined,currentStatus:statusFilter||undefined,q:q||undefined})
  });
  setSelectedIds([]);
  await load(module);
  setNotice(`${res.updated} subject(s) updated to ${bulkStatus}${res.skipped?` (${res.skipped} incomplete or archived skipped)`:''}.`);
 }

 const showStepper=['faculties','units','semesters','subjects'].includes(module);
 const editUnits=edit&&module==='subjects'?tax.units.filter(u=>u.facultyId===edit.facultyId):[];

 return <>
  {showStepper&&<HierarchyStepper current={module} canManageTaxonomy/>}
  {(initialModule==='faculties'||initialModule==='units')&&(
   <div className="tab-bar">
    <button type="button" className={'button small '+(module==='faculties'?'primary':'secondary')} onClick={()=>setActiveTab('faculties')}>Faculties</button>
    <button type="button" className={'button small '+(module==='units'?'primary':'secondary')} onClick={()=>setActiveTab('units')}>Programmes & Departments</button>
   </div>
  )}
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {notice&&<p role="status" className="admin-alert success">{notice}</p>}
  <div className="resource-admin-tools">
   <button className="button primary small" onClick={fresh}><Plus size={15}/> Add {module==='subjects'?'subject':module==='faculties'?'faculty':module==='units'?'programme / department':module==='semesters'?'semester':'category'}</button>
   {module==='subjects'&&<button className="button secondary small" onClick={()=>setImports(!imports)}>{imports?'Hide import preview':'Import preview / CSV'}</button>}
   {['subjects','semesters','units'].includes(module)&&(
    <select aria-label="Filter by faculty" value={facultyFilter} onChange={e=>{setFacultyFilter(e.target.value);setSelectedIds([])}}>
     <option value="">All faculties</option>
     {tax.faculties.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
    </select>
   )}
   {module==='subjects'&&(
    <select aria-label="Filter by status" value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setSelectedIds([])}}>
     <option value="">All statuses</option>
     {['DRAFT','PUBLISHED','ARCHIVED'].map(s=><option key={s}>{s}</option>)}
    </select>
   )}
   <input aria-label="Filter managed records" placeholder="Search…" value={q} onChange={e=>{setQ(e.target.value);setSelectedIds([])}}/>
  </div>
  {imports&&<SubjectImports taxonomy={tax} onApproved={()=>load('subjects')}/>}
  {edit&&(
   <form className="admin-card resource-editor" onSubmit={e=>{
    e.preventDefault();
    run(async()=>{
     const payload=module==='faculties'&&!edit.slug?{...edit,slug:slugifyFaculty(String(edit.name||''))}:edit;
     await resourceApi(module+(edit.id?'/'+edit.id:''),edit.id?'PUT':'POST',payload);
     setEdit(null);await load(module);setNotice('Record saved.');
    });
   }}>
    <h2>{edit.id?'Edit':'Add'} {module==='subjects'?'subject':module==='faculties'?'faculty':module==='units'?'programme / department':module==='semesters'?'semester':'category'}</h2>
    <div className="form-grid">
     {'facultyId' in edit&&(
      <Field label="Faculty">
       <select aria-label="Subject faculty" value={String(edit.facultyId)} onChange={e=>{
        const fid=e.target.value;
        setEdit({...edit,facultyId:fid,...(module==='subjects'?{semesterId:null,unitId:null}:module==='semesters'&&!edit.id?nextSemesterFor(fid):{})});
       }} required>
        {tax.faculties.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
       </select>
      </Field>
     )}
     {module==='subjects'&&(
      <>
       <Field label="Semester">
        <select aria-label="Subject semester" value={String(edit.semesterId||'')} onChange={e=>change('semesterId',e.target.value||null)}>
         <option value="">Unassigned</option>
         {tax.semesters.filter(s=>s.facultyId===edit.facultyId).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
       </Field>
       <Field label="Subject code"><input aria-label="Subject code" value={String(edit.code)} onChange={e=>change('code',e.target.value)} placeholder="e.g. SE1101"/></Field>
      </>
     )}
     <Field label={module==='subjects'?'Subject name':'Name'}>
      <input aria-label={module==='subjects'?'Subject name':'Record name'} value={String(edit.name)} required maxLength={240} onChange={e=>{
       const next=e.target.value;
       if(module==='faculties'&&!edit.id&&!slugEdited)setEdit({...edit,name:next,slug:slugifyFaculty(next)});
       else change('name',next);
      }}/>
     </Field>
     {module==='subjects'&&editUnits.length>0&&(
      <Field label="Programme / department">
       <select aria-label="Subject programme" value={String(edit.unitId||'')} onChange={e=>change('unitId',e.target.value||null)}>
        <option value="">Not specified</option>
        {editUnits.map(u=><option key={u.id} value={u.id}>{u.name} ({u.kind.toLowerCase()})</option>)}
       </select>
      </Field>
     )}
     {module==='semesters'&&<Field label="Semester number"><input aria-label="Semester number" type="number" min={1} max={99} value={Number(edit.number)} onChange={e=>change('number',Number(e.target.value))}/></Field>}
     {module==='units'&&<Field label="Type"><select aria-label="Unit type" value={String(edit.kind)} onChange={e=>change('kind',e.target.value)}><option>PROGRAMME</option><option>DEPARTMENT</option></select></Field>}
     {module==='categories'&&<Field label="Resource directory"><select aria-label="Category directory" value={String(edit.kind)} onChange={e=>change('kind',e.target.value)}>{['DATABASE','JOURNAL','EBOOK','COLLECTION','GOVERNMENT'].map(k=><option key={k}>{k}</option>)}</select></Field>}
     {module==='subjects'?(
      <Field label="Status"><select aria-label="Subject status" value={String(edit.status)} onChange={e=>change('status',e.target.value)}>{['DRAFT','PUBLISHED','ARCHIVED'].map(s=><option key={s}>{s}</option>)}</select></Field>
     ):(
      <label className="checkbox-label"><input type="checkbox" checked={!!edit.archived} onChange={e=>change('archived',e.target.checked)}/> Archived</label>
     )}
    </div>
    <details className="editor-advanced">
     <summary>More options</summary>
     <div className="editor-advanced-body">
      <div className="form-grid">
       {module==='faculties'&&<Field label="Slug"><input aria-label="Faculty slug" value={String(edit.slug)} required onChange={e=>{setSlugEdited(true);change('slug',e.target.value)}}/></Field>}
       <Field label="Display order"><input aria-label="Display order" type="number" min={0} value={Number(edit.order)} onChange={e=>change('order',Number(e.target.value))}/></Field>
      </div>
      {module==='subjects'&&(
       <>
        <Field label="Official source URLs (one per line)"><textarea aria-label="Subject source URLs" rows={2} value={(edit.sourceUrls as string[]).join('\n')} onChange={e=>change('sourceUrls',e.target.value.split('\n').map(s=>s.trim()).filter(Boolean))}/></Field>
        <Field label="Review notes"><textarea aria-label="Subject review notes" rows={2} value={String(edit.reviewNotes)} onChange={e=>change('reviewNotes',e.target.value)}/></Field>
       </>
      )}
     </div>
    </details>
    <div className="resource-admin-tools" style={{marginTop:'18px'}}>
     <button className="button primary small" disabled={busy}><Save size={15}/> Save record</button>
     <button className="button secondary small" type="button" onClick={()=>setEdit(null)}>Cancel</button>
     {!!edit.id&&(
      <button className="button danger small" type="button" disabled={busy} onClick={()=>run(async()=>{if(!confirm('Permanently delete this record? Referenced records must be archived instead.'))return;await resourceApi(module+'/'+edit.id,'DELETE',{confirm:'DELETE'});setEdit(null);await load(module);setNotice('Record deleted.')})}>
       <Trash2 size={15}/> Delete
      </button>
     )}
    </div>
   </form>
  )}
  <div className="admin-card">
   {module==='subjects'&&filtered.length>0&&(
    <div className="bulk-bar" role="region" aria-label="Bulk subject status controls">
     <button type="button" className="button secondary small" onClick={()=>setSelectedIds(selectedIds.length===filtered.length?[]:filtered.map(r=>String(r.id)))}>
      {selectedIds.length===filtered.length?'Clear selection':`Select all ${filtered.length}`}
     </button>
     <select aria-label="Target subject status" style={{width:'auto'}} value={bulkStatus} onChange={e=>setBulkStatus(e.target.value as BulkStatus)}>
      <option value="PUBLISHED">Set status: PUBLISHED</option>
      <option value="DRAFT">Set status: DRAFT</option>
      <option value="ARCHIVED">Set status: ARCHIVED</option>
     </select>
     <button type="button" className="button secondary small" disabled={busy||!selectedIds.length} onClick={()=>run(()=>applyBulkStatus('selected'))}>
      <CheckCircle2 size={15}/> Update selected ({selectedIds.length})
     </button>
     <button type="button" className="button primary small" disabled={busy} onClick={()=>run(()=>applyBulkStatus('all'))}>
      <CheckCircle2 size={15}/> Update all matching ({filtered.length})
     </button>
    </div>
   )}
   <div className="table-wrap">
    <table>
     <thead><tr>{module==='subjects'&&<th/>}<th>Name / subject</th><th>Faculty / category</th><th>Status</th><th/></tr></thead>
     <tbody>
      {filtered.map(r=>(
       <tr key={String(r.id)}>
        {module==='subjects'&&(
         <td><input type="checkbox" style={{width:'auto'}} aria-label={`Select subject ${String(r.code||r.name)}`} checked={selectedIds.includes(String(r.id))} onChange={()=>toggleId(String(r.id))}/></td>
        )}
        <td><strong>{String(r.code||'')}</strong> {String(r.name||'')}</td>
        <td>
         {tax.faculties.find(f=>f.id===r.facultyId)?.name||String(r.kind||'')}
         {!!r.semesterId&&<small> · {tax.semesters.find(s=>s.id===r.semesterId)?.name}</small>}
         {!!r.unitId&&<small> · {tax.units.find(u=>u.id===r.unitId)?.name}</small>}
        </td>
        <td>{String(r.status||(r.archived?'Archived':'Active'))}</td>
        <td><button className="button secondary small" onClick={()=>{setSlugEdited(true);setEdit(r)}}>Edit</button></td>
       </tr>
      ))}
     </tbody>
    </table>
   </div>
   {!filtered.length&&<p className="muted">No records match the current filter.</p>}
  </div>
 </>;
}
