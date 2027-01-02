import {z} from "zod";
import {db} from "../db";
import {HttpError} from "../auth";
import {accountEmail,username} from "./credentials";
import {areas,permits,roleAreas,roles} from "./permissions";

export const accountSelect={id:true,name:true,email:true,username:true,permissionExclusions:true,role:true,active:true,createdAt:true} as const;
const accountUpdate=z.strictObject({
 name:z.string().trim().min(1).max(120).optional(),email:accountEmail.optional(),
 username:z.union([username,z.literal("").transform(()=>null),z.null()]).optional(),
 role:z.enum(roles),active:z.boolean(),
 permissionExclusions:z.array(z.enum(areas)).max(areas.length).optional(),
});

export async function updateAccount(id:string,actorId:string,body:unknown){
 if(id===actorId)throw new HttpError(422,"Ask another super administrator to change your account.");
 const input=accountUpdate.parse(body);
 await db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
  const actor=await tx.administrator.findUnique({where:{id:actorId},select:{role:true,active:true,permissionExclusions:true}});
  if(!actor?.active||!permits(actor,"users"))throw new HttpError(403,"You do not have access to manage accounts.");
  const current=await tx.administrator.findUniqueOrThrow({where:{id},select:accountSelect});
  const permissionExclusions=[...new Set(input.permissionExclusions??current.permissionExclusions)]
   .filter(area=>roleAreas(input.role).some(allowed=>allowed===area));
  const data={...input,permissionExclusions};
  await tx.administrator.update({where:{id},data});
  await tx.session.deleteMany({where:{administratorId:id}});
  await tx.passwordReset.deleteMany({where:{administratorId:id}});
  if(!input.active||!permits(data,"users"))await tx.invitation.updateMany({
   where:{invitedById:id,acceptedAt:null,revokedAt:null},data:{revokedAt:new Date()},
  });
  if(input.email&&input.email!==current.email)await tx.invitation.updateMany({
   where:{email:input.email,acceptedAt:null,revokedAt:null},data:{revokedAt:new Date()},
  });
  await tx.auditLog.create({data:{actorId,action:"UPDATE_ADMINISTRATOR",entityId:id,
   detail:`Role: ${input.role}. Active: ${input.active}. Restricted areas: ${permissionExclusions.join(", ")||"none"}.`,
  }});
 });
}
