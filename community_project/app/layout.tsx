import type {Metadata} from "next";
import {Header, Footer} from "../components/chrome";
import "./globals.css";
export const metadata:Metadata={title:{default:"SUSL Library | Sabaragamuwa University of Sri Lanka",template:"%s | SUSL Library"},description:"Discover books, digital resources, library services and research support at Sabaragamuwa University of Sri Lanka."};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header/><main id="main">{children}</main><Footer/></body></html>;
}
