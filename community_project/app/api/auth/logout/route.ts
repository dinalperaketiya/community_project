import {cookies} from "next/headers";
import {db} from "../../../../lib/db";
import {authorize,checkOrigin,cookieName,errorResponse,tokenHash} from "../../../../lib/auth";
export async function POST(request:Request){try{
 checkOrigin(request);const user=await authorize();const jar=await cookies();const token=jar.get(cookieName)?.value;
 if(token)await db.session.deleteMany({where:{tokenHash:tokenHash(token)}});jar.delete(cookieName);
 await db.auditLog.create({data:{actorId:user.id,action:"LOGOUT",entityId:user.id,detail:"Session revoked"}});
 return Response.json({ok:true});
 }catch(e){return errorResponse(e)}}
