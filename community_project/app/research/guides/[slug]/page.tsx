import {notFound} from "next/navigation";
import Link from "next/link";
import {GuideBody} from "../../../../components/site/records";
import {PageHeading} from "../../../../components/site/public-page";
import {mediaAlts, publicByKey} from "../../../../lib/site/repository";

type Props = {params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props) {
 const entry = await publicByKey("GUIDE",(await params).slug);
 return entry ? {title:entry.data.seoTitle||entry.data.title,description:entry.data.seoDescription||entry.data.summary} : {title:"Guide not found"};
}
export default async function GuidePage({params}:Props) {
 const guide = await publicByKey("GUIDE",(await params).slug);
 if (!guide) notFound();
 return <><PageHeading title={guide.data.title} summary={guide.data.summary} category={guide.data.category}/>
  <div className="wrap site-detail"><Link className="text-link" href="/research">Back to Research Support</Link><article className="content-panel"><GuideBody data={guide.data} alts={await mediaAlts(guide.data)}/></article></div>
 </>;
}
