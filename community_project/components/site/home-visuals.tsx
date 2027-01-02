import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {site as assets} from "../../content/site";
import {displayedImageId,imageBlurFilter,type SiteSettings} from "../../lib/site/schema";
import {ResourceIcon} from "../icons";
import {SiteImage} from "./blocks";

type HomeCard = SiteSettings["highlights"][number];

export function HomeBannerImage({banner}:{banner:SiteSettings["banners"][number]}) {
 const src = banner.imageId?"/media/"+encodeURIComponent(banner.imageId):assets.heroImage;
 return <div className="home-banner-image" aria-hidden="true">
  {banner.imageVisible!==false&&<img src={src} alt="" style={{filter:imageBlurFilter(banner.imageBlur)}}/>}
 </div>;
}

export function HomeCardImage({card,placement,alts}:{card:HomeCard;placement:"quick"|"service";alts?:Record<string,string>}) {
 const imageId = displayedImageId(card);
 return <span className={placement==="quick"?"resource-icon":"service-icon"}>
  {imageId?<SiteImage id={imageId} alts={alts} imageBlur={card.imageBlur} decorative/>:<ResourceIcon name={card.icon}/>}
 </span>;
}

export function HomeHighlightCards({cards,alts,preview=false}:{cards:HomeCard[];alts?:Record<string,string>;preview?:boolean}) {
 return <div className="highlight-grid">{cards.map((card,i)=>{
  const imageId = displayedImageId(card);
  return <article className="highlight" key={i}>
   <div className={"highlight-image highlight-"+(i%3)+(imageId?" has-photo":"")}>
    {imageId?<SiteImage id={imageId} alts={alts} imageBlur={card.imageBlur}/>:<ResourceIcon name={card.icon} size={46}/>}
   </div>
   <div className="highlight-body"><h3>{card.title}</h3><p>{card.body}</p>{!preview&&<Link href={card.href}>Explore <ArrowRight size={15}/></Link>}</div>
  </article>;
 })}</div>;
}
