"use client";
import {useId,useRef,useState} from "react";
import {Upload,ImageIcon,Check} from "lucide-react";
import type {MediaOption} from "./fields";
type Choice={imageId:string;originalImageId?:string;uploadedImageId?:string};
type Props={value:Choice;media:MediaOption[];onChange:(choice:Choice)=>void;onMediaUploaded?:(media:MediaOption)=>void;onUploadStateChange?:(uploading:boolean)=>void;label?:string;description?:string;clearLabel?:string;previewFilter?:string};
function originalImage(value:Choice){
 return value.originalImageId??(value.uploadedImageId===value.imageId?"":value.imageId);
}
export default function ImagePicker(props:Props){
 const {value,media}=props;const current=useRef(props);current.current=props;
 const group=useId();const [local,setLocal]=useState<MediaOption[]>([]);const [file,setFile]=useState<File|null>(null);const [alt,setAlt]=useState("");const [rights,setRights]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const all=[...media,...local.filter(m=>!media.some(p=>p.id===m.id))].filter(m=>m.mimeType.startsWith("image/"));
 const original=originalImage(value);const uploaded=value.uploadedImageId||"";
 function choose(choice:Partial<Choice>){const p=current.current;p.onChange({...p.value,originalImageId:originalImage(p.value),uploadedImageId:p.value.uploadedImageId||"",...choice})}
 async function upload(){
  setError("");setNotice("");if(!file){setError("Choose an image to upload.");return}if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){setError("Choose a JPEG, PNG or WebP image up to 5 MB.");return}
  if(!alt.trim()||rights.trim().length<8){setError("Add alternative text and a usage permission record of at least 8 characters.");return}
  setBusy(true);const reportUpload=current.current.onUploadStateChange;reportUpload?.(true);try{
   const form=new FormData();form.set("file",file);form.set("alt",alt.trim());form.set("rights",rights.trim());form.set("sourceUrl","");
   const response=await fetch("/api/admin/media",{method:"POST",body:form});const result=await response.json();if(!response.ok)throw new Error(result.error||"Image upload failed.");
   const item=result as MediaOption;setLocal(previous=>[...previous,item]);current.current.onMediaUploaded?.(item);choose({uploadedImageId:item.id,imageId:item.id});setNotice("Image uploaded and selected for this placement. Save draft, then publish to update the website.");
  }catch(e){setError((e as Error).message)}finally{setBusy(false);reportUpload?.(false)}
 }
 return <fieldset className="image-picker"><legend>{props.label??"Image"}</legend><p className="muted">{props.description??"Keep the old system image or use a replacement. Both choices are retained when you save."}</p><div className="image-choice-grid">{[{id:original,name:"Use old system image",key:"old"},{id:uploaded,name:"Use new image",key:"new"}].map(option=>{
  const item=all.find(m=>m.id===option.id);const selected=!!option.id&&value.imageId===option.id;
  return <div className={"image-choice "+(selected?"selected":"")} key={option.key}><label className="image-choice-radio"><input type="radio" name={group} aria-label={option.name} checked={selected} disabled={!option.id||busy} onChange={()=>choose({imageId:option.id})}/>{option.name}{selected&&<Check size={15}/>}</label>{item?<img src={"/media/"+item.id} alt={item.alt} style={{filter:selected?props.previewFilter:undefined}}/>:<div className="image-choice-empty"><ImageIcon size={28}/><span>{option.key==="old"?"No old image selected":"Upload or select a new image"}</span></div>}<label>{option.key==="old"?"Old system image":"Replacement from media library"}<select aria-label={option.key==="old"?"Old system image":"Replacement image"} value={option.id} disabled={busy} onChange={e=>choose(option.key==="old"?{originalImageId:e.target.value,imageId:e.target.value}:{uploadedImageId:e.target.value,imageId:e.target.value})}><option value="">None selected</option>{all.filter(m=>option.key==="new"||m.id===original||m.sourceUrl.startsWith("https://www.sab.ac.lk/")).map(m=><option key={m.id} value={m.id}>{m.alt}</option>)}</select></label></div>
 })}</div><button type="button" className="text-link image-remove" disabled={busy} onClick={()=>choose({imageId:""})}>{props.clearLabel??"Show no image"}</button>{!value.imageId&&<span className="muted"> No image is currently selected.</span>}
 <details className="inline-image-upload"><summary><Upload size={16}/> Upload a new image here</summary><div className="form-grid"><label>New image file<input aria-label="New image file" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setNotice("")}}/></label><label>Alternative text<input aria-label="New image alternative text" value={alt} maxLength={240} disabled={busy} onChange={e=>setAlt(e.target.value)}/></label><label>Usage permission / rights<input aria-label="New image usage permission" value={rights} maxLength={1000} disabled={busy} onChange={e=>setRights(e.target.value)}/></label></div><p className="muted">JPEG, PNG or WebP · maximum 5 MB</p><button type="button" className="button secondary small" disabled={busy} onClick={upload}><Upload size={15}/>{busy?"Uploading…":"Upload and use new image"}</button></details>{error&&<p role="alert" className="admin-alert error">{error}</p>}{notice&&<p role="status" className="admin-alert success">{notice}</p>}</fieldset>
}
