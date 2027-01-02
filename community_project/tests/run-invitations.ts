import {loadEnvConfig} from "@next/env";
import {PrismaClient} from "@prisma/client";
import {randomBytes} from "node:crypto";
import {createServer} from "node:net";
import {spawn,execFileSync,type ChildProcess} from "node:child_process";
import {existsSync,mkdirSync,rmSync} from "node:fs";
import path from "node:path";
loadEnvConfig(process.cwd());
async function main(){
 if(!existsSync('.next-production/BUILD_ID'))throw new Error('Run npm run build before npm run test:invitations.');
 const schema='invitation_test_'+randomBytes(8).toString('hex');const url=new URL(process.env.DATABASE_URL!);url.searchParams.set('schema',schema);
 const root=new PrismaClient();const inbox=path.resolve('.local/invitation-tests',schema);mkdirSync(inbox,{recursive:true,mode:0o700});
 const socket=createServer();const port=await new Promise<number>((resolve,reject)=>{socket.once('error',reject);socket.listen(0,'127.0.0.1',()=>{const address=socket.address();const port=typeof address==='object'&&address?address.port:0;socket.close(()=>resolve(port))})});
 const base=`http://127.0.0.1:${port}`;
 const env:NodeJS.ProcessEnv={...process.env,NODE_ENV:'production',DATABASE_URL:url.toString(),APP_ORIGIN:base,TEST_BASE_URL:base,NEXT_BUILD_DIR:'.next-production',KOHA_AUTH_MODE:'redirect',KOHA_OPAC_LOGIN_URL:'',KOHA_OPAC_RESET_URL:'',NEXT_PUBLIC_KOHA_LOGIN_URL:'',RESEND_API_KEY:'isolated-test-key',RESEND_FROM_EMAIL:'SUSL Library <noreply@example.invalid>',RESEND_TEST_INBOX:inbox};
 let server:ChildProcess|undefined;
 try{
  execFileSync('node_modules/.bin/prisma',['migrate','deploy'],{env,stdio:'pipe'});
  const running=spawn(process.execPath,['--require',path.resolve('tests/helpers/resend-mock.cjs'),'node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env,stdio:['ignore','pipe','pipe']});
  server=running;
  let logs='';running.stdout?.on('data',d=>{logs=(logs+d.toString()).slice(-12000)});running.stderr?.on('data',d=>{logs=(logs+d.toString()).slice(-12000)});
  let ready=false;for(let i=0;i<120;i++){try{if((await fetch(base+'/admin/signup',{signal:AbortSignal.timeout(1000)})).ok){ready=true;break}}catch{}if(running.exitCode!==null)throw new Error('Invitation test server exited. '+logs);await new Promise(r=>setTimeout(r,250))}
  if(!ready)throw new Error('Invitation test server did not become ready. '+logs);
  const code=await new Promise<number>(resolve=>{const test=spawn(process.execPath,['node_modules/@playwright/test/cli.js','test','--config','playwright.invitations.config.ts'],{env,stdio:'inherit'});test.on('exit',code=>resolve(code??1))});
  if(code)process.exitCode=code;
 }finally{
  if(server&&server.exitCode===null){server.kill('SIGTERM');await new Promise<void>(resolve=>{server!.once('exit',()=>resolve());setTimeout(()=>{if(server!.exitCode===null)server!.kill('SIGKILL');resolve()},5000).unref()})}
  await root.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);await root.$disconnect();rmSync(inbox,{recursive:true,force:true});
 }
}
main().catch(error=>{console.error(error instanceof Error?error.message:'Invitation tests failed.');process.exitCode=1});
