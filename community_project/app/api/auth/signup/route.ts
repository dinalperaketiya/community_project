import {cookies} from "next/headers";
import {checkOrigin,cookieName,errorResponse,jsonBody,rateLimit,clientAddress,tokenHash} from "../../../../lib/auth";
import {acceptInvitation} from "../../../../lib/invitations/service";
import {signupInput} from "../../../../lib/invitations/schema";
import {db} from "../../../../lib/db";
export const runtime="nodejs";
export async function POST(request:Request){try{
 checkOrigin(request);await rateLimit("signup-client:"+clientAddress(request),30);
 const body=signupInput.parse(await jsonBody(request,4096));await rateLimit("signup-invitation:"+tokenHash(body.token),10);
 await acceptInvitation(body);
 // A shared browser must not retain a different account's existing sign-in.
 const jar=await cookies();const token=jar.get(cookieName)?.value;
 if(token)await db.session.deleteMany({where:{tokenHash:tokenHash(token)}});jar.delete(cookieName);
 return Response.json({ok:true},{headers:{"Cache-Control":"private, no-store"}});
 }catch(error){return errorResponse(error)}}
