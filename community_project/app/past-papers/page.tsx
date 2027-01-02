import {notFound} from 'next/navigation';
import PastPaperPortal from '../../components/resources/past-paper-portal';
import {currentAdmin} from '../../lib/auth';
import {isSettingHiddenFor,settings} from '../../lib/resources/service';

export const dynamic='force-dynamic';

export async function generateMetadata(){
 const [user,allSettings]=await Promise.all([currentAdmin().catch(()=>null),settings()]);
 const c=allSettings['past-papers'];
 if(isSettingHiddenFor(c,user?.role))return {title:'Page not found'};
 return {title:c?.title||'Past Examination Papers',description:c?.description};
}

export default async function Page(){
 const [user,allSettings]=await Promise.all([currentAdmin().catch(()=>null),settings()]);
 const c=allSettings['past-papers'];
 if(isSettingHiddenFor(c,user?.role))notFound();
 return <PastPaperPortal
  heading={c?.title||'Past Examination Papers'}
  description={c?.description||'Find authorized examination papers by faculty, semester, subject and year.'}
  startingYear={c?.startingYear||1996}
  bannerImageId={c?.imageId}
  accessNote={c?.access}
  documentId={c?.documentId}
  relatedLinks={c?.relatedLinks}
 />;
}
