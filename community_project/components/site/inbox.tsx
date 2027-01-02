"use client";

import {useEffect,useState} from "react";
import {enquiryStatuses} from "../../lib/site/schema";
import {siteApi} from "./admin-api";

const statuses = {NEW:"New",IN_PROGRESS:"In progress",RESOLVED:"Resolved"};
type Status = keyof typeof statuses;
type Row = {id:string;kind:string;subject:string;category:string;status:Status;createdAt:string};
type Detail = Row&{name:string;email:string;faculty:string;message:string;version:number;notes:{id:string;body:string;author:string;createdAt:string}[]};

export default function Inbox() {
 const [page,setPage] = useState(0);
 const [filter,setFilter] = useState<Status|"">("");
 const [rows,setRows] = useState<{rows:Row[];more:boolean}>({rows:[],more:false});
 const [enquiry,setEnquiry] = useState<Detail|null>(null);
 const [status,setStatus] = useState<Status>("NEW");
 const [note,setNote] = useState("");
 const [busy,setBusy] = useState(false);
 const [error,setError] = useState("");
 const [success,setSuccess] = useState("");
 const list = "inbox/?page="+page+(filter?"&status="+filter:"");
 useEffect(()=>{
  let active = true;
  siteApi<typeof rows>(list).then(value=>{if(active)setRows(value)}).catch(failure=>{if(active)setError(failure.message)});
  return()=>{active=false};
 },[list]);
 async function run(work:()=>Promise<void>) {
  setBusy(true);setError("");setSuccess("");
  try {await work()} catch (failure) {setError((failure as Error).message)} finally {setBusy(false)}
 }
 async function open(id:string) {
  const record = await siteApi<Detail>("inbox/"+id);
  setEnquiry(record);setStatus(record.status);setNote("");
 }
 return <>
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {success&&<p role="status" className="admin-alert success">{success}</p>}
  {enquiry?<section className="admin-card site-admin-fields">
   <button className="text-link" onClick={()=>setEnquiry(null)}>Back to inbox</button>
   <h2>{enquiry.subject}</h2><p>{enquiry.category} · {new Date(enquiry.createdAt).toLocaleString()}</p>
   <dl className="site-enquiry-detail"><dt>Name</dt><dd>{enquiry.name}</dd><dt>Email</dt><dd><a href={"mailto:"+enquiry.email}>{enquiry.email}</a></dd>
    {enquiry.faculty&&<><dt>Faculty</dt><dd>{enquiry.faculty}</dd></>}<dt>Message</dt><dd>{enquiry.message}</dd>
   </dl>
   <h3>Internal notes</h3>{enquiry.notes.map(entry=><div className="detail-card" key={entry.id}><strong>{entry.author}</strong><small> · {new Date(entry.createdAt).toLocaleString()}</small><p className="site-rich-text">{entry.body}</p></div>)}
   <form onSubmit={event=>{event.preventDefault();void run(async()=>{
    await siteApi("inbox/"+enquiry.id,"PUT",{version:enquiry.version,status,note});
    await open(enquiry.id);setRows(await siteApi(list));setSuccess("Enquiry updated.");
   })}}>
    <label>Status<select value={status} onChange={e=>setStatus(e.target.value as Status)}>{enquiryStatuses.map(value=><option key={value} value={value}>{statuses[value]}</option>)}</select></label>
    <label>Add internal note<textarea rows={3} value={note} maxLength={4000} onChange={e=>setNote(e.target.value)}/></label>
    <button className="button primary small" disabled={busy}>Save enquiry</button>
   </form>
  </section>:<section className="admin-card">
   <label>Filter by status<select value={filter} onChange={e=>{setFilter(e.target.value as Status|"");setPage(0)}}><option value="">All statuses</option>{enquiryStatuses.map(value=><option key={value} value={value}>{statuses[value]}</option>)}</select></label>
   {rows.rows.length?<div className="table-wrap"><table><thead><tr><th>Received</th><th>Subject</th><th>Category</th><th>Status</th></tr></thead><tbody>
    {rows.rows.map(row=><tr key={row.id}><td>{new Date(row.createdAt).toLocaleDateString()}</td><td><button className="text-link" type="button" disabled={busy} onClick={()=>void run(()=>open(row.id))}>{row.subject}</button></td><td>{row.category}</td><td>{statuses[row.status]}</td></tr>)}
   </tbody></table></div>:<p>No enquiries match this filter.</p>}
   <div className="tab-bar"><button className="button secondary small" disabled={!page} onClick={()=>setPage(page-1)}>Previous page</button><button className="button secondary small" disabled={!rows.more} onClick={()=>setPage(page+1)}>Next page</button></div>
  </section>}
 </>;
}
