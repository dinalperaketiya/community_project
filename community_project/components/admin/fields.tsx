"use client";
import ImagePicker from "./image-picker";
import {ArrowUp,ArrowDown,Trash2,Plus} from "lucide-react";
export type MediaOption={id:string;alt:string;mimeType:string;sourceUrl:string;rights:string;_count?:{usages:number;resourceUsages?:number;siteUsages?:number}};
export function mediaUsageCount(media:MediaOption){return (media._count?.usages||0)+(media._count?.resourceUsages||0)+(media._count?.siteUsages||0)}
export type FieldValue=string|number|FieldValue[]|{[key:string]:FieldValue};
export const rowTemplates:Record<string,Record<string,FieldValue>>={
 events:{year:"",title:"",body:"",imageId:""},profiles:{name:"",role:"",email:"",body:"",imageId:"",profileUrl:""},branches:{name:"",body:"",address:"",phone:"",email:"",websiteUrl:"",imageId:""},rows:{name:"",weekdays:"",saturday:"",sunday:"",note:""},exceptions:{date:"",title:"",hours:""},buildings:{name:"",body:""},items:{imageId:"",caption:""}
};
const labels:Record<string,string>={imageId:"Image",mediaId:"Document",profileUrl:"Official profile URL",directionsUrl:"Directions URL",websiteUrl:"Library website URL",body:"Description",navOrder:"Navigation order",navLabel:"Navigation label",seoTitle:"SEO title",seoDescription:"SEO description",sourceUrls:"Official source URLs",reviewNotes:"Administrator review notes",weekdays:"Monday–Friday",name:"Name",role:"Position / role",date:"Date (YYYY-MM-DD)"};
export const label=(key:string)=>labels[key]||key.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase());
export function Fields({value,onChange,media,context="",onMediaUploaded}:{value:Record<string,FieldValue>;onChange:(value:Record<string,FieldValue>)=>void;media:MediaOption[];context?:string;onMediaUploaded?:(media:MediaOption)=>void}){
 function change(key:string,v:FieldValue){onChange({...value,[key]:v})}
 return <>{Object.entries(value).filter(([key])=>!["kind","originalImageId","uploadedImageId"].includes(key)).map(([key,v])=>{
  if(Array.isArray(v)){
   if(key==="sourceUrls")return <label key={key}>{label(key)}<textarea aria-label={label(key)} rows={3} value={(v as string[]).join("\n")} onChange={e=>change(key,e.target.value.split("\n"))}/><small>One HTTPS URL per line.</small></label>;
   const template=key==="items"&&context==="documents"?{mediaId:"",label:""}:rowTemplates[key]||{};
   const move=(i:number,offset:number)=>{const copy=[...v];[copy[i],copy[i+offset]]=[copy[i+offset],copy[i]];change(key,copy)};
   return <fieldset className="array-field" key={key}><legend>{label(key)}</legend>{v.map((row,i)=><div className="array-row" key={i}><div className="row-toolbar"><strong>{label(key)} {i+1}</strong><span><button type="button" aria-label={`Move ${key} ${i+1} up`} disabled={i===0} onClick={()=>move(i,-1)}><ArrowUp size={15}/></button><button type="button" aria-label={`Move ${key} ${i+1} down`} disabled={i===v.length-1} onClick={()=>move(i,1)}><ArrowDown size={15}/></button><button type="button" aria-label={`Remove ${key} ${i+1}`} onClick={()=>{if(confirm("Remove this item from the draft?"))change(key,v.filter((_,n)=>n!==i))}}><Trash2 size={15}/></button></span></div><Fields value={row as Record<string,FieldValue>} media={media} context={context} onMediaUploaded={onMediaUploaded} onChange={next=>change(key,v.map((r,n)=>n===i?next:r))}/></div>)}<button type="button" className="button secondary small" onClick={()=>change(key,[...v,structuredClone(template)])}><Plus size={15}/> Add {label(key).toLowerCase()}</button></fieldset>
  }
  if(key==="imageId")return <ImagePicker key={key} value={{imageId:v as string,originalImageId:value.originalImageId as string|undefined,uploadedImageId:value.uploadedImageId as string|undefined}} media={media} onMediaUploaded={onMediaUploaded} onChange={choice=>onChange({...value,...choice})}/>;
  if(key==="mediaId")return <label key={key}>{label(key)}<select aria-label={label(key)} value={v as string} onChange={e=>change(key,e.target.value)}><option value="">None selected</option>{media.map(m=><option key={m.id} value={m.id}>{m.alt}</option>)}</select></label>;
  const multiline=["body","vision","mission","intro","reviewNotes","note","seoDescription"].includes(key);
  return <label key={key}>{label(key)}{multiline?<textarea aria-label={label(key)} rows={key==="body"?5:3} value={v as string} onChange={e=>change(key,e.target.value)}/>:<input aria-label={label(key)} type={typeof v==="number"?"number":key==="email"?"email":key==="date"?"date":key.endsWith("Url")?"url":"text"} placeholder={key.endsWith("Url")?"https://":undefined} value={v as string|number} onChange={e=>change(key,typeof v==="number"?Number(e.target.value):e.target.value)}/>}</label>;
 })}</>
}
