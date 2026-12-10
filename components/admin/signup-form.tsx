"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,CheckCircle2,LockKeyhole,Mail,ShieldCheck} from "lucide-react";
import {roleLabels,type AccountRole} from "../../lib/accounts/permissions";
type Details={email:string;name:string;role:string;expiresAt:string};
const invalid="This invitation is invalid, expired, revoked or already used. Ask your administrator for a new invitation.";
export default function SignupForm(){
 const started=useRef(false);const token=useRef("");const [details,setDetails]=useState<Details|null>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [complete,setComplete]=useState(false);
 useEffect(()=>{
  if(started.current)return;started.current=true;
  token.current=new URLSearchParams(window.location.hash.slice(1)).get("token")||"";
  // Keep the bearer token out of request URLs, referrers and browser history.
  window.history.replaceState(window.history.state,"",window.location.pathname);
  if(!/^[a-f0-9]{64}$/.test(token.current)){setError(invalid);setLoading(false);return}
  fetch("/api/auth/invitation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:token.current})}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||invalid);setDetails(data)}).catch(e=>setError(e.message||invalid)).finally(()=>setLoading(false));
 },[]);
 if(loading)return <div role="status" className="signup-loading"><ShieldCheck size={28}/><p>Checking your invitation…</p></div>;
 if(complete)return <div className="signup-complete"><span className="login-icon"><CheckCircle2 size={30}/></span><h2>Your account is ready</h2><p>Sign in with <strong>{details?.email}</strong> and the password you just created.</p><Link className="button primary" href="/login">Continue to sign in <ArrowRight size={17}/></Link></div>;
 if(!details)return <><h2>Invitation required</h2><p className="admin-alert error" role="alert">{error||invalid}</p><p>Only people invited by a library administrator can create an account.</p><Link href="/login" className="text-link">Back to sign in <ArrowRight size={16}/></Link></>;
 return <><h2>Create your account</h2><p>You’ve been invited to the SUSL Library team.</p><div className="signup-invitation"><span><Mail size={17}/>{details.email}</span><span><ShieldCheck size={17}/>{roleLabels[details.role as AccountRole]||details.role.toLowerCase()} access</span></div><form onSubmit={async e=>{e.preventDefault();setError("");const form=new FormData(e.currentTarget);if(form.get("password")!==form.get("confirmPassword")){setError("Passwords do not match.");return}setBusy(true);try{
  const r=await fetch("/api/auth/signup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:token.current,email:details.email,name:form.get("name"),password:form.get("password"),confirmPassword:form.get("confirmPassword")})});const data=await r.json();if(!r.ok)throw new Error(data.issues?.map((i:{message:string})=>i.message).join(" ")||data.error||"Could not complete signup.");token.current="";setComplete(true);
 }catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>
 <label>Email address<input type="email" aria-label="Invited email address" value={details.email} readOnly autoComplete="username"/></label><label>Your name<input name="name" aria-label="Your name" defaultValue={details.name} required maxLength={120} autoComplete="name"/></label><label>Create password<input type="password" name="password" aria-label="Create password" autoComplete="new-password" required minLength={14} maxLength={256}/><small>Use at least 14 characters.</small></label><label>Confirm password<input type="password" name="confirmPassword" aria-label="Confirm password" autoComplete="new-password" required minLength={14} maxLength={256}/></label>{error&&<p role="alert" className="admin-alert error">{error}</p>}<button className="button primary" disabled={busy}>{busy?"Creating your account…":"Complete signup"}<ArrowRight size={17}/></button><p className="login-security"><LockKeyhole size={14}/> Your password is securely hashed and never emailed.</p></form></>
}
