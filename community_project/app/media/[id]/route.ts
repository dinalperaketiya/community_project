import {db} from "../../../lib/db";
import {currentAdmin} from "../../../lib/auth";
import {mediaRoot} from "../../../lib/media";
import {readFile} from "node:fs/promises";
import path from "node:path";
export const runtime="nodejs";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const media=await db.media.findUnique({where:{id},include:{usages:{where:{revision:{publishedOf:{isNot:null}}},take:1}}});
 if(!media||!media.usages.length&&!await currentAdmin())return new Response("Not found",{status:404});
 try{const data=await readFile(path.join(mediaRoot(),media.filename));return new Response(data,{headers:{"Content-Type":media.mimeType,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store","Content-Security-Policy":"default-src 'none'; sandbox",...(media.mimeType==="application/pdf"?{"Content-Disposition":`attachment; filename="library-document.pdf"`}:{})}})}catch{return new Response("Not found",{status:404})}
}
