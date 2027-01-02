import sharp from "sharp";
import {mkdir,writeFile,unlink} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {db} from "./db";
import {HttpError} from "./auth";
export const mediaRoot=()=>path.resolve(process.env.MEDIA_ROOT||".local/media");
export async function storeMedia(buffer:Buffer,meta:{originalName:string;alt:string;sourceUrl:string;rights:string},mime:string){
 if(!buffer.length||buffer.length>5*1024*1024)throw new HttpError(422,"Files must be between 1 byte and 5 MB.");
 let output:Buffer;let type:string;let extension:string;
 if(mime==="application/pdf"){
  if(buffer.subarray(0,5).toString()!=="%PDF-"||!buffer.subarray(-2048).includes(Buffer.from("%%EOF")))throw new HttpError(422,"Invalid PDF file.");
  output=buffer;type="application/pdf";extension="pdf";
 }else{
  if(!["image/jpeg","image/png","image/webp"].includes(mime))throw new HttpError(422,"Choose a JPEG, PNG, WebP image or PDF document.");
  try{const image=sharp(buffer,{limitInputPixels:20_000_000,failOn:"warning"});const info=await image.metadata();if(!["jpeg","png","webp"].includes(info.format||"")||info.pages&&info.pages>1)throw new Error();
   output=await image.rotate().resize({width:2000,height:2000,fit:"inside",withoutEnlargement:true}).webp({quality:86}).toBuffer();
  }catch{throw new HttpError(422,"The image is unreadable or exceeds 20 megapixels.")}
  type="image/webp";extension="webp";
 }
 await mkdir(mediaRoot(),{recursive:true,mode:0o700});const filename=randomUUID()+"."+extension;
 await writeFile(path.join(mediaRoot(),filename),output,{mode:0o600,flag:"wx"});
 try{return await db.media.create({data:{...meta,originalName:path.basename(meta.originalName).slice(0,240),filename,mimeType:type,size:output.length}})}catch(e){await unlink(path.join(mediaRoot(),filename));throw e}
}
