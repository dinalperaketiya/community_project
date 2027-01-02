import {loadEnvConfig} from "@next/env";
import {db} from "../lib/db";
loadEnvConfig(process.cwd());
async function main(){const now=new Date();const [sessions,limits,resets]=await db.$transaction([db.session.deleteMany({where:{expiresAt:{lt:now}}}),db.rateLimit.deleteMany({where:{expiresAt:{lt:now}}}),db.passwordReset.deleteMany({where:{expiresAt:{lt:now}}})]);console.log(`Removed ${sessions.count} expired sessions and ${limits.count} expired rate-limit windows, plus ${resets.count} expired reset links.`)}
main().catch(()=>{console.error('Maintenance failed; check database configuration.');process.exitCode=1}).finally(()=>db.$disconnect());
