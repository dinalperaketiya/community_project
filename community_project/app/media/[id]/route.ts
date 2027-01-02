import {mediaReferences} from "../../../lib/site/schema";
import {publiclyVisible} from "../../../lib/site/repository";
import {resourceData,resourceMediaIds} from "../../../lib/resources/schema";
import {mediaIds} from "../../../lib/cms/schema";
import {revisionInclude,toDocument} from "../../../lib/cms/repository";
import {db} from "../../../lib/db";
import {permits} from "../../../lib/accounts/permissions";
import {currentAdmin} from "../../../lib/auth";
import {mediaRoot} from "../../../lib/media";
import {readFile} from "node:fs/promises";
import path from "node:path";
export const runtime="nodejs";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const media=await db.media.findUnique({where:{id},include:{siteUsages:{where:{revision:{publishedOf:{isNot:null}}},include:{revision:{include:{entry:{select:{kind:true}}}}}},resourceUsages:{where:{revision:{publishedOf:{is:{archived:false}}}},include:{revision:true}},usages:{where:{revision:{publishedOf:{isNot:null}}},include:{revision:{include:revisionInclude}}}}});
 if(!media||!media.siteUsages.some(({revision})=>publiclyVisible(revision.entry.kind,revision.data)&&mediaReferences(revision.data,true).has(id))&&!media.usages.some(u=>mediaIds(toDocument(u.revision),true).includes(id))&&!media.resourceUsages.some(u=>{const d=resourceData.parse(u.revision.data);return d.visibility==="PUBLIC"&&!d.hidden&&resourceMediaIds(d,true).includes(id)})&&!await currentAdmin().then(user=>user&&permits(user,"media")))return new Response("Not found",{status:404});
 try{const data=await readFile(path.join(mediaRoot(),media.filename));return new Response(data,{headers:{"Content-Type":media.mimeType,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store","Content-Security-Policy":"default-src 'none'; sandbox",...(media.mimeType==="application/pdf"?{"Content-Disposition":`attachment; filename="library-document.pdf"`}:{})}})}catch{return new Response("Not found",{status:404})}
}
