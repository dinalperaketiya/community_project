import {db} from '../../../../lib/db';
import {currentAdmin} from '../../../../lib/auth';
import {visible,subjectPublic} from '../../../../lib/resources/service';
import {mediaRoot} from '../../../../lib/media';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {elevated,permits} from '../../../../lib/accounts/permissions';
export const dynamic='force-dynamic';export const runtime='nodejs';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const user=await currentAdmin();const asset=await db.paperAsset.findUnique({where:{id}});if(!asset)return new Response('Not found',{status:404});
 const publicUse=await db.paperRevision.findFirst({where:{assetId:id,publishedOf:{is:{archived:false}},visibility:{in:visible(user?.role) as ('PUBLIC'|'STAFF_ONLY'|'ADMIN_ONLY')[]},subject:subjectPublic}});
 if(!publicUse){
  if(!user||!permits(user,'papers'))return new Response('Not found',{status:404});
  const draftUse=await db.paperRevision.findFirst({where:{assetId:id,draftOf:{is:{archived:false}},visibility:{in:visible(user.role) as ('PUBLIC'|'STAFF_ONLY')[]}}});
  const references=await db.paperRevision.count({where:{assetId:id}});
  if(!elevated(user.role)&&!draftUse&&references>0)return new Response('Not found',{status:404});
 }
 try{
  const data=await readFile(path.join(mediaRoot(),'papers',asset.filename));const attachment=new URL(request.url).searchParams.get('download')==='1';
  const csp=attachment?"default-src 'none'; sandbox":"default-src 'none'; object-src 'self'; frame-ancestors 'self'";
  const headers:Record<string,string>={'Content-Type':'application/pdf','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Cache-Control':'private, no-store','Accept-Ranges':'bytes','Content-Disposition':`${attachment?'attachment':'inline'}; filename="past-paper.pdf"`,'Content-Security-Policy':csp};
  const range=request.headers.get('range');if(range){const match=range.match(/^bytes=(\d*)-(\d*)$/);if(!match)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${data.length}`}});const start=match[1]?Number(match[1]):Math.max(0,data.length-Number(match[2]));const end=match[1]&&match[2]?Math.min(Number(match[2]),data.length-1):data.length-1;if(start<0||start>end||start>=data.length)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${data.length}`}});return new Response(data.subarray(start,end+1),{status:206,headers:{...headers,'Content-Range':`bytes ${start}-${end}/${data.length}`,'Content-Length':String(end-start+1)}})}
  return new Response(data,{headers:{...headers,'Content-Length':String(data.length)}});
 }catch{return new Response('Not found',{status:404})}
}
