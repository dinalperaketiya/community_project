import {cookies} from "next/headers";
import {z} from "zod";
import {checkOrigin,clientAddress,cookieName,errorResponse,jsonBody,rateLimit} from "../../../../../lib/auth";
import {finishPasswordReset} from "../../../../../lib/accounts/password-reset";
import {newPassword,resetToken} from "../../../../../lib/accounts/credentials";
const input=z.strictObject({token:resetToken,password:newPassword,confirmPassword:z.string().max(256)})
 .refine(value=>value.password===value.confirmPassword,{path:["confirmPassword"],message:"Passwords do not match."});
export async function POST(request:Request){
 try{
  checkOrigin(request);
  await rateLimit("reset-complete:"+clientAddress(request),25);
  const {token,password}=input.parse(await jsonBody(request,4096));
  await finishPasswordReset(token,password);
  (await cookies()).delete(cookieName);
  return Response.json({ok:true},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error)}
}
