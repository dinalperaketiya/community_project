import Link from "next/link";
import {UserRound,ArrowLeft,ArrowRight} from "lucide-react";
import {integration} from "../../lib/integrations";
import {publishedSettings} from "../../lib/site/repository";
import {kohaDiscovery} from "../../lib/koha";

export const metadata={title:"My Account"};
export default async function Account(){
 const {integrations}=await publishedSettings();
 return <section className="wrap account-page"><div className="account-card">
  <div className="large-icon"><UserRound size={38}/></div><h1>My library account</h1>
  <p>Manage your loans, reservations and library account through the university’s Koha catalogue.</p>
  <div className="button-row">
   <Link className="button primary" href="/login?view=member#library-members">Login <ArrowRight size={16}/></Link>
   <a className="button secondary" href={kohaDiscovery().catalogue||integrations.kohaCatalogue||integration.kohaCatalogue}>Open catalogue</a>
  </div>
  <Link href="/" className="text-link"><ArrowLeft size={16}/> Back to library</Link>
 </div></section>;
}
