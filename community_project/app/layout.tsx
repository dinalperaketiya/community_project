import type {Metadata} from "next";
import {Header, Footer} from "../components/chrome";
import "./globals.css";
import {publishedNavigation} from "../lib/cms/repository";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:{default:"SUSL Library | Sabaragamuwa University of Sri Lanka",template:"%s | SUSL Library"},description:"Discover books, digital resources, library services and research support at Sabaragamuwa University of Sri Lanka."};
export default async function RootLayout({children}:{children:React.ReactNode}) {
 const aboutNav=await publishedNavigation().catch(()=>[]);
 return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header aboutNav={aboutNav}/><main id="main">{children}</main><Footer/></body></html>;
}
