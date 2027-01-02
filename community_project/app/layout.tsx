import type {Metadata} from "next";
import {Header, Footer} from "../components/chrome";
import "./globals.css";
import {currentAdmin} from "../lib/auth";
import {isSettingHiddenFor,settings} from "../lib/resources/service";
import {publishedNavigation} from "../lib/cms/repository";

export const dynamic="force-dynamic";

export const metadata:Metadata={
 title:{default:"SUSL Library | Sabaragamuwa University of Sri Lanka",template:"%s | SUSL Library"},
 description:"Discover books, digital resources, library services and research support at Sabaragamuwa University of Sri Lanka."
};

export default async function RootLayout({children}:{children:React.ReactNode}) {
 const user=await currentAdmin().catch(()=>null);
 const rawResourceSettings=await settings().catch(()=>({}));
 const resourceSettings=Object.fromEntries(
  Object.entries(rawResourceSettings).map(([key,value])=>[
   key,
   {title:value.title,order:value.order,hidden:isSettingHiddenFor(value,user?.role)}
  ])
 );
 const aboutNav=await publishedNavigation().catch(()=>[]);
 return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header aboutNav={aboutNav} resourceSettings={resourceSettings}/><main id="main">{children}</main><Footer resourceSettings={resourceSettings}/></body></html>;
}
