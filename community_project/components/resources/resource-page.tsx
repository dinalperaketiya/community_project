import {notFound} from 'next/navigation';
import {currentAdmin} from '../../lib/auth';
import {isSettingHiddenFor,settings} from '../../lib/resources/service';
import {defaultHeadings,pageKinds} from '../../lib/resources/catalogue';
import ResourceDirectory from './directory';

export async function resourcePageMetadata(pageKey:string){
 const [user,allSettings]=await Promise.all([currentAdmin().catch(()=>null),settings()]);
 const c=allSettings[pageKey];
 if(isSettingHiddenFor(c,user?.role))return {title:'Page not found'};
 return {title:c?.title||defaultHeadings[pageKey]||'Library resources',description:c?.description};
}

export default async function ResourcePage({pageKey}:{pageKey:string}){
 const [user,allSettings]=await Promise.all([currentAdmin().catch(()=>null),settings()]);
 const config=allSettings[pageKey];
 if(isSettingHiddenFor(config,user?.role))notFound();
 return <ResourceDirectory
  kind={pageKinds[pageKey]}
  heading={config?.title||defaultHeadings[pageKey]}
  description={config?.description||'Discover resources selected and maintained by the university library.'}
  bannerImageId={config?.imageId}
  accessNote={config?.access}
  documentId={config?.documentId}
  externalUrl={config?.url}
  relatedLinks={config?.relatedLinks}
 />;
}
