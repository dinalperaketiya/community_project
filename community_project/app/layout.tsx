import type {Metadata} from "next";
import {Header, Footer} from "../components/chrome";
import "./globals.css";
import {currentAdmin} from "../lib/auth";
import {defaultSettings} from "../lib/site/defaults";
import {websiteNavigation} from "../lib/site/navigation";
import {publishedSettings} from "../lib/site/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata():Promise<Metadata> {
 const site = await publishedSettings().catch(()=>defaultSettings);
 return {title:{default:site.metadataTitle,template:"%s | "+site.title},description:site.metadataDescription};
}

export default async function RootLayout({children}:{children:React.ReactNode}) {
 const user = await currentAdmin().catch(()=>null);
 const {site,navigation,isVisible} = await websiteNavigation(user?.role).catch(()=>({site:defaultSettings,navigation:[],isVisible:()=>true}));
 return <html lang="en"><body><a className="skip" href="#main">Skip to content</a>
  <Header site={{universityUrl:site.universityUrl,staffUrl:site.staffUrl,logo:{imageId:site.logo.imageId,caption:site.logo.caption}}} navigation={navigation} showHours={isVisible({label:"",href:"/opening-hours"})} showContact={isVisible({label:"",href:"/contact"})}/>
  <main id="main">{children}</main>
  <Footer site={{title:site.title,university:site.university,contact:site.contact,officialUrl:site.officialUrl,socials:site.socials}} footer={site.footer.map(group=>({...group,items:group.items.filter(isVisible)}))}/>
 </body></html>;
}
