"use client";
import {useEffect,useId,useRef,useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {ArrowRight, Eye, EyeOff} from "lucide-react";

function PasswordField({label,name,show,toggle,autoComplete}:{label:string;name:string;show:boolean;toggle:()=>void;autoComplete:string}) {
 const id=useId();
 return <div className="login-password">
  <label htmlFor={id}>{label}</label>
  <div className="login-password-input"><input id={id} name={name} type={show?"text":"password"} autoComplete={autoComplete} required maxLength={256}/>
   <button type="button" aria-label={show?`Hide ${label.toLowerCase()}`:`Show ${label.toLowerCase()}`} aria-controls={id} onClick={toggle}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>
  </div>
 </div>;
}

type View="signin"|"forgot"|"reset";
export default function LoginForm({view="signin",resetEmailAvailable}:{view?:View;resetEmailAvailable:boolean}){
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 const [busy,setBusy]=useState(false);
 const [shown,setShown]=useState(false);
 const [confirmShown,setConfirmShown]=useState(false);
 const [token,setToken]=useState<string>();
 const router=useRouter();
 const capturedToken=useRef(false);

 useEffect(()=>{
  if(view!=="reset"||capturedToken.current)return;
  capturedToken.current=true;
  const value=new URLSearchParams(window.location.hash.slice(1)).get("token")||"";
  setToken(value);
  window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);
 },[view]);

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  setBusy(true);setError("");
  const values=Object.fromEntries(new FormData(event.currentTarget));
  const endpoint=view==="signin"?"login":view==="forgot"?"password-reset":"password-reset/complete";
  try{
   const response=await fetch("/api/auth/"+endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(view==="reset"?{...values,token}:values)});
   const data=await response.json();
   if(!response.ok)throw new Error(data.issues?.[0]?.message||data.error||"Unable to complete this request.");
   if(view==="signin"){router.replace("/admin");router.refresh()}
   else setSuccess(view==="forgot"?"If an active website account matches those details, a reset link will be sent to its email address.":"Password updated. Sign in with your new password.");
  }catch(failure){setError(failure instanceof Error?failure.message:"Unable to complete this request.")}
  finally{setBusy(false)}
 }

 if(view==="forgot"&&!resetEmailAvailable)return <div className="login-help"><p>Website password reset email is unavailable. Ask the library’s website administrator for help.</p><Link href="/login">Return to sign-in</Link></div>;
 if(view==="reset"&&token==="")return <div className="login-help"><p role="alert">This reset link is incomplete. Request a new link to continue.</p><Link href="/login?view=forgot">Request a new link</Link></div>;
 if(success)return <div className="login-help"><p role="status">{success}</p><Link href="/login">Return to sign-in</Link></div>;
 const action=view==="signin"?"Sign in to dashboard":view==="forgot"?"Send reset link":"Update password";
 return <form onSubmit={submit}>
  {view!=="reset"&&<label>Username, university ID or email<input name="identifier" autoComplete="username" required maxLength={254} /></label>}
  {view!=="forgot"&&<PasswordField label={view==="reset"?"New password":"Password"} name="password" show={shown} toggle={()=>setShown(!shown)} autoComplete={view==="reset"?"new-password":"current-password"}/>}
  {view==="reset"&&<PasswordField label="Confirm new password" name="confirmPassword" show={confirmShown} toggle={()=>setConfirmShown(!confirmShown)} autoComplete="new-password"/>}
  {error&&<p className="admin-alert error" role="alert">{error}</p>}
  <button className="button primary" disabled={busy||view==="reset"&&!token}>{busy?"Working…":action}<ArrowRight size={17}/></button>
  <p className="login-help">{view==="signin"?<Link href="/login?view=forgot">Forgot your website password?</Link>:<Link href="/login">Return to sign-in</Link>}</p>
 </form>;
}
