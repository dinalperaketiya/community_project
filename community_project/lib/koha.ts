import {publishedSettings} from "./site/repository";

function webUrl(value:string|undefined,protocols:readonly string[]) {
 if(!value)return null;
 try{
  const url=new URL(value);
  return protocols.includes(url.protocol)&&!url.username&&!url.password?url:null;
 }catch{return null}
}

export type KohaAuthIntent = "login"|"reset";
type KohaAuthAdapter = {destination(intent:KohaAuthIntent):URL|null};

// Additional adapters need institution approval and a server-side callback.
export async function kohaAuth():Promise<KohaAuthAdapter> {
 const mode=process.env.KOHA_AUTH_MODE||"redirect";
 if(mode!=="redirect")return {destination:()=>null};
 const config=await publishedSettings().catch(()=>null);
 const login=webUrl(process.env.KOHA_OPAC_LOGIN_URL||config?.integrations.kohaLogin||process.env.NEXT_PUBLIC_KOHA_LOGIN_URL,["https:"]);
 const reset=webUrl(process.env.KOHA_OPAC_RESET_URL,["https:"]);
 return {destination:intent=>intent==="login"?login:login?reset:null};
}

export function kohaDiscovery() {
 return {
  catalogue:webUrl(process.env.KOHA_BASE_URL,["https:","http:"])?.href,
  search:webUrl(process.env.KOHA_OPAC_SEARCH_URL,["https:","http:"])?.href,
 };
}
