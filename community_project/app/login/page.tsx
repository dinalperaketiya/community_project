import Link from "next/link";
import {redirect} from "next/navigation";
import {ArrowLeft,BookOpen,ExternalLink,ShieldCheck} from "lucide-react";
import {currentAdmin} from "../../lib/auth";
import {kohaAuth} from "../../lib/koha";
import {emailConfiguration} from "../../lib/invitations/email";
import {publishedSettings} from "../../lib/site/repository";
import {defaultSettings} from "../../lib/site/defaults";
import {site as assets} from "../../content/site";
import LoginForm from "../../components/admin/login-form";

export const dynamic="force-dynamic";
export const metadata={title:"Login",robots:{index:false,follow:false}};

export default async function Login({searchParams}:{searchParams:Promise<{view?:string;notice?:string}>}){
 const {view:mode,notice}=await searchParams;
 const view=mode==="forgot"?"forgot":mode==="reset"?"reset":"signin";
 const user=await currentAdmin();
 if(user&&view==="signin"&&mode!=="member"&&!notice)redirect("/admin");
 const [koha,settings]=await Promise.all([kohaAuth(),publishedSettings().catch(()=>defaultSettings)]);
 return <div className="admin-login unified-login">
  <aside className="login-story"><Link href="/" className="login-brand"><BookOpen/> SUSL Library</Link>
   <div><h1>Library login</h1><p>Access your library account or the website dashboard.</p></div>
   <span>{settings.university}</span>
  </aside>
  <section className="login-main">
   <Link href="/" className="text-link"><ArrowLeft size={16}/> Back to library</Link>
   <div className="login-form unified-login-options">
    <Link href="/"><img className="official-logo" src={settings.logo.imageId?"/media/"+encodeURIComponent(settings.logo.imageId):assets.officialLogo} alt={settings.logo.caption} width={330} height={100}/></Link>
    {view==="signin"&&<section className="koha-login-card" id="library-members">
     <h2>Library members</h2><p>Students, academic staff and other members sign in through the library catalogue.</p>
     {notice==="koha-unavailable"&&<p role="status">Koha sign-in is currently unavailable from this website.</p>}
     {koha.destination("login")?<a className="button secondary" href="/api/auth/koha">Continue to Koha <ExternalLink size={16}/></a>:<p>Contact the library for help accessing your library account.</p>}
     {koha.destination("reset")&&<p className="login-help"><a href="/api/auth/koha?intent=reset">Forgot your Koha password? <ExternalLink size={14}/></a></p>}
    </section>}
    <section className="website-login-section">
     <span className="login-icon"><ShieldCheck size={25}/></span>
     <h2>{view==="signin"?"Website staff":view==="forgot"?"Reset your website password":"Choose a new website password"}</h2>
     {view==="signin"&&<p>{user?"Your website account is signed in.":"Sign in with your website account."}</p>}
     {user&&view==="signin"?<Link className="button primary" href="/admin">Open website dashboard</Link>:<LoginForm key={view} view={view} resetEmailAvailable={emailConfiguration().configured}/>}
    </section>
   </div>
  </section>
 </div>;
}
