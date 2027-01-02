import {z} from "zod";
import {checkOrigin,errorResponse,jsonBody,rateLimit,clientAddress} from "../../../../lib/auth";
import {invitationToken} from "../../../../lib/invitations/schema";
import {inspectInvitation} from "../../../../lib/invitations/service";
export const runtime="nodejs";
export async function POST(request:Request){try{
 checkOrigin(request);await rateLimit("invitation-check-client:"+clientAddress(request),60);
 const {token}=z.strictObject({token:invitationToken}).parse(await jsonBody(request,4096));
 return Response.json(await inspectInvitation(token),{headers:{"Cache-Control":"private, no-store"}});
 }catch(error){return errorResponse(error)}}
