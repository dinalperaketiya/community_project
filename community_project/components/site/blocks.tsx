import {Fragment} from "react";
import {ArrowRight, Download} from "lucide-react";
import {displayedImageId,imageBlurFilter,isSafeLink,type Block,type ImageAppearance} from "../../lib/site/schema";

export function RichText({body}:{body:string}) {
 // Parse a small formatting vocabulary and render React text nodes. Raw HTML
 // stays text, and every inline destination passes the same URL policy.
 return <>{body.split(/\n\s*\n/).filter(Boolean).map((paragraph,index)=><p className="site-rich-text" key={index}>
  {paragraph.split(/(\[[^\]\n]+\]\([^\s)]+\)|\*\*[^*\n]+\*\*|_[^_\n]+_)/g).map((part,i)=>{
   const anchor = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
   if (anchor && isSafeLink(anchor[2])) return <a href={anchor[2]} key={i}>{anchor[1]}</a>;
   if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2,-2)}</strong>;
   if (part.startsWith("_") && part.endsWith("_") && part.length > 2) return <em key={i}>{part.slice(1,-1)}</em>;
   return <Fragment key={i}>{part}</Fragment>;
  })}
 </p>)}</>;
}

export function SiteImage({id,caption="",className,alts={},imageVisible,imageBlur,decorative=false}:{
 id:string;caption?:string;className?:string;alts?:Record<string,string>;decorative?:boolean;
}&ImageAppearance) {
 return id && imageVisible!==false ? <img className={className} src={"/media/"+encodeURIComponent(id)} alt={decorative?"":alts[id]||caption} style={{filter:imageBlurFilter(imageBlur)}} loading="lazy"/> : null;
}

export function Documents({items}:{items:{label:string;mediaId:string;href:string}[]}) {
 const available = items.filter(item=>item.mediaId || isSafeLink(item.href));
 return available.length ? <div className="link-list">{available.map((item,i)=><a key={i} href={item.mediaId?"/media/"+encodeURIComponent(item.mediaId):item.href}><Download size={17}/>{item.label}</a>)}</div> : null;
}

export function Gallery({images,alts}:{images:({imageId:string;caption:string}&ImageAppearance)[];alts?:Record<string,string>}) {
 const visible = images.filter(displayedImageId);
 return visible.length?<div className="about-gallery">{visible.map((image,i)=><figure key={i}><SiteImage id={image.imageId} caption={image.caption} alts={alts} imageBlur={image.imageBlur}/>{image.caption&&<figcaption>{image.caption}</figcaption>}</figure>)}</div>:null;
}

function BlockBody({block,alts}:{block:Block;alts?:Record<string,string>}) {
 switch (block.kind) {
  case "heading": return null;
  case "richText": return <RichText body={block.body}/>;
  case "image": return displayedImageId(block)?<figure><SiteImage id={block.imageId} alts={alts} caption={block.caption} imageBlur={block.imageBlur} className="about-feature-image"/>{block.caption&&<figcaption>{block.caption}</figcaption>}</figure>:null;
  case "gallery": return <Gallery images={block.images} alts={alts}/>;
  case "table": return <div className="table-wrap" tabIndex={0} role="region" aria-label={block.title}><table><thead><tr>{block.columns.map((cell,i)=><th key={i} scope="col">{cell}</th>)}</tr></thead><tbody>{block.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=>j===0?<th scope="row" key={j}>{cell}</th>:<td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>;
  case "list": {
   const List = block.ordered ? "ol" : "ul";
   return <List>{block.items.map((item,i)=><li key={i}>{item}</li>)}</List>;
  }
  case "card":
  case "notice": return <div className={block.kind==="notice"?"notice":"detail-card"}><RichText body={block.body}/>{block.kind==="card"&&isSafeLink(block.href)&&<a className="text-link" href={block.href}>Learn more <ArrowRight size={16}/></a>}</div>;
  case "link":
  case "button": return isSafeLink(block.href) ? <a className={block.kind==="button"?"button primary":"text-link"} href={block.href}>{block.title} <ArrowRight size={16}/></a> : null;
  case "document": return <Documents items={[block]}/>;
  case "accordion": return <div className="faq-list">{block.items.map((item,i)=><details key={i}><summary>{item.question}</summary><RichText body={item.answer}/></details>)}</div>;
 }
}

export function Blocks({blocks,alts}:{blocks:Block[];alts?:Record<string,string>}) {
 return <>{blocks.filter(block=>block.visible&&(block.kind!=="image"||displayedImageId(block))&&(block.kind!=="gallery"||block.images.some(displayedImageId))).map((block,i)=><section className="site-block" key={i}>
  {block.kind!=="link"&&block.kind!=="button"&&<h2>{block.title}</h2>}
  <BlockBody block={block} alts={alts}/>
 </section>)}</>;
}
