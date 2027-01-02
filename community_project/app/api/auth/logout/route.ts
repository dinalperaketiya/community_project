import {cookies} from "next/headers";
import {checkOrigin,cookieName,currentAdmin,errorResponse,tokenHash} from "../../../../lib/auth";
import {db} from "../../../../lib/db";
export async function POST(request:Request){
 try{
  checkOrigin(request);
  const user=await currentAdmin();
  const jar=await cookies();
  const token=jar.get(cookieName)?.value;
  if(token)await db.$transaction(async tx=>{
   await tx.session.deleteMany({where:{tokenHash:tokenHash(token)}});
   if(user)await tx.auditLog.create({data:{actorId:user.id,action:"LOGOUT",entityId:user.id,detail:"Website session ended"}});
  });
  jar.delete(cookieName);
  return Response.json({ok:true},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error)}
}
