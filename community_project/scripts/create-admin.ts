import {loadEnvConfig} from "@next/env";
import {db} from "../lib/db";
import {hashPassword} from "../lib/password";
import {z} from "zod";
import {collectAdminInput} from "./lib/admin-input";
loadEnvConfig(process.cwd());
async function main(){
 // Fail before asking for a password when setup has already completed.
 if(await db.administrator.count())throw new Error("An account already exists. Sign in with its email or use Access Control; no account was changed.");
 const input=await collectAdminInput();
 const passwordHash=await hashPassword(input.ADMIN_PASSWORD);delete process.env.ADMIN_PASSWORD;
 await db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
  if(await tx.administrator.count())throw new Error("An administrator already exists. Use the authenticated Access Control page to manage accounts.");
  await tx.invitation.updateMany({where:{bootstrap:true,acceptedAt:null,revokedAt:null},data:{revokedAt:new Date()}});
  const user=await tx.administrator.create({data:{name:input.ADMIN_NAME,email:input.ADMIN_EMAIL,passwordHash,role:"ADMIN"}});
  await tx.auditLog.create({data:{actorId:user.id,action:"BOOTSTRAP_ADMINISTRATOR",entityId:user.id,detail:"Initial administrator created using local command"}});
 });
 console.log(`Initial administrator created for ${input.ADMIN_EMAIL}. Sign in at /admin/login using the password you just chose.`);
}
main().catch(e=>{console.error(e instanceof z.ZodError?"Enter a valid email, name and a password of 14–256 characters. In a non-interactive terminal, set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD.":e.message);process.exitCode=1}).finally(()=>db.$disconnect());
