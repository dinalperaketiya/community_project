"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {Plus,Save,Eye,Trash2,Upload,ArrowUp,ArrowDown,Settings} from 'lucide-react';
import {emptyResource,type ResourceData} from '../../lib/resources/schema';
import {resourceApi,Field,Status} from './admin-common';
import ImagePicker from '../admin/image-picker';
import type {MediaOption} from '../admin/fields';

type Entry={id:string;key:string;kind:string;version:number;archived:boolean;draftRevisionId:string;publishedRevisionId:string|null;draftRevision:{data:ResourceData};revisions?:{id:string;createdAt:string}[]};

function slugifyKey(kind:string,title:string){
 const base=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
 return base?`${kind.toLowerCase()}:${base}`:'';
}

import {permits,type AccountAccess} from "../../lib/accounts/permissions";

export default function EntryAdmin({kind,access}:{kind:string;access:AccountAccess}){
 const [rows,setRows]=useState<Entry[]>([]);
 const [edit,setEdit]=useState<Entry|null>(null);
 const [data,setData]=useState<ResourceData>({...emptyResource});
 const [key,setKey]=useState('');
 const [keyEdited,setKeyEdited]=useState(false);
 const [q,setQ]=useState('');
 const [media,setMedia]=useState<MediaOption[]>([]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [preview,setPreview]=useState(false);
 const [categories,setCategories]=useState<{id:string;name:string;kind:string;archived:boolean}[]>([]);
 const [docFile,setDocFile]=useState<File|null>(null);
 const [docAlt,setDocAlt]=useState('');
 const [docRights,setDocRights]=useState('');
 const canPublish=permits(access,kind==='SETTING'?'settings':'resources','publish');
 const isAdmin=permits(access,'settings');

 async function load(){
  const [r,m,c]=await Promise.all([
   resourceApi<Entry[]>('entries?kind='+kind),
   fetch('/api/admin/media').then(res=>res.json()),
   resourceApi<typeof categories>('categories')
  ]);
  setRows(r);setMedia(m);setCategories(c);
 }

 useEffect(()=>{setEdit(null);load().catch(e=>setError(e.message))},[kind]);

 async function run(fn:()=>Promise<void>){setBusy(true);setError('');setNotice('');try{await fn()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 function change<K extends keyof ResourceData>(field:K,value:ResourceData[K]){setData(previous=>({...previous,[field]:value}))}

 async function open(id:string){
  const r=await resourceApi<Entry>('entries/'+id);
  setEdit(r);
  setData({...emptyResource,...r.draftRevision.data,relatedLinks:r.draftRevision.data.relatedLinks||[]});
  setKey(r.key);
  setKeyEdited(true);
  setPreview(false);
  setDocFile(null);setDocAlt('');setDocRights('');
 }

 async function action(name:string){
  if(!edit?.id)return;
  if(!confirm(name==='delete'?'Permanently delete this resource and its revisions?':name+' this saved resource?'))return;
  await resourceApi('entries/'+edit.id+(name==='delete'?'':'/'+name),name==='delete'?'DELETE':'POST',{version:edit.version,confirm:'DELETE'});
  await load();
  if(name==='delete')setEdit(null);
  else await open(edit.id);
  setNotice('Resource '+name+' completed.');
 }

 async function uploadDocument(){
  if(!docFile||docFile.type!=='application/pdf'||docFile.size>5*1024*1024)throw new Error('Choose a PDF document up to 5 MB.');
  if(!docAlt.trim()||docRights.trim().length<8)throw new Error('Enter a document title and usage permission record (at least 8 characters).');
  const form=new FormData();
  form.set('file',docFile);form.set('alt',docAlt.trim());form.set('rights',docRights.trim());form.set('sourceUrl','');
  const response=await fetch('/api/admin/media',{method:'POST',body:form});
  const item=await response.json();
  if(!response.ok)throw new Error(item.error||'Document upload failed.');
  setMedia(previous=>[item,...previous]);
  change('documentId',item.id);
  setDocFile(null);setDocAlt('');setDocRights('');
  setNotice('Authorized PDF uploaded and selected. Save and publish to update the public website.');
 }

 const relatedLinks=data.relatedLinks||[];
 function updateLink(index:number,field:'label'|'href',value:string){
  change('relatedLinks',relatedLinks.map((l,i)=>i===index?{...l,[field]:value}:l));
 }
 function moveLink(index:number,offset:number){
  const copy=[...relatedLinks];
  [copy[index],copy[index+offset]]=[copy[index+offset],copy[index]];
  change('relatedLinks',copy);
 }

 const sortedRows=[...rows]
  .filter(r=>JSON.stringify(r.draftRevision.data).toLowerCase().includes(q.toLowerCase())||r.key.toLowerCase().includes(q.toLowerCase()))
  .sort((a,b)=>(a.draftRevision?.data.order??0)-(b.draftRevision?.data.order??0)||a.key.localeCompare(b.key));

 const showUrl=['DATABASE','JOURNAL','EBOOK','GOVERNMENT'].includes(kind)||(kind==='SETTING'&&['setting:catalogue','setting:repository'].includes(key));
 const showImagePrimary=kind==='COLLECTION';
 const showPdfPrimary=kind==='GOVERNMENT';
 const showBookFields=kind==='EBOOK';

 const pdfPicker=<>
  <Field label="Authorized PDF document">
   <select aria-label="Authorized document" value={data.documentId} onChange={e=>change('documentId',e.target.value)}>
    <option value="">None</option>
    {media.filter(m=>m.mimeType==='application/pdf').map(m=><option key={m.id} value={m.id}>{m.alt}</option>)}
   </select>
  </Field>
  <details className="inline-image-upload" style={{marginBottom:'16px'}}>
   <summary><Upload size={15}/> Upload a new PDF</summary>
   <div className="form-grid">
    <Field label="PDF file (up to 5 MB)"><input aria-label="Resource PDF file" type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>setDocFile(e.target.files?.[0]||null)}/></Field>
    <Field label="Document title"><input aria-label="Resource document title" value={docAlt} maxLength={240} disabled={busy} onChange={e=>setDocAlt(e.target.value)}/></Field>
    <Field label="Permission / rights"><input aria-label="Resource document permission" value={docRights} maxLength={1000} disabled={busy} onChange={e=>setDocRights(e.target.value)} placeholder="Record institutional permission"/></Field>
   </div>
   <button type="button" className="button secondary small" disabled={busy} onClick={()=>run(uploadDocument)}><Upload size={15}/> Upload and attach PDF</button>
  </details>
 </>;

 return <>
  {error&&<p className="admin-alert error" role="alert">{error}</p>}
  {notice&&<p className="admin-alert success" role="status">{notice}</p>}
  <div className="resource-admin-tools">
   <button className="button primary small" onClick={()=>{
    setEdit({id:'',kind,key:'',version:0,archived:false,draftRevisionId:'',publishedRevisionId:null,draftRevision:{data:{...emptyResource}}});
    setData({...emptyResource,visibility:kind==='SETTING'?'PUBLIC':'ADMIN_ONLY',relatedLinks:[]});
    setKey('');setKeyEdited(false);setPreview(false);
   }}><Plus size={15}/> Add {kind==='SETTING'?'page setting':'resource'}</button>
   {kind!=='SETTING'&&isAdmin&&(
    <Link href="/admin/resources-resource-settings" className="button secondary small"><Settings size={14}/> Page heading & settings</Link>
   )}
   <input aria-label="Filter resource records" placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/>
  </div>
  {edit&&(
   <form className="admin-card resource-editor" onSubmit={e=>{
    e.preventDefault();
    run(async()=>{
     const finalKey=key.trim()||slugifyKey(kind,data.title);
     if(!finalKey)throw new Error('Provide a unique resource key.');
     const result=await resourceApi<{id:string}>('entries'+(edit.id?'/'+edit.id:''),edit.id?'PUT':'POST',{kind,key:finalKey,version:edit.version,document:data});
     await open(result.id);
     await load();
     setNotice('Draft saved. Publish to update the public website.');
    });
   }}>
    <div className="resource-admin-tools">
     <h2>{edit.id?'Edit':'New'} {kind==='SETTING'?'page setting':'resource'}</h2>
     <button type="button" className="button secondary small" onClick={()=>setPreview(!preview)}><Eye size={15}/> {preview?'Edit':'Preview'}</button>
     <button type="button" className="button secondary small" onClick={()=>setEdit(null)}>Close</button>
    </div>
    {preview?(
     <div className="resource-draft-preview">
      {data.imageId&&<img src={'/media/'+data.imageId} alt={data.title}/>}
      <h2>{data.title}</h2>
      <p>{data.description}</p>
      {(data.author||data.isbn)&&<p>{data.author} {data.isbn}</p>}
      {data.access&&<div className="resource-access">{data.access}</div>}
      <div className="directory-links">
       {data.url&&<a className="text-link" href={data.url}>Visit resource ↗</a>}
       {data.documentId&&<a href={'/media/'+data.documentId}>Download document</a>}
       {relatedLinks.map((l,i)=><a key={i} href={l.href}>{l.label}</a>)}
      </div>
     </div>
    ):(
     <>
      <div className="form-grid">
       <Field label={kind==='SETTING'?'Page heading':'Title'}>
        <input aria-label="Resource title" value={data.title} required maxLength={240} onChange={e=>{
         const next=e.target.value;change('title',next);
         if(!edit.id&&!keyEdited&&kind!=='SETTING')setKey(slugifyKey(kind,next));
        }}/>
       </Field>
       {kind!=='SETTING'&&(
        <Field label="Category">
         <input aria-label="Resource category" list="resource-categories" value={data.category} onChange={e=>change('category',e.target.value)}/>
         <datalist id="resource-categories">{categories.filter(c=>c.kind===kind&&!c.archived).map(c=><option key={c.id} value={c.name}/>)}</datalist>
        </Field>
       )}
       {showBookFields&&(['author','publisher','isbn'] as const).map(field=>(
        <Field label={field==='isbn'?'ISBN':field[0].toUpperCase()+field.slice(1)} key={field}>
         <input value={data[field]} onChange={e=>change(field,e.target.value)}/>
        </Field>
       ))}
       {showUrl&&(
        <Field label="Website link (URL)">
         <input aria-label="Resource destination URL" type="url" value={data.url} onChange={e=>change('url',e.target.value)} placeholder="https://"/>
        </Field>
       )}
       <Field label="Visibility">
        <select aria-label="Resource visibility" value={data.visibility} onChange={e=>change('visibility',e.target.value as ResourceData['visibility'])}>
         <option value="PUBLIC">Public</option>
         <option value="STAFF_ONLY">Signed-in library staff</option>
         <option value="ADMIN_ONLY">Administrators only</option>
        </select>
       </Field>
       {kind==='SETTING'&&key==='setting:past-papers'&&(
        <Field label="Starting examination year">
         <input aria-label="Starting examination year" type="number" min={1900} max={new Date().getFullYear()} value={data.startingYear||1996} onChange={e=>change('startingYear',Number(e.target.value))}/>
        </Field>
       )}
       {kind==='SETTING'&&(
        <label className="checkbox-label"><input type="checkbox" checked={!!data.hidden} onChange={e=>change('hidden',e.target.checked)}/> Hide from public website & navigation</label>
       )}
      </div>
      <Field label="Description">
       <textarea aria-label="Resource description" rows={3} value={data.description} onChange={e=>change('description',e.target.value)}/>
      </Field>
      {kind!=='SETTING'&&(
       <Field label="Access note (optional)">
        <textarea aria-label="Resource access" rows={2} value={data.access} onChange={e=>change('access',e.target.value)} placeholder="e.g. On-campus access or in-library reference"/>
       </Field>
      )}
      {showImagePrimary&&<ImagePicker value={data} media={media} onChange={choice=>setData({...data,...choice})} onMediaUploaded={item=>setMedia(previous=>[item,...previous])}/>}
      {showPdfPrimary&&pdfPicker}

      <details className="editor-advanced">
       <summary>More options (order, links, files & notes)</summary>
       <div className="editor-advanced-body">
        <div className="form-grid">
         <Field label={kind==='SETTING'?'Page key (e.g. setting:past-papers)':'Internal key'}>
          <input aria-label="Resource key" value={key} disabled={!!edit.id} maxLength={240} onChange={e=>{setKey(e.target.value);setKeyEdited(true)}} placeholder="Auto-generated from title"/>
         </Field>
         <Field label="Display order">
          <input aria-label="Resource display order" type="number" min={0} max={9999} value={data.order} onChange={e=>change('order',Number(e.target.value))}/>
         </Field>
         {!showBookFields&&kind!=='COLLECTION'&&kind!=='SETTING'&&(['author','publisher','isbn'] as const).map(field=>(
          <Field label={field==='isbn'?'ISBN':field[0].toUpperCase()+field.slice(1)} key={field}>
           <input value={data[field]} onChange={e=>change(field,e.target.value)}/>
          </Field>
         ))}
        </div>
        {!showImagePrimary&&<ImagePicker value={data} media={media} onChange={choice=>setData({...data,...choice})} onMediaUploaded={item=>setMedia(previous=>[item,...previous])}/>}
        {!showPdfPrimary&&pdfPicker}
        <Field label="Official source URLs (one per line)">
         <textarea aria-label="Resource source URLs" rows={2} value={data.sourceUrls.join('\n')} onChange={e=>change('sourceUrls',e.target.value.split('\n').map(s=>s.trim()).filter(Boolean))}/>
        </Field>
        <fieldset className="array-field">
         <legend>Related links</legend>
         {relatedLinks.map((link,i)=>(
          <div className="array-row" key={i}>
           <div className="row-toolbar">
            <strong>Link {i+1}</strong>
            <span>
             <button type="button" aria-label={`Move link ${i+1} up`} disabled={i===0} onClick={()=>moveLink(i,-1)}><ArrowUp size={15}/></button>
             <button type="button" aria-label={`Move link ${i+1} down`} disabled={i===relatedLinks.length-1} onClick={()=>moveLink(i,1)}><ArrowDown size={15}/></button>
             <button type="button" aria-label={`Remove link ${i+1}`} onClick={()=>change('relatedLinks',relatedLinks.filter((_,n)=>n!==i))}><Trash2 size={15}/></button>
            </span>
           </div>
           <div className="form-grid">
            <Field label="Label"><input aria-label={`Related link ${i+1} label`} value={link.label} required maxLength={240} onChange={e=>updateLink(i,'label',e.target.value)}/></Field>
            <Field label="URL or path"><input aria-label={`Related link ${i+1} URL`} value={link.href} required maxLength={240} onChange={e=>updateLink(i,'href',e.target.value)}/></Field>
           </div>
          </div>
         ))}
         <button type="button" className="button secondary small" onClick={()=>change('relatedLinks',[...relatedLinks,{label:'',href:''}])}><Plus size={15}/> Add link</button>
        </fieldset>
        <Field label="Review notes">
         <textarea aria-label="Resource reviewNotes" rows={2} value={data.reviewNotes} onChange={e=>change('reviewNotes',e.target.value)}/>
        </Field>
       </div>
      </details>
     </>
    )}
    <div className="resource-admin-tools" style={{marginTop:'18px'}}>
     <button className="button primary small" disabled={busy}><Save size={15}/> Save draft</button>
     {!!edit.id&&canPublish&&(
      <>
       <button type="button" className="button primary small" disabled={busy} onClick={()=>run(()=>action('publish'))}>Publish</button>
       <button type="button" className="button secondary small" disabled={busy} onClick={()=>run(()=>action('unpublish'))}>Unpublish</button>
       <button type="button" className="button secondary small" disabled={busy} onClick={()=>run(()=>action('archive'))}>Archive</button>
       <button type="button" className="button danger small" disabled={busy} onClick={()=>run(()=>action('delete'))}><Trash2 size={14}/> Delete</button>
      </>
     )}
    </div>
    {edit.revisions&&edit.revisions.length>0&&(
     <details className="editor-advanced">
      <summary>Revision history ({edit.revisions.length})</summary>
      <div className="editor-advanced-body">
       {edit.revisions.map(r=>(
        <div className="revision-line" key={r.id}>
         <span>{new Date(r.createdAt).toLocaleString()}</span>
         {canPublish&&<button type="button" className="text-link" onClick={()=>run(async()=>{await resourceApi('entries/'+edit.id+'/restore','POST',{version:edit.version,revisionId:r.id});await open(edit.id);setNotice('Revision restored as draft.')})}>Restore draft</button>}
        </div>
       ))}
      </div>
     </details>
    )}
   </form>
  )}
  <div className="admin-card">
   <div className="page-list">
    {sortedRows.map(r=>(
     <button className="resource-list-row" key={r.id} onClick={()=>run(()=>open(r.id))}>
      <span>
       <strong>{r.draftRevision?.data.title||r.key}</strong>
       <small>{r.draftRevision?.data.category||'Uncategorized'}{r.draftRevision?.data.visibility&&r.draftRevision.data.visibility!=='PUBLIC'?` · ${r.draftRevision.data.visibility.toLowerCase().replace('_',' ')}`:''}</small>
      </span>
      <Status published={!!r.publishedRevisionId} archived={r.archived}/>
     </button>
    ))}
   </div>
   {!sortedRows.length&&<p className="muted">No items yet. Click “Add” above to create one.</p>}
  </div>
 </>;
}
