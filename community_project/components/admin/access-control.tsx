"use client";
import {useEffect,useState} from "react";
import {MailPlus,RefreshCw,ShieldCheck,UserRound,X} from "lucide-react";
import {areaLabels,roleAreas,roleLabels,roles,type AccountRole} from "../../lib/accounts/permissions";
type Invitation={id:string;email:string;name:string;role:AccountRole;expiresAt:string;acceptedAt:string|null;revokedAt:string|null;sentAt:string|null;delivery:"PENDING"|"SENT"|"FAILED";deliveryError:string|null};
type Account={id:string;name:string;email:string;role:AccountRole;active:boolean;username:string|null;permissionExclusions:string[]};
type InvitationList={invitations:Invitation[];email:{configured:boolean;provider:string}};
type Props={run:(task:()=>Promise<void>)=>Promise<void>;notify:(message:string)=>void;currentId:string;busy:boolean};
async function api<T>(url:string,method="GET",body?:unknown):Promise<T>{
 const r=await fetch(url,{method,headers:{"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();
 if(!r.ok){if(r.status===401)window.location.assign("/login");throw new Error(data.error||"This request could not be completed.")}return data;
}
export function invitationStatus(i:Invitation){return i.acceptedAt?"Accepted":i.revokedAt?"Revoked":new Date(i.expiresAt)<=new Date()?"Expired":i.delivery==="FAILED"?"Email failed":i.delivery==="PENDING"?"Sending":"Awaiting signup"}
export default function AccessControl({run,notify,currentId,busy}:Props){
 const [invitations,setInvitations]=useState<Invitation[]>([]);const [accounts,setAccounts]=useState<Account[]>([]);const [configured,setConfigured]=useState<boolean|null>(null);
 async function load(){const [users,data]=await Promise.all([api<Account[]>("/api/admin/users"),api<InvitationList>("/api/admin/invitations")]);setAccounts(users);setInvitations(data.invitations);setConfigured(data.email.configured)}
 useEffect(()=>{run(load)},[]);
 return <><div className="access-intro"><ShieldCheck size={26}/><div><h2>Invite the right people. Give the right access.</h2><p>Super administrators manage website accounts, roles and permissions. Each recipient chooses their own password using a private email invitation.</p></div></div>{configured===false&&<div className="admin-alert error" role="alert">Email sending is not configured. Set RESEND_API_KEY, RESEND_FROM_EMAIL and APP_ORIGIN on the server before inviting anyone.</div>}
 <form className="admin-card invite-form" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const data=Object.fromEntries(new FormData(form));run(async()=>{try{await api("/api/admin/invitations","POST",data);form.reset();notify("Invitation email sent. The recipient can now choose a password and complete signup.")}finally{await load()}})}}><div className="invite-form-heading"><span className="login-icon"><MailPlus size={24}/></span><div><h2>Invite a team member</h2><p>The invitation expires in 48 hours and works once.</p></div></div><div className="form-grid"><label>Email address<input name="email" type="email" aria-label="Invitation email" maxLength={254} required autoComplete="off" placeholder="colleague@lib.sab.ac.lk"/></label><label>Name (optional)<input name="name" aria-label="Invitation name" maxLength={120} autoComplete="off"/></label><label>Assigned role<select name="role" aria-label="Invitation role" defaultValue="CONTENT_EDITOR">{roles.map(role=><option key={role} value={role}>{roleLabels[role]}</option>)}</select></label></div><button className="button primary" disabled={busy||configured!==true}><MailPlus size={16}/>{busy?"Working…":"Send invitation"}</button></form>
 <div className="admin-card"><div className="admin-list-heading"><h2>Invitations</h2><span className="muted">{invitations.filter(i=>invitationStatus(i)==="Awaiting signup").length} awaiting signup</span></div>{!invitations.length?<p className="admin-empty">No invitations yet. Invite a colleague using their email address.</p>:<div className="invitation-list">{invitations.map(i=>{const status=invitationStatus(i);const pending=!i.acceptedAt&&!i.revokedAt;return <div className="invitation-row" key={i.id}><span className="invitation-person"><strong>{i.name||i.email}</strong>{i.name&&<small>{i.email}</small>}<small>{roleLabels[i.role]} · Expires {new Date(i.expiresAt).toLocaleString()}</small>{i.deliveryError&&pending&&<small className="danger-text">{i.deliveryError}</small>}</span><span className={"status-pill "+(i.acceptedAt?"published":"draft")}>{status}</span>{pending&&<span className="invitation-actions"><button type="button" className="button secondary small" disabled={busy} onClick={()=>run(async()=>{if(!confirm("Send a new invitation email? The previous link will stop working."))return;try{await api(`/api/admin/invitations/${i.id}/resend`,"POST",{});notify("New invitation email sent. The previous link is no longer valid.")}finally{await load()}})}><RefreshCw size={14}/> Resend</button><button type="button" className="button secondary small danger-text" disabled={busy} onClick={()=>run(async()=>{if(!confirm("Revoke this invitation? Its signup link will stop working."))return;await api(`/api/admin/invitations/${i.id}/revoke`,"POST",{confirm:"REVOKE"});await load();notify("Invitation revoked.")})}><X size={14}/> Revoke</button></span>}</div>})}</div>}</div>
 <div className="admin-card"><h2><UserRound size={19}/> Team access</h2><p>Saving account changes signs the affected user out. Account permissions are limited to the assigned role.</p>
  {accounts.map(account=><TeamAccount key={account.id+JSON.stringify(account)} account={account} self={account.id===currentId} busy={busy}
   onSave={data=>run(async()=>{await api("/api/admin/users/"+account.id,"PUT",data);await load();notify("Access updated and existing sessions revoked.")})}
   onReset={configured===true&&account.active?()=>run(async()=>{
    if(!confirm("Send a secure password reset link to this account?"))return;
    await api("/api/admin/users/"+account.id+"/password-reset","POST",{});
    notify("Password reset email sent.");
   }):undefined}/>)}
 </div></>
}

function TeamAccount({account,self,busy,onSave,onReset}:{
 account:Account;self:boolean;busy:boolean;onSave:(data:unknown)=>void;onReset?:()=>void;
}){
 const [role,setRole]=useState(account.role);
 const allowed=roleAreas(role);
 return <details className="team-account">
  <summary><strong>{account.name}{self?" (you)":""}</strong> <span>{account.email} · {roleLabels[account.role]} · {account.active?"Active":"Disabled"}</span></summary>
  <form onSubmit={event=>{
   event.preventDefault();
   const form=new FormData(event.currentTarget);
   onSave({
    name:form.get("name"),email:form.get("email"),username:form.get("username"),
    active:form.has("active"),role,permissionExclusions:allowed.filter(area=>!form.getAll("area").includes(area)),
   });
  }}>
   <fieldset disabled={self||busy}>
    <div className="form-grid">
     <label>Name<input name="name" defaultValue={account.name} required maxLength={120}/></label>
     <label>Email address<input name="email" type="email" defaultValue={account.email} required maxLength={254}/></label>
     <label>Username or university ID<input name="username" defaultValue={account.username||""} maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*"/></label>
     <label>Role<select name="role" aria-label={`Role for ${account.email}`} value={role} onChange={event=>setRole(event.target.value as AccountRole)}>
      {roles.map(value=><option key={value} value={value}>{roleLabels[value]}</option>)}
     </select></label>
    </div>
    <label className="checkbox-label"><input type="checkbox" name="active" aria-label={`Active account ${account.email}`} defaultChecked={account.active}/> Active account</label>
    <fieldset className="team-permissions"><legend>Allowed areas</legend>
     {allowed.map(area=><label className="checkbox-label" key={role+area}><input type="checkbox" name="area" value={area} defaultChecked={!account.permissionExclusions.includes(area)}/>{areaLabels[area]}</label>)}
    </fieldset>
    <button className="button primary small">Save access</button>
   </fieldset>
   {onReset&&<button className="button secondary small" type="button" disabled={busy} onClick={onReset}>Send password reset</button>}
  </form>
 </details>;
}
