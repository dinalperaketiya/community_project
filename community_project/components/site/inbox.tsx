"use client";

import {useEffect,useState} from "react";
import {ArrowLeft} from "lucide-react";
import {enquiryStatuses} from "../../lib/site/schema";
import {siteApi} from "./admin-api";

const statuses = {NEW:"New",IN_PROGRESS:"In progress",RESOLVED:"Resolved"};
const statusClass = {NEW:"status-new",IN_PROGRESS:"status-progress",RESOLVED:"status-resolved"};
type Status = keyof typeof statuses;
type Row = {id:string;kind:string;subject:string;category:string;status:Status;createdAt:string};
type Acknowledgement = {
 acknowledgementStatus:"PENDING"|"SENT"|"FAILED"|null;
 acknowledgementSentAt:string|null;
 acknowledgementError:string|null;
 canRetryAcknowledgement:boolean;
};
type Detail = Row&Acknowledgement&{name:string;email:string;faculty:string;message:string;version:number;notes:{id:string;body:string;author:string;createdAt:string}[]};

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
 async function updateAcknowledgement(id:string,retry:boolean) {
  const result = await siteApi<Acknowledgement>("inbox/"+id+"/acknowledgement",retry?"POST":"GET");
  setEnquiry(current=>current?.id===id?{...current,...result}:current);
 }
 return <>
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
  {success&&<p role="status" className="admin-alert success">{success}</p>}
  {enquiry?<section className="admin-card site-admin-fields">
   <button className="button secondary small inbox-back" type="button" onClick={()=>setEnquiry(null)}><ArrowLeft size={15}/> Back to inbox</button>
   <div className="inbox-detail-head">
    <div>
     <h2>{enquiry.subject}</h2>
     <p>{enquiry.category} · {new Date(enquiry.createdAt).toLocaleString()}</p>
    </div>
    <span className={"status-pill "+statusClass[enquiry.status]}>{statuses[enquiry.status]}</span>
   </div>
   <dl className="site-enquiry-detail"><dt>Name</dt><dd>{enquiry.name}</dd><dt>Email</dt><dd><a href={"mailto:"+enquiry.email}>{enquiry.email}</a></dd>
    {enquiry.faculty&&<><dt>Faculty</dt><dd>{enquiry.faculty}</dd></>}<dt>Message</dt><dd>{enquiry.message}</dd>
   </dl>
   {enquiry.acknowledgementStatus&&<section className="detail-card" aria-label="Acknowledgement email">
    <h3>Acknowledgement email</h3>
    <p>Reference <strong>{enquiry.id.toUpperCase()}</strong></p>
    {enquiry.acknowledgementStatus==="SENT"&&<p>Accepted by the mail provider{enquiry.acknowledgementSentAt&&" on "+new Date(enquiry.acknowledgementSentAt).toLocaleString()}.</p>}
    {enquiry.acknowledgementStatus==="FAILED"&&<p>{enquiry.acknowledgementError||"The acknowledgement email could not be sent."}</p>}
    {enquiry.acknowledgementStatus==="PENDING"&&<p>Delivery pending.</p>}
    {enquiry.acknowledgementStatus!=="SENT"&&<button className="button secondary small" type="button" disabled={busy} onClick={()=>void run(()=>updateAcknowledgement(enquiry.id,enquiry.canRetryAcknowledgement))}>
     {enquiry.canRetryAcknowledgement?"Retry acknowledgement email":"Refresh email status"}
    </button>}
   </section>}
   <h3>Internal notes</h3>{enquiry.notes.map(entry=><div className="detail-card" key={entry.id}><strong>{entry.author}</strong><small> · {new Date(entry.createdAt).toLocaleString()}</small><p className="site-rich-text">{entry.body}</p></div>)}
   {!enquiry.notes.length&&<p className="muted">No internal notes yet.</p>}
   <form onSubmit={event=>{event.preventDefault();void run(async()=>{
    await siteApi("inbox/"+enquiry.id,"PUT",{version:enquiry.version,status,note});
    await open(enquiry.id);setRows(await siteApi(list));setSuccess("Enquiry updated.");
   })}}>
    <label>Status<select value={status} onChange={e=>setStatus(e.target.value as Status)}>{enquiryStatuses.map(value=><option key={value} value={value}>{statuses[value]}</option>)}</select></label>
    <label>Add internal note<textarea rows={3} value={note} maxLength={4000} onChange={e=>setNote(e.target.value)}/></label>
    <button className="button primary small" disabled={busy}>Save enquiry</button>
   </form>
  </section>:<section className="admin-card">
   <div className="admin-list-heading">
    <h2>Enquiries</h2>
    <label className="inbox-filter">Filter by status<select value={filter} onChange={e=>{setFilter(e.target.value as Status|"");setPage(0)}}><option value="">All statuses</option>{enquiryStatuses.map(value=><option key={value} value={value}>{statuses[value]}</option>)}</select></label>
   </div>
   {rows.rows.length?<div className="table-wrap"><table><thead><tr><th>Received</th><th>Subject</th><th>Category</th><th>Status</th></tr></thead><tbody>
    {rows.rows.map(row=><tr key={row.id}><td>{new Date(row.createdAt).toLocaleDateString()}</td><td><button className="text-link" type="button" disabled={busy} onClick={()=>void run(()=>open(row.id))}>{row.subject}</button></td><td>{row.category}</td><td><span className={"status-pill "+statusClass[row.status]}>{statuses[row.status]}</span></td></tr>)}
   </tbody></table></div>:<p className="admin-empty">No enquiries match this filter.</p>}
   <div className="tab-bar inbox-pagination"><button className="button secondary small" disabled={!page} onClick={()=>setPage(page-1)}>Previous page</button><button className="button secondary small" disabled={!rows.more} onClick={()=>setPage(page+1)}>Next page</button></div>
  </section>}
 </>;
}
