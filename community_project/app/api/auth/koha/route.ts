import {kohaAuth} from "../../../../lib/koha";
export const dynamic="force-dynamic";
export async function GET(request:Request) {
 const intent=new URL(request.url).searchParams.get("intent")==="reset"?"reset":"login";
 const adapter=await kohaAuth();
 const target=adapter.destination(intent);
 return new Response(null,{status:303,headers:{"Cache-Control":"no-store",Location:target?.href||"/login?notice=koha-unavailable#library-members"}});
}
