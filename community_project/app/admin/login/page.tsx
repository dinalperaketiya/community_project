import Link from "next/link";
import {redirect} from "next/navigation";
import {LibraryBig,ArrowLeft,BookOpen,ShieldCheck} from "lucide-react";
import {currentAdmin} from "../../../lib/auth";
import LoginForm from "../../../components/admin/login-form";
export const dynamic="force-dynamic";
export const metadata={title:"Admin Login",robots:{index:false,follow:false}};
export default async function Login(){if(await currentAdmin())redirect("/admin");return <div className="admin-login"><aside className="login-story"><Link href="/" className="login-brand"><LibraryBig/> SUSL Library</Link><div><span className="section-kicker">LIBRARY ADMINISTRATION</span><h1>Care for knowledge.<br/><em>Connect a community.</em></h1><p>A dedicated workspace for the people behind Sabaragamuwa University Library.</p><div className="login-feature"><BookOpen size={23}/><span>Keep library information clear,<br/>current and accessible to everyone.</span></div></div><span>Sabaragamuwa University of Sri Lanka</span></aside><section className="login-main"><Link href="/" className="text-link"><ArrowLeft size={16}/> Back to library</Link><div className="login-form"><span className="login-icon"><ShieldCheck size={30}/></span><h2>Welcome back</h2><p>Sign in to manage your library website.</p><LoginForm/><div className="login-help">Need access? Contact your library administrator.<br/><Link href="/account">Looking for your Koha patron account?</Link></div></div><small>University Library · Content management</small></section></div>}
