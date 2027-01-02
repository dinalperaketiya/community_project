import {loadEnvConfig} from "@next/env";
import {z} from "zod";
import {db} from "../lib/db";
import {issueInvitation} from "../lib/invitations/service";
loadEnvConfig(process.cwd());
async function main(){
 const input=z.object({ADMIN_EMAIL:z.email().max(254).transform(v=>v.toLowerCase()),ADMIN_NAME:z.string().trim().min(1).max(120)}).parse(process.env);
 await issueInvitation({email:input.ADMIN_EMAIL,name:input.ADMIN_NAME,role:"SUPER_ADMIN"},null,{bootstrap:true});
 console.log("Initial administrator invitation sent. Open the email to choose your own password and complete signup. The invitation expires in 48 hours.");
}
main().catch(error=>{console.error(error instanceof z.ZodError?"Set ADMIN_EMAIL and ADMIN_NAME. No password is needed; the recipient chooses it through the emailed invitation.":error instanceof Error?error.message:"Could not send the initial administrator invitation.");process.exitCode=1}).finally(()=>db.$disconnect());
