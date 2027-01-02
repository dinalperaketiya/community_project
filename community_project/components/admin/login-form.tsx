"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {ArrowRight,LockKeyhole} from "lucide-react";
export default function LoginForm(){
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);const router=useRouter();
 return <form onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");const form=new FormData(e.currentTarget);try{const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(form))});const data=await r.json();if(!r.ok)throw new Error(data.error);router.replace("/admin");router.refresh()}catch(e){setError(e instanceof Error?e.message:"Unable to sign in.")}finally{setBusy(false)}}}><label>Email address<input type="email" name="email" autoComplete="username" required maxLength={254} placeholder="you@lib.sab.ac.lk"/></label><label>Password<input type="password" name="password" autoComplete="current-password" required maxLength={256}/></label>{error&&<p className="admin-alert error" role="alert">{error}</p>}<button className="button primary" disabled={busy}>{busy?"Signing in…":"Sign in to dashboard"}<ArrowRight size={17}/></button><p className="login-security"><LockKeyhole size={14}/> Secure access for authorized library staff</p></form>
}
