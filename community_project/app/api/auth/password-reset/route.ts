import {after} from "next/server";
import {z} from "zod";
import {checkOrigin,clientAddress,errorResponse,jsonBody,rateLimit} from "../../../../lib/auth";
import {issuePasswordReset} from "../../../../lib/accounts/password-reset";
import {accountLookup,identifier} from "../../../../lib/accounts/credentials";
import {db} from "../../../../lib/db";
export async function POST(request:Request) {
 try {
  checkOrigin(request);
  await rateLimit("reset-client:"+clientAddress(request),30);
  const {identifier:login}=z.strictObject({identifier}).parse(await jsonBody(request,2048));
  await rateLimit("reset-identifier:"+login,4);
  after(async()=>{
   try{
    const account=await db.administrator.findUnique({where:accountLookup(login),select:{id:true,active:true}});
    if(account?.active){
     await rateLimit("reset-recipient:"+account.id,4);
     await issuePasswordReset(account.id);
    }
   }catch{ /* The requester receives the same acknowledgement for every account. */ }
  });
  return Response.json({ok:true},{status:202,headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error)}
}
