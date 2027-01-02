import {notFound} from "next/navigation";
import Link from "next/link";
import {ArticleBody} from "../../../components/site/records";
import {PageHeading} from "../../../components/site/public-page";
import {mediaAlts, publicByKey} from "../../../lib/site/repository";

type Props = {params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props) {
 const entry = await publicByKey("ARTICLE",(await params).slug);
 return entry ? {title:entry.data.seoTitle||entry.data.title,description:entry.data.seoDescription||entry.data.summary} : {title:"Article not found"};
}
export default async function ArticlePage({params}:Props) {
 const article = await publicByKey("ARTICLE",(await params).slug);
 if (!article) notFound();
 const {data} = article;
 return <><PageHeading title={data.title} summary={data.summary} category={data.category}/>
  <div className="wrap site-detail"><Link className="text-link" href={"/"+data.section}>Back to {data.section==="news"?"Library News":"the project"}</Link><article className="content-panel"><ArticleBody data={data} alts={await mediaAlts(data)}/></article></div>
 </>;
}
