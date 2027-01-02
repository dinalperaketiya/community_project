import {expect,request as requests,test,type APIRequestContext} from "@playwright/test";
import {PrismaClient,type Role} from "@prisma/client";
import {randomBytes} from "node:crypto";
import {readdirSync,readFileSync} from "node:fs";
import path from "node:path";
import {hashPassword} from "../../lib/password";
import {defaultSettings} from "../../lib/site/defaults";

const db=new PrismaClient();
const base=process.env.TEST_BASE_URL!;
const mail=process.env.RESEND_TEST_INBOX!;
const password=randomBytes(22).toString("base64url");
const fixture=(role:string)=>`unified-${role.toLowerCase()}@example.invalid`;
const roles=["SUPER_ADMIN","ADMIN","LIBRARIAN","CONTENT_EDITOR"] as const;
const actorIds:string[]=[];
const origin={origin:base};
const post=(context:APIRequestContext,url:string,data:unknown)=>context.post(url,{headers:origin,data});
const login=(context:APIRequestContext,identifier:string,secret=password)=>post(context,"/api/auth/login",{identifier,password:secret});

test.beforeAll(async()=>{
 if(!mail)throw new Error("Run the isolated invitation and authentication suite.");
 const passwordHash=await hashPassword(password);
 for(const role of roles){
  const user=await db.administrator.create({data:{email:fixture(role),username:"id-"+role.toLowerCase(),name:role,passwordHash,role}});
  actorIds.push(user.id);
 }
});
test.afterAll(async()=>{
 await db.administrator.deleteMany({where:{id:{in:actorIds}}});
 await db.$disconnect();
});

test("unified sign-in on mobile and legacy login redirect",async({page,request})=>{
 expect((await request.get("/admin/login",{maxRedirects:0})).headers().location).toBe("/login");
 await page.setViewportSize({width:390,height:844});
 await page.goto("/login");
 await expect(page.getByRole("heading",{name:"Library members"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const input=page.getByLabel("Password",{exact:true});
 await page.getByLabel("Username, university ID or email").fill("id-librarian");
 await input.fill(password);
 await page.getByRole("button",{name:"Show password",exact:true}).click();
 await expect(input).toHaveAttribute("type","text");
 await page.getByRole("button",{name:"Hide password",exact:true}).click();
 await expect(input).toHaveAttribute("type","password");
 await page.getByRole("button",{name:"Sign in to dashboard"}).click();
 await expect(page).toHaveURL(base+"/admin");
 await expect(page.getByRole("link",{name:"Subjects",exact:true}).first()).toBeVisible();
 await expect(page.getByRole("link",{name:"Access control",exact:true})).toHaveCount(0);
});

test("roles and account restrictions are enforced on server routes",async({request})=>{
 expect((await request.get("/api/admin/pages")).status()).toBe(401);
 expect((await login(request,fixture("ADMIN"),"incorrect")).status()).toBe(401);
 expect((await login(request,"unknown@example.invalid","incorrect")).status()).toBe(401);
 const contexts=await Promise.all(roles.map(()=>requests.newContext({baseURL:base})));
 try{
  for(const [i,role] of roles.entries()){
   expect((await login(contexts[i],fixture(role))).status()).toBe(200);
   expect((await (await contexts[i].get("/api/admin/me")).json()).role).toBe(role);
  }
  const [superAdmin,admin,librarian,editor]=contexts;
  expect((await admin.get("/api/admin/users")).status()).toBe(403);
  expect((await post(admin,"/api/admin/invitations",{email:"forbidden@example.invalid",role:"SUPER_ADMIN"})).status()).toBe(403);
  expect((await librarian.get("/api/resources/admin/subjects")).status()).toBe(200);
  expect((await editor.get("/api/resources/admin/subjects")).status()).toBe(403);
  expect((await editor.get("/api/admin/site/SETTINGS")).status()).toBe(403);
  expect((await editor.get("/api/admin/pages")).status()).toBe(200);

  const editorId=actorIds[3];
  const update=(context:APIRequestContext,role:Role,active:boolean,permissionExclusions:string[]=[])=>context.put("/api/admin/users/"+editorId,{
   headers:origin,data:{role,active,permissionExclusions},
  });
  expect((await update(editor,"SUPER_ADMIN",true)).status()).toBe(403);
  expect((await update(superAdmin,"CONTENT_EDITOR",true,["news"])).status()).toBe(200);
  expect((await editor.get("/api/admin/me")).status()).toBe(401);
  expect((await login(editor,fixture("CONTENT_EDITOR"))).status()).toBe(200);
  expect((await editor.get("/api/admin/site/ARTICLE")).status()).toBe(403);
  expect((await post(editor,"/api/admin/site/PAGE",{key:"restricted-news",version:0,data:{group:"News & Projects"}})).status()).toBe(403);
  expect((await editor.get("/api/admin/site/GUIDE")).status()).toBe(200);
  expect((await update(superAdmin,"CONTENT_EDITOR",false)).status()).toBe(200);
  expect((await login(editor,fixture("CONTENT_EDITOR"))).status()).toBe(401);
  expect((await update(superAdmin,"CONTENT_EDITOR",true)).status()).toBe(200);
  expect((await login(editor,fixture("CONTENT_EDITOR"))).status()).toBe(200);
  await db.session.updateMany({where:{administratorId:editorId},data:{expiresAt:new Date(0)}});
  expect((await editor.get("/api/admin/pages")).status()).toBe(401);
  expect((await post(admin,"/api/auth/logout",{})).status()).toBe(200);
  expect((await admin.get("/api/admin/me")).status()).toBe(401);
 }finally{await Promise.all(contexts.map(context=>context.dispose()))}
});

test("a website reset link is single use, generic on request, and revokes sessions",async({page,request})=>{
 const email="unified-reset@example.invalid";
 const resetUser=await db.administrator.create({data:{email,username:"id-reset",name:"Reset Test",passwordHash:await hashPassword(password),role:"CONTENT_EDITOR"}});
 actorIds.push(resetUser.id);
 const session=await requests.newContext({baseURL:base});
 try{
  expect((await login(session,email)).status()).toBe(200);
  const known=await post(request,"/api/auth/password-reset",{identifier:email});
  const unknown=await post(request,"/api/auth/password-reset",{identifier:"nonexistent@example.invalid"});
  expect(known.status()).toBe(202);
  expect(unknown.status()).toBe(202);
  expect(await known.json()).toEqual(await unknown.json());
  const readLink=()=>readdirSync(mail).filter(name=>name.endsWith(".json"))
   .map(name=>JSON.parse(readFileSync(path.join(mail,name),"utf8")))
   .find(message=>message.to?.[0]===email&&message.subject?.startsWith("Reset your"))?.text.split("\n")
   .find((line:string)=>line.startsWith(base+"/login?view=reset#"));
  await expect.poll(readLink).toBeTruthy();
  const url=readLink()!;
  const token=new URLSearchParams(new URL(url).hash.slice(1)).get("token");
  const stored=await db.passwordReset.findUniqueOrThrow({where:{administratorId:resetUser.id}});
  expect(stored.tokenHash).not.toBe(token);
  const newPassword=randomBytes(22).toString("base64url");
  await page.goto(url);
  await page.getByLabel("New password",{exact:true}).fill(newPassword);
  await page.getByLabel("Confirm new password",{exact:true}).fill(newPassword);
  await page.getByRole("button",{name:"Update password"}).click();
  await expect(page.getByRole("status")).toContainText("Password updated");
  expect(new URL(page.url()).hash).toBe("");
  expect((await session.get("/api/admin/me")).status()).toBe(401);
  expect((await login(session,email)).status()).toBe(401);
  expect((await login(session,email,newPassword)).status()).toBe(200);
  expect((await post(request,"/api/auth/password-reset/complete",{token,password:newPassword,confirmPassword:newPassword})).status()).toBe(410);
 }finally{await session.dispose()}
});

test("Koha redirects use the configured HTTPS destination and never accept a supplied target",async({request,page})=>{
 const unavailable=await request.get("/api/auth/koha",{maxRedirects:0});
 expect(unavailable.status()).toBe(303);
 expect(unavailable.headers().location).toBe("/login?notice=koha-unavailable#library-members");
 await page.goto("/login");
 await expect(page.getByRole("link",{name:"Continue to Koha"})).toHaveCount(0);
 const entry=await db.siteEntry.create({data:{kind:"SETTINGS",key:"website"}});
 try{
  async function configure(kohaLogin:string) {
   const revision=await db.siteRevision.create({data:{entryId:entry.id,data:{...defaultSettings,integrations:{...defaultSettings.integrations,kohaLogin}}}});
   await db.siteEntry.update({where:{id:entry.id},data:{publishedRevisionId:revision.id}});
  }
  const destination="https://catalogue.example.invalid/patron/sign-in";
  await configure(destination);
  const go=await request.get("/api/auth/koha?next=https://untrusted.example",{maxRedirects:0});
  expect(go.status()).toBe(303);
  expect(go.headers().location).toBe(destination);
  expect(go.headers()["set-cookie"]).toBeUndefined();
  await page.reload();
  await expect(page.getByRole("link",{name:"Continue to Koha"})).toHaveAttribute("href","/api/auth/koha");
  expect((await request.get("/api/auth/koha?intent=reset",{maxRedirects:0})).headers().location).toMatch(/^\/login\?/);
 }finally{await db.siteEntry.delete({where:{id:entry.id}})}
});
