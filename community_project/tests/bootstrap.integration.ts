import {loadEnvConfig} from "@next/env";
import {PrismaClient} from "@prisma/client";
import {randomBytes} from "node:crypto";
import {execFileSync,spawnSync} from "node:child_process";
import assert from "node:assert/strict";
import {verifyPassword} from "../lib/password";
loadEnvConfig(process.cwd());
const schema='bootstrap_test_'+randomBytes(8).toString('hex');
const url=new URL(process.env.DATABASE_URL!);url.searchParams.set('schema',schema);
const root=new PrismaClient();const isolated=new PrismaClient({datasourceUrl:url.toString()});
const password=randomBytes(28).toString('base64url');
const env={...process.env,DATABASE_URL:url.toString(),ADMIN_NAME:'Bootstrap verification',ADMIN_EMAIL:'bootstrap@example.invalid',ADMIN_PASSWORD:password};
async function main(){try{
 execFileSync('node_modules/.bin/prisma',['migrate','deploy'],{env,stdio:'pipe'});
 const missing=spawnSync(process.execPath,['--import','tsx','scripts/create-admin.ts'],{env:{...env,ADMIN_PASSWORD:''},encoding:'utf8'});assert.notEqual(missing.status,0);assert.equal(await isolated.administrator.count(),0);
 execFileSync(process.execPath,['--import','tsx','scripts/create-admin.ts'],{env,stdio:'pipe'});
 const user=await isolated.administrator.findUniqueOrThrow({where:{email:'bootstrap@example.invalid'}});
 assert.equal(user.role,'SUPER_ADMIN');assert.ok(await verifyPassword(password,user.passwordHash));assert.notEqual(user.passwordHash,password);
 const duplicate=spawnSync(process.execPath,['--import','tsx','scripts/create-admin.ts'],{env,encoding:'utf8'});assert.notEqual(duplicate.status,0);assert.equal(await isolated.administrator.count(),1);
 await isolated.administrator.deleteMany();
 execFileSync('python3',['tests/helpers/interactive-admin.py'],{env:{...env,INTERACTIVE_TEST_PASSWORD:password,INTERACTIVE_TEST_MISMATCH:'true'},stdio:'pipe'});assert.equal(await isolated.administrator.count(),0);
 execFileSync('python3',['tests/helpers/interactive-admin.py'],{env:{...env,INTERACTIVE_TEST_PASSWORD:password},stdio:'pipe'});
 const interactive=await isolated.administrator.findUniqueOrThrow({where:{email:'interactive-admin@example.invalid'}});assert.equal(interactive.role,'SUPER_ADMIN');assert.ok(await verifyPassword(password,interactive.passwordHash));
 console.log('PASS: fresh migration, environment and interactive bootstrap, hidden password entry, confirmation validation, hash verification and duplicate refusal.');
 }finally{await isolated.$disconnect();await root.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);await root.$disconnect()}}
main().catch(e=>{console.error(e instanceof Error?e.message:'Bootstrap test failed');process.exitCode=1});
