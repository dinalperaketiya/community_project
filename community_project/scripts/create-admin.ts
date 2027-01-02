import {loadEnvConfig} from "@next/env";
import {db} from "../lib/db";
import {hashPassword} from "../lib/password";
import {z} from "zod";
loadEnvConfig(process.cwd());
async function main(){
 const input=z.object({ADMIN_EMAIL:z.email().transform(v=>v.toLowerCase()),ADMIN_NAME:z.string().trim().min(1).max(120),ADMIN_PASSWORD:z.string().min(14).max(256)}).parse(process.env);
 const passwordHash=await hashPassword(input.ADMIN_PASSWORD);delete process.env.ADMIN_PASSWORD;
 await db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;
  if(await tx.administrator.count())throw new Error("An administrator already exists. Use the authenticated Administrators dashboard to manage accounts.");
  const user=await tx.administrator.create({data:{name:input.ADMIN_NAME,email:input.ADMIN_EMAIL,passwordHash,role:"ADMIN"}});
  await tx.auditLog.create({data:{actorId:user.id,action:"BOOTSTRAP_ADMINISTRATOR",entityId:user.id,detail:"Initial administrator created using local command"}});
 });
 console.log("Initial administrator created. Sign in at /admin/login.");
}
main().catch(e=>{console.error(e instanceof z.ZodError?"Set valid ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD (14–256 characters) environment variables.":e.message);process.exitCode=1}).finally(()=>db.$disconnect());
