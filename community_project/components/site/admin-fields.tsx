"use client";

import {useRef,useState,type ReactNode} from "react";
import {ArrowDown,ArrowUp,Plus,Trash2,Upload} from "lucide-react";
import ImagePicker from "../admin/image-picker";
import {label as fieldLabel,type MediaOption} from "../admin/fields";
import {blockTemplates} from "../../lib/site/defaults";
import {articleSections,groups,homeSections,imageBlurFilter,type Block} from "../../lib/site/schema";

export type FormValue = string | number | boolean | FormValue[] | FormObject;
export type FormObject = {[key:string]:FormValue};
type MediaProps = {media:MediaOption[];onUpload:(item:MediaOption)=>void;onUploadStateChange?:(uploading:boolean)=>void};
const imagePlacement:Record<string,{label:string;description:string}> = {
 banners:{label:"Banner background",description:"Appears behind the homepage banner text. Clearing the selection restores the default background."},
 highlights:{label:"Highlight photo",description:"Appears above the highlight title on the homepage."},
 quickLinks:{label:"Quick-access thumbnail",description:"Appears beside the quick-access link on the homepage."},
 serviceLinks:{label:"Service thumbnail",description:"Appears beside the service link on the homepage."},
 logo:{label:"University logo",description:"Appears in the website header."},
};
const imageFields = new Set(["kind","originalImageId","uploadedImageId","imageVisible","imageBlur"]);
const labels:Record<string,string> = {
 href:"Destination URL",mediaId:"PDF document",homeOrder:"Homepage section order",navigation:"Header menus",logo:"University logo",
 sourceUrls:"Official source URLs",reviewNotes:"Administrator review notes",body:"Content",title:"Title",summary:"Summary",
 blocks:"Content blocks",announcements:"Announcements",homeBlocks:"Additional homepage content",staffUrl:"Staff portal URL",
 imageId:"Image",metadataTitle:"Website metadata title",metadataDescription:"Website metadata description",
};
export const blockLabels:Record<Block["kind"],string> = {
 heading:"Heading",richText:"Rich text",image:"Image",gallery:"Image gallery",table:"Table",list:"List",
 card:"Information card",notice:"Notice",link:"External link",document:"Downloadable document",accordion:"Accordion",button:"Call to action",
};
const choices:Record<string,readonly string[]> = {
 group:groups,section:articleSections,source:["manual","About","Find Resources",...groups],
};
const entryTemplates:Record<string,FormValue> = {
 gallery:{imageId:"",caption:""},images:{imageId:"",caption:""},attachments:{label:"",mediaId:"",href:""},
 navigation:{label:"",source:"manual",items:[]},footer:{label:"",items:[]},links:{label:"",href:""},
 socials:{label:"",href:""},items:{label:"",href:""}, banners:{eyebrow:"",title:"",emphasis:"",body:"",imageId:"",linkLabel:"",href:""},
 quickLinks:{title:"",body:"",href:"",icon:"book",imageId:""},serviceLinks:{title:"",body:"",href:"",icon:"book",imageId:""},
 highlights:{title:"",body:"",href:"",icon:"book",imageId:""},
};

export function Rows<T>({name,items,onChange,create,render}:{name:string;items:T[];onChange:(next:T[])=>void;create?:()=>T;render:(value:T,change:(value:T)=>void,index:number)=>ReactNode}) {
 function move(index:number,offset:number) {
  const next = [...items];
  [next[index],next[index+offset]] = [next[index+offset],next[index]];
  onChange(next);
 }
 return <fieldset className="array-field site-array"><legend>{name}</legend>
  {items.map((value,index)=><div className="array-row" key={index}>
   <div className="row-toolbar"><strong>{name} {index+1}</strong><span>
    <button type="button" disabled={index===0} aria-label={`Move ${name} ${index+1} up`} onClick={()=>move(index,-1)}><ArrowUp size={16}/></button>
    <button type="button" disabled={index===items.length-1} aria-label={`Move ${name} ${index+1} down`} onClick={()=>move(index,1)}><ArrowDown size={16}/></button>
    <button type="button" aria-label={`Remove ${name} ${index+1}`} onClick={()=>onChange(items.filter((_,i)=>i!==index))}><Trash2 size={16}/></button>
   </span></div>
   {render(value,next=>onChange(items.map((item,i)=>i===index?next:item)),index)}
  </div>)}
  {create&&<button type="button" className="button secondary small" onClick={()=>onChange([...items,create()])}><Plus size={16}/> Add item</button>}
 </fieldset>;
}

function FormattedText({name,value,onChange}:{name:string;value:string;onChange:(value:string)=>void}) {
 const input = useRef<HTMLTextAreaElement>(null);
 function wrap(prefix:string,suffix:string,sample:string) {
  const start = input.current?.selectionStart ?? value.length;
  const end = input.current?.selectionEnd ?? value.length;
  onChange(value.slice(0,start)+prefix+(value.slice(start,end)||sample)+suffix+value.slice(end));
  input.current?.focus();
 }
 return <div className="site-formatting">
  <div className="tab-bar" aria-label="Text formatting">
   <button type="button" className="button secondary small" onClick={()=>wrap("**","**","bold text")}>Bold</button>
   <button type="button" className="button secondary small" onClick={()=>wrap("_","_","emphasized text")}>Italic</button>
   <button type="button" className="button secondary small" onClick={()=>wrap("[","](https://example.org)","link text")}>Insert link</button>
  </div><label>{name}<textarea ref={input} value={value} rows={6} onChange={e=>onChange(e.target.value)}/></label>
 </div>;
}

function PdfPicker({value,onChange,media,onUpload}:{value:string;onChange:(value:string)=>void}&MediaProps) {
 const [file,setFile] = useState<File|null>(null);
 const [title,setTitle] = useState("");
 const [rights,setRights] = useState("");
 const [source,setSource] = useState("");
 const [busy,setBusy] = useState(false);
 const [error,setError] = useState("");
 async function upload() {
  setError("");
  if (!file || !title.trim() || rights.trim().length<8) {
   setError("Choose a PDF and add a title and a usage permission record.");
   return;
  }
  setBusy(true);
  try {
   const form = new FormData();
   form.set("file",file);form.set("alt",title);form.set("rights",rights);form.set("sourceUrl",source);
   const response = await fetch("/api/admin/media",{method:"POST",body:form});
   const item = await response.json();
   if (!response.ok) throw new Error(item.error);
   onUpload(item);
   onChange(item.id);
  } catch (failure) {
   setError((failure as Error).message);
  } finally {
   setBusy(false);
  }
 }
 return <><label>PDF document<select value={value} onChange={e=>onChange(e.target.value)}><option value="">None selected</option>
  {media.filter(item=>item.mimeType==="application/pdf").map(item=><option key={item.id} value={item.id}>{item.alt}</option>)}
 </select></label><details className="inline-image-upload"><summary><Upload size={16}/> Upload or replace PDF</summary>
  <div className="form-grid"><label>PDF file<input type="file" accept="application/pdf" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
   <label>Document title<input value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Usage permission<input value={rights} onChange={e=>setRights(e.target.value)}/></label>
   <label>Official source URL (optional)<input type="url" value={source} onChange={e=>setSource(e.target.value)}/></label>
  </div><button type="button" className="button secondary small" disabled={busy} onClick={upload}>{busy?"Uploading…":"Upload and attach PDF"}</button>
  {error&&<p className="admin-alert error" role="alert">{error}</p>}
 </details></>;
}

function EditBlocks({name,items,onChange,media,onUpload,onUploadStateChange}:{name:string;items:Block[];onChange:(items:Block[])=>void}&MediaProps) {
 const [kind,setKind] = useState<Block["kind"]>("richText");
 return <>
  <Rows name={name} items={items} onChange={onChange} render={(value,change)=><details className="site-admin-details">
   <summary>{value.title} · {blockLabels[value.kind]}</summary>
   <SiteFields value={value as FormObject} onChange={next=>change(next as Block)} media={media} onUpload={onUpload} onUploadStateChange={onUploadStateChange}/>
  </details>}/>
  <div className="site-editor-add"><label>Block type<select value={kind} onChange={e=>setKind(e.target.value as Block["kind"])}>
   {Object.entries(blockLabels).map(([key,name])=><option key={key} value={key}>{name}</option>)}
  </select></label><button type="button" className="button secondary small" onClick={()=>onChange([...items,structuredClone(blockTemplates[kind])])}><Plus size={16}/> Add block</button></div>
 </>;
}

export function SiteFields({value,onChange,media,onUpload,onUploadStateChange,placement}:{value:FormObject;onChange:(value:FormObject)=>void;placement?:string}&MediaProps) {
 const change = (key:string,item:FormValue) => onChange({...value,[key]:item});
 return <div className="site-admin-fields">{Object.entries(value).filter(([key])=>!imageFields.has(key)).map(([key,item])=>{
  const name = labels[key]||fieldLabel(key);
  if (key==="imageId") {
   const imageVisible = value.imageVisible!==false;
   const blur = Number(value.imageBlur??0);
   return <div key={key} className="site-image-field">
    <ImagePicker {...(placement?imagePlacement[placement]:undefined)}
     clearLabel="Clear selected image" previewFilter={imageVisible?imageBlurFilter(blur):undefined}
     value={{imageId:item as string,originalImageId:value.originalImageId as string|undefined,uploadedImageId:value.uploadedImageId as string|undefined}}
     media={media} onMediaUploaded={onUpload} onUploadStateChange={onUploadStateChange}
     onChange={image=>onChange({...value,imageId:image.imageId,originalImageId:image.originalImageId??"",uploadedImageId:image.uploadedImageId??""})}/>
    {placement!=="logo"&&<div className="site-image-appearance">
     <label className="site-check"><input type="checkbox" checked={imageVisible} onChange={e=>change("imageVisible",e.target.checked)}/> Show image on website</label>
     <label>Image blur <span>{blur}%</span><input aria-label="Image blur" aria-valuetext={blur+"%"} type="range" min={0} max={100} step={1} value={blur} disabled={!imageVisible} onChange={e=>change("imageBlur",Number(e.target.value))}/></label>
    </div>}
   </div>;
  }
  if (key==="mediaId") return <PdfPicker key={key} value={item as string} media={media} onUpload={onUpload} onChange={val=>change(key,val)}/>;
  if (typeof item==="boolean") return <label className="site-check" key={key}><input type="checkbox" checked={item} onChange={e=>change(key,e.target.checked)}/>{name}</label>;
  if (Array.isArray(item)) {
   if (["blocks","announcements","homeBlocks"].includes(key)) return <EditBlocks key={key} name={name} items={item as Block[]} onChange={next=>change(key,next)} media={media} onUpload={onUpload} onUploadStateChange={onUploadStateChange}/>;
   if (key==="homeOrder") return <Rows key={key} name={name} items={item as string[]} onChange={next=>change(key,next)} create={homeSections.find(section=>!item.includes(section))?()=>homeSections.find(section=>!item.includes(section))!:undefined} render={val=><span>{val}</span>}/>;
   if (key==="rows"&&value.kind==="table") return <Rows key={key} name="Table rows" items={item as string[][]} onChange={next=>change(key,next)}
    create={()=>Array.from(value.columns as string[],()=>"")} render={(row,edit)=><div className="form-grid">{(value.columns as string[]).map((column,i)=><label key={i}>{column}<input value={row[i]??""} onChange={e=>edit((value.columns as string[]).map((_,j)=>j===i?e.target.value:row[j]??""))}/></label>)}</div>}/>;
   if (key==="columns") {
    const rows = value.rows as string[][];
    const columns = (item as string[]).map((heading,index)=>({heading,cells:rows.map(row=>row[index]??"")}));
    return <Rows key={key} name={name} items={columns} onChange={next=>onChange({...value,
     columns:next.map(column=>column.heading),
     rows:rows.map((_,index)=>next.map(column=>column.cells[index]??"")),
    })} create={()=>({heading:"Column "+(columns.length+1),cells:rows.map(()=>"")})}
     render={(column,edit,i)=><input aria-label={`Column ${i+1}`} value={column.heading} onChange={e=>edit({...column,heading:e.target.value})}/>}/>;
   }
   if (key==="sourceUrls" || key==="items"&&value.kind==="list") return <Rows key={key} name={name} items={item as string[]} onChange={next=>change(key,next)} create={()=>""}
    render={(val,edit,i)=><input type={key==="sourceUrls"?"url":"text"} aria-label={`${name} entry ${i+1}`} value={val} onChange={e=>edit(e.target.value)}/>}/>;
   const template = key==="items"&&value.kind==="accordion"?{question:"",answer:""}:entryTemplates[key];
   return <Rows key={key} name={name} items={item as FormObject[]} onChange={next=>change(key,next)} create={()=>structuredClone(template) as FormObject}
    render={(val,edit)=><SiteFields value={val} onChange={edit} media={media} onUpload={onUpload} onUploadStateChange={onUploadStateChange} placement={key}/>}/>;
  }
  if (typeof item==="object") return <details className="site-admin-details" key={key}><summary>{name}</summary><SiteFields value={item} onChange={val=>change(key,val)} media={media} onUpload={onUpload} onUploadStateChange={onUploadStateChange} placement={key}/></details>;
  if (choices[key]) return <label key={key}>{name}<select value={item} onChange={e=>change(key,e.target.value)}>{choices[key].map(option=><option key={option}>{option}</option>)}</select></label>;
  if ((key==="body"&&["richText","card","notice"].includes(String(value.kind)))||key==="answer") return <FormattedText key={key} name={name} value={item as string} onChange={val=>change(key,val)}/>;
  if (["body","summary","seoDescription","reviewNotes"].includes(key)) return <label key={key}>{name}<textarea rows={3} value={item} onChange={e=>change(key,e.target.value)}/></label>;
  const type = typeof item==="number"?"number":key==="email"?"email":key==="date"||key.endsWith("Date")||key==="registrationDeadline"?"date":"text";
  return <label key={key}>{name}<input type={type} value={item} onChange={e=>change(key,type==="number"?Number(e.target.value):e.target.value)}/></label>;
 })}</div>;
}
