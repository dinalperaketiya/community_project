import Link from "next/link";
import {LibraryBig,ArrowLeft,ShieldCheck,Mail} from "lucide-react";
import SignupForm from "../../../components/admin/signup-form";
export const dynamic="force-dynamic";
export const metadata={title:"Accept your invitation",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default function Signup(){return <div className="admin-login signup-page"><aside className="login-story"><Link href="/" className="login-brand"><LibraryBig/> SUSL Library</Link><div><span className="section-kicker">YOU’RE INVITED</span><h1>A place for knowledge.<br/><em>A role for you.</em></h1><p>Join the people who keep our library community informed and connected.</p><div className="login-feature"><Mail size={23}/><span>Private invitations.<br/>Access chosen by your administrator.</span></div></div><span>Sabaragamuwa University of Sri Lanka</span></aside><section className="login-main"><Link href="/login" className="text-link"><ArrowLeft size={16}/> Back to sign in</Link><div className="login-form"><span className="login-icon"><ShieldCheck size={30}/></span><SignupForm/></div><small>University Library · Invitation-only access</small></section></div>}
