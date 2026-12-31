import {test,expect,request as requests,type APIRequestContext} from "@playwright/test";
import {loadEnvConfig} from "@next/env";
import {randomBytes,randomUUID} from "node:crypto";
import {unlink} from "node:fs/promises";
import path from "node:path";
import {PDFDocument} from "pdf-lib";
import sharp from "sharp";
import {db} from "../../lib/db";
import {hashPassword} from "../../lib/password";
import {mediaRoot} from "../../lib/media";
import {templates} from "../../lib/site/defaults";
import {migrationRecords} from "../../content/site-migration";
import type {SiteSettings} from "../../lib/site/schema";

loadEnvConfig(process.cwd());
test.use({actionTimeout:15000});
const origin = process.env.TEST_BASE_URL||"http://localhost:3002";
const id = "m4-"+randomUUID().slice(0,8);
const password = randomBytes(24).toString("base64url");
const email = (role:string)=>id+"-"+role.toLowerCase()+"@example.invalid";
const mediaIds:string[] = [];
const revisions:string[] = [];
const date = "2026-01-15";
let previousSettings:{id:string;version:number;draftRevisionId:string|null;publishedRevisionId:string|null}|undefined;

async function login(context:APIRequestContext,role:string) {
 const response = await context.post("/api/auth/login",{headers:{origin},data:{email:email(role),password}});
 expect(response.status()).toBe(200);
}
async function admin(role:string) {
 const context=await requests.newContext({baseURL:origin,extraHTTPHeaders:{origin}});
 await login(context,role);
 return context;
}
async function save(context:APIRequestContext,kind:string,key:string,data:unknown,existing?:{id:string;version:number}) {
 const url="/api/admin/site/"+kind+(existing?"/"+existing.id:"");
 const response=await context[existing?"put":"post"](url,{data:{key,data,version:existing?.version||0}});
 expect(response.status(),await response.text()).toBe(200);
 const {id:record}=await response.json();
 const detail=await context.get("/api/admin/site/"+kind+"/"+record);
 expect(detail.status()).toBe(200);
 return detail.json() as Promise<{id:string;key:string;version:number;draftRevisionId:string;publishedRevisionId:string|null;draftRevision:{data:SiteSettings}}>;
}
async function action(context:APIRequestContext,kind:string,entry:{id:string;version:number},operation:string,status=200) {
 const response=await context.post("/api/admin/site/"+kind+"/"+entry.id+"/"+operation,{data:{version:entry.version}});
 expect(response.status(),await response.text()).toBe(status);
}
test.beforeAll(async()=>{
 const passwordHash=await hashPassword(password);
 for (const role of ["SUPER_ADMIN","LIBRARIAN","CONTENT_EDITOR"] as const) await db.administrator.create({data:{name:"Milestone 4 "+role,email:email(role),passwordHash,role}});
});
test.afterAll(async()=>{
 if (previousSettings) {
  const {id:settingsId,...state}=previousSettings;
  await db.siteEntry.update({where:{id:settingsId},data:state});
  await db.siteRevision.deleteMany({where:{id:{in:revisions}}});
 }
 await db.siteEntry.deleteMany({where:{key:{startsWith:id}}});
 await db.enquiry.deleteMany({where:{email:email("enquiry")}});
 for (const file of await db.media.findMany({where:{id:{in:mediaIds}}})) {
  await db.media.delete({where:{id:file.id}});
  await unlink(path.join(mediaRoot(),file.filename)).catch(()=>{});
 }
 const actors=await db.administrator.findMany({where:{email:{startsWith:id}},select:{id:true}});
 await db.auditLog.deleteMany({where:{actorId:{in:actors.map(actor=>actor.id)}}});
 await db.administrator.deleteMany({where:{id:{in:actors.map(actor=>actor.id)}}});
 await db.$disconnect();
});

test("all published pages, project archive and workshop dates render at mobile and desktop widths",async({page,request})=>{
 for (const record of migrationRecords) {
  if (record.kind!=="PAGE") continue;
  const response=await page.goto("/"+record.key);
  expect(response?.status(),record.key).toBe(200);
  await expect(page.getByRole("heading",{level:1})).toHaveText(record.data.title);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),record.key).toBe(true);
 }
 await page.setViewportSize({width:390,height:844});
 for (const slug of ["membership","training","news","contact","downloads","research"]) {
  await page.goto("/"+slug);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),slug).toBe(true);
 }
 await page.getByRole("button",{name:"Toggle navigation"}).click();
 await page.getByRole("button",{name:"Library Services"}).click();
 await expect(page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Digital Document Delivery"})).toBeVisible();
 await page.goto("/training");
 await expect(page.getByRole("heading",{name:"Past workshops and webinars"})).toBeVisible();
 await expect(page.getByRole("link",{name:"Register",exact:true})).toHaveCount(0);
 expect((await request.get("/news/human-library-05")).status()).toBe(200);
 expect((await request.get("/research/guides/literature-search")).status()).toBe(200);
});

test("editor and publisher roles, public draft protection, PDF publication and record deletion",async({request})=>{
 expect((await request.get("/api/admin/site/PAGE")).status()).toBe(401);
 const editor=await admin("CONTENT_EDITOR");
 const publisher=await admin("LIBRARIAN");
 const administrator=await admin("SUPER_ADMIN");
 expect((await editor.get("/api/admin/site/SETTINGS")).status()).toBe(403);
 expect((await editor.get("/api/admin/site/inbox")).status()).toBe(403);
 expect((await publisher.get("/api/admin/site/SETTINGS")).status()).toBe(403);
 expect((await publisher.get("/api/admin/site/inbox")).status()).toBe(200);
 const pageKey=id+"-page";
 const saved=await save(editor,"PAGE",pageKey,{...templates.PAGE,title:"Test library policy",navLabel:"Test library policy",blocks:[{kind:"richText",title:"Draft body",visible:true,body:"<h6>Markup is rendered as text</h6>"}]});
 expect((await request.get("/"+pageKey)).status()).toBe(404);
 await action(editor,"PAGE",saved,"publish",403);
 await action(publisher,"PAGE",saved,"publish");
 const published=await request.get("/"+pageKey);
 expect(published.status()).toBe(200);
 expect(await published.text()).toContain("&lt;h6&gt;");
 const edited=await save(editor,"PAGE",pageKey,{...templates.PAGE,title:"Second draft only",navLabel:"Second draft only"}, {...saved,version:saved.version+1});
 expect(await (await request.get("/"+pageKey)).text()).not.toContain("Second draft only");
 await action(publisher,"PAGE",edited,"unpublish");
 expect((await request.get("/"+pageKey)).status()).toBe(404);

 const pdf=await PDFDocument.create();pdf.addPage();
 const upload=await administrator.post("/api/admin/media",{multipart:{file:{name:"m4-form.pdf",mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())},alt:"Milestone 4 test form",sourceUrl:"",rights:"Test document created for local verification."}});
 expect(upload.status()).toBe(200);
 const uploaded=await upload.json();mediaIds.push(uploaded.id);
 const formKey=id+"-form";
 const form=await save(editor,"FORM",formKey,{...templates.FORM,title:"Milestone 4 test form",category:"Test",mediaId:uploaded.id});
 expect((await request.get("/media/"+uploaded.id)).status()).toBe(404);
 await action(publisher,"FORM",form,"publish");
 expect((await request.get("/media/"+uploaded.id)).headers()["content-type"]).toMatch(/^application\/pdf/);
 expect(await (await request.get("/downloads")).text()).toContain("Milestone 4 test form");
 const deleted=await publisher.delete("/api/admin/site/FORM/"+form.id,{data:{version:form.version+1,confirm:"DELETE"}});
 expect(deleted.status()).toBe(200);
 expect((await request.get("/media/"+uploaded.id)).status()).toBe(404);
 await editor.dispose();await publisher.dispose();await administrator.dispose();
});

test("article, guide and FAQ publishing and expired registration",async({request})=>{
 const publisher=await admin("LIBRARIAN");
 const article=await save(publisher,"ARTICLE",id+"-news",{...templates.ARTICLE,title:"Milestone 4 article",category:"Library news",section:"news",department:"Library",publicationDate:date,featured:true,seoTitle:"Milestone 4 SEO title"});
 expect((await request.get("/news/"+article.key)).status()).toBe(404);
 await action(publisher,"ARTICLE",article,"publish");
 const published=await request.get("/news/"+article.key);
 expect(published.status()).toBe(200);
 expect(await published.text()).toContain("Milestone 4 SEO title");
 expect(await (await request.get("/")).text()).toContain("Milestone 4 article");
 const guide=await save(publisher,"GUIDE",id+"-guide",{...templates.GUIDE,title:"Milestone 4 guide",category:"Research"});
 await action(publisher,"GUIDE",guide,"publish");
 expect((await request.get("/research/guides/"+guide.key)).status()).toBe(200);
 const event=await save(publisher,"EVENT",id+"-event",{...templates.EVENT,title:"Milestone 4 past workshop",date,category:"Workshop",registrationUrl:"https://example.org/old-registration",registrationDeadline:date});
 await action(publisher,"EVENT",event,"publish");
 const training=await (await request.get("/training")).text();
 expect(training).toContain("Milestone 4 past workshop");
 expect(training).not.toContain("old-registration");
 const faq=await save(publisher,"FAQ",id+"-faq",{...templates.FAQ,title:"Milestone 4 question",category:"Help",answer:"Milestone 4 FAQ answer"});
 await action(publisher,"FAQ",faq,"publish");
 expect(await (await request.get("/faq")).text()).toContain("Milestone 4 FAQ answer");
 await publisher.dispose();
});

test("public feedback, origin validation, hidden spam field, private inbox and internal note",async({page,request})=>{
 const payload={kind:"FEEDBACK",name:"Local test reader",email:email("enquiry"),faculty:"",category:"General enquiry",subject:id+" feedback",message:"This is a local feedback test message."};
 expect((await request.post("/api/enquiries",{data:payload,headers:{origin:"https://example.org"}})).status()).toBe(403);
 expect((await request.post("/api/enquiries",{data:{...payload,email:"bad-email"},headers:{origin}})).status()).toBe(422);
 expect((await request.post("/api/enquiries",{data:{...payload,website:"https://example.org"},headers:{origin}})).status()).toBe(201);
 expect(await db.enquiry.count({where:{email:payload.email}})).toBe(0);
 await page.goto("/feedback");
 const form=page.getByRole("form",{name:"Library feedback"});
 await form.getByLabel("Name",{exact:true}).fill(payload.name);
 await form.getByLabel("Email",{exact:true}).fill(payload.email);
 await form.getByLabel("Enquiry category").selectOption(payload.category);
 await form.getByLabel("Subject").fill(payload.subject);
 await form.getByLabel("Message",{exact:true}).fill(payload.message);
 await form.getByRole("button",{name:"Send message"}).click();
 await expect(form.getByRole("status")).toContainText("Your message was sent");
 const entry=await db.enquiry.findFirstOrThrow({where:{email:payload.email}});
 expect((await request.get("/api/admin/site/inbox/"+entry.id)).status()).toBe(401);
 await login(page.request,"SUPER_ADMIN");
 await page.goto("/admin/site-inbox");
 await page.getByRole("button",{name:payload.subject}).click();
 await page.getByRole("combobox",{name:/^Status/}).selectOption("IN_PROGRESS");
 await page.getByLabel("Add internal note").fill("Internal test note");
 await page.getByRole("button",{name:"Save enquiry"}).click();
 await expect(page.getByRole("status")).toContainText("Enquiry updated");
 expect((await db.enquiry.findUniqueOrThrow({where:{id:entry.id},include:{notes:true}})).notes[0].body).toBe("Internal test note");
 expect(await (await request.get("/feedback")).text()).not.toContain(payload.email);
});

test("published global settings update homepage content and navigation without a rebuild",async({page,request})=>{
 const administrator=await admin("SUPER_ADMIN");
 previousSettings=await db.siteEntry.findUniqueOrThrow({where:{kind_key:{kind:"SETTINGS",key:"website"}},select:{id:true,version:true,draftRevisionId:true,publishedRevisionId:true}});
 const result=await administrator.get("/api/admin/site/SETTINGS/"+previousSettings.id);
 const current=(await result.json()).draftRevision.data as SiteSettings;
 const changed={...current,banners:current.banners.map((banner,i)=>i?banner:{...banner,title:"Milestone 4 local hero"}),navigation:[...current.navigation,{label:"Milestone 4 menu",source:"manual",items:[{label:"Library feedback",href:"/feedback"}]}],
  announcements:[...current.announcements,{kind:"notice",title:"Private homepage block",body:"Private homepage block marker",visible:false}],
  reviewNotes:"Private website review marker",
 };
 try {
  const draft=await save(administrator,"SETTINGS","website",changed,previousSettings);
  revisions.push(draft.draftRevisionId);
  expect(await (await request.get("/")).text()).not.toContain("Milestone 4 local hero");
  await action(administrator,"SETTINGS",draft,"publish");
  const html = await (await request.get("/")).text();
  expect(html).not.toContain("Private homepage block marker");
  expect(html).not.toContain("Private website review marker");
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toContainText("Milestone 4 local hero");
  await page.getByRole("button",{name:"Milestone 4 menu"}).click();
  await expect(page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Library feedback"})).toBeVisible();
 } finally {
  const {id:settingsId,...state}=previousSettings;
  await db.siteEntry.update({where:{id:settingsId},data:state});
  await db.siteRevision.deleteMany({where:{id:{in:revisions}}});
  previousSettings=undefined;
  await administrator.dispose();
 }
});

test("dashboard opens the correct section, and the block editor previews and publishes a page",async({page,request})=>{
 await login(page.request,"SUPER_ADMIN");
 await page.goto("/admin");
 const flow=page.getByLabel("Library website content flow");
 await expect(flow.getByRole("heading",{name:"About the Library"})).toBeVisible();
 await expect(flow.getByRole("heading",{name:"Library Services"})).toBeVisible();
 await flow.getByRole("link",{name:"Service pages",exact:true}).click();
 await page.getByRole("button",{name:"Create record"}).click();
 await page.getByLabel("URL slug").fill(id+"-blocks");
 await page.getByLabel("Title",{exact:true}).fill("Milestone 4 block editor");
 await page.getByLabel("Navigation label",{exact:true}).fill("Milestone 4 block editor");
 await page.getByLabel("Block type").selectOption("richText");
 await page.getByRole("button",{name:"Add block",exact:true}).click();
 await page.getByText("Text · Rich text",{exact:true}).click();
 await page.getByLabel("Content",{exact:true}).fill("A **formatted** paragraph.");
 await page.getByRole("button",{name:"Preview draft"}).click();
 await expect(page.locator(".preview-panel strong")).toHaveText("formatted");
 await page.getByRole("button",{name:"Continue editing"}).click();
 await page.getByRole("button",{name:"Save draft",exact:true}).click();
 await expect(page.getByRole("status")).toHaveText("Draft saved.");
 expect((await request.get("/"+id+"-blocks")).status()).toBe(404);
 await page.getByRole("button",{name:"Publish",exact:true}).click();
 await expect(page.getByRole("status")).toHaveText("Published.");
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.goto("/"+id+"-blocks");
 await expect(page.getByRole("heading",{level:1})).toHaveText("Milestone 4 block editor");
 await expect(page.getByText("formatted",{exact:true})).toBeVisible();
});

test("homepage highlight uploads persist, preview with blur, and can be hidden after publishing",async({page,request})=>{
 await login(page.request,"SUPER_ADMIN");
 previousSettings=await db.siteEntry.findUniqueOrThrow({where:{kind_key:{kind:"SETTINGS",key:"website"}},select:{id:true,version:true,draftRevisionId:true,publishedRevisionId:true}});
 const settingsId=previousSettings.id;
 const imageAlt="New homepage highlight test image";
 const title="Explore the library collections";
 const card=(name:string)=>page.locator("article.highlight").filter({has:page.getByRole("heading",{name,exact:true})});
 const editor=()=>page.getByRole("group",{name:"Highlights",exact:true}).locator(":scope > .array-row").first();
 async function openHomepage() {
  const homepage=page.getByText("Homepage",{exact:true});
  if (!(await editor().isVisible())) await homepage.click();
  return editor();
 }
 async function saveDraft() {
  await page.getByRole("button",{name:"Save draft",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  const saved=await db.siteEntry.findUniqueOrThrow({where:{id:settingsId},select:{draftRevisionId:true}});
  revisions.push(saved.draftRevisionId!);
 }
 try {
  await page.goto("/admin/site-settings");
  await page.getByRole("button",{name:/SUSL Library.*website/i}).click();
  const highlight=await openHomepage();
  const pixels=await sharp({create:{width:120,height:80,channels:3,background:"#741a32"}}).jpeg().toBuffer();
  await highlight.getByText("Upload a new image here",{exact:true}).click();
  await highlight.getByLabel("New image file").setInputFiles({name:"highlight.jpeg",mimeType:"image/jpeg",buffer:pixels});
  await highlight.getByLabel("New image alternative text").fill(imageAlt);
  await highlight.getByLabel("New image usage permission").fill("Created for the automated homepage image test.");
  const uploaded=page.waitForResponse(response=>response.url().endsWith("/api/admin/media")&&response.request().method()==="POST");
  await highlight.getByRole("button",{name:"Upload and use new image"}).click();
  const upload=await uploaded;
  expect(upload.ok()).toBe(true);
  const image=await upload.json() as {id:string};
  mediaIds.push(image.id);
  await expect(highlight.getByRole("radio",{name:"Use new image"})).toBeChecked();
  await highlight.getByRole("slider",{name:"Image blur"}).press("End");
  await page.getByRole("button",{name:"Preview draft"}).click();
  await expect(card(title).getByRole("img",{name:imageAlt})).toHaveCSS("filter","blur(20px)");
  expect((await request.get("/media/"+image.id)).status()).toBe(404);
  await page.getByRole("button",{name:"Continue editing"}).click();
  await saveDraft();
  await page.reload();
  await page.getByRole("button",{name:/SUSL Library.*website/i}).click();
  await expect((await openHomepage()).getByRole("radio",{name:"Use new image"})).toBeChecked();
  await page.getByRole("button",{name:"Publish",exact:true}).click();
  await expect(page.getByRole("status")).toHaveText("Published.");
  expect((await request.get("/media/"+image.id)).status()).toBe(200);

  const publicPage=await page.context().newPage();
  try {
   await publicPage.setViewportSize({width:390,height:844});
   await publicPage.goto("/");
   const photo=publicPage.locator("article.highlight").filter({has:publicPage.getByRole("heading",{name:title})}).getByRole("img",{name:imageAlt});
   await expect(photo).toBeVisible();
   await expect(photo).toHaveCSS("filter","blur(20px)");
   await photo.scrollIntoViewIfNeeded();
   await expect.poll(()=>photo.evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

   await (await openHomepage()).getByRole("checkbox",{name:"Show image on website"}).uncheck();
   await saveDraft();
   await page.getByRole("button",{name:"Publish",exact:true}).click();
   await expect(page.getByRole("status")).toHaveText("Published.");
   await publicPage.reload();
   await expect(photo).toHaveCount(0);
   await expect(publicPage.getByRole("heading",{name:title,exact:true})).toBeVisible();
   expect((await request.get("/media/"+image.id)).status()).toBe(404);
  } finally {
   await publicPage.close();
  }
 } finally {
  const {id:settingsId,...state}=previousSettings;
  await db.siteEntry.update({where:{id:settingsId},data:state});
  await db.siteRevision.deleteMany({where:{id:{in:revisions}}});
  previousSettings=undefined;
 }
});
