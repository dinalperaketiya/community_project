import {test,expect,request as requests} from "@playwright/test";
import {loadEnvConfig} from "@next/env";
import {randomUUID,randomBytes} from "node:crypto";
import sharp from "sharp";
import {db} from "../../lib/db";
import {hashPassword} from "../../lib/password";
import {readFileSync,mkdirSync} from "node:fs";
loadEnvConfig(process.cwd());
const origin=process.env.TEST_BASE_URL||"http://localhost:3002";
const prefix="m2-test-"+randomUUID().slice(0,8);
const password=randomBytes(24).toString("base64url");
const emails={SUPER_ADMIN:prefix+'-admin@example.invalid',LIBRARIAN:prefix+'-publisher@example.invalid',CONTENT_EDITOR:prefix+'-editor@example.invalid'};
const actors:string[]=[];const createdMedia:string[]=[];const createdPages:string[]=[];
const screenshotDir='.local/screenshots';
async function login(context:import('@playwright/test').APIRequestContext,role:keyof typeof emails='SUPER_ADMIN'){
 const response=await context.post('/api/auth/login',{headers:{origin},data:{email:emails[role],password}});expect(response.status()).toBe(200);
}
test.beforeAll(async()=>{mkdirSync(screenshotDir,{recursive:true});const passwordHash=await hashPassword(password);for(const role of Object.keys(emails) as (keyof typeof emails)[]){const u=await db.administrator.create({data:{name:'Milestone Test '+role,email:emails[role],passwordHash,role}});actors.push(u.id)}});
test.afterAll(async()=>{
 await db.aboutPage.deleteMany({where:{OR:[{id:{in:createdPages}},{slug:{startsWith:prefix}}]}});
 for(const id of createdMedia){const m=await db.media.findUnique({where:{id}});if(m){await db.media.delete({where:{id}});const {unlink}=await import('node:fs/promises');const {mediaRoot}=await import('../../lib/media');await unlink(mediaRoot()+'/'+m.filename).catch(()=>{})}}
 await db.administrator.deleteMany({where:{id:{in:actors}}});await db.$disconnect();
});
test('all existing routes, navigation and external search contracts remain functional',async({page,request})=>{
 const source=readFileSync('content/site.ts','utf8');const slugs=[...source.matchAll(/page\("([^"]+)"/g)].map(m=>m[1]);
 for(const path of ['/',...slugs.map(s=>'/'+s),'/account','/search?q=library']){const response=await request.get(path);expect(response.status(),path).toBe(200)}
 await page.goto('/');await expect(page.getByRole('link',{name:'Login'})).toBeVisible();
 await page.getByRole('button',{name:'About',exact:true}).click();await expect(page.getByRole('link',{name:'History',exact:true})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('link',{name:'History',exact:true})).toBeHidden();
 await expect(page.locator('.search-form')).toHaveAttribute('action',/opac.lib.sab.ac.lk/);
 await page.getByRole('button',{name:'E-Repository',exact:true}).click();await expect(page.locator('.search-form')).toHaveAttribute('action',/repo.lib.sab.ac.lk/);
});
test('anonymous administration and cross-origin writes are blocked',async({page,request})=>{
 await page.goto('/admin');await expect(page).toHaveURL(/\/login$/);
 for(const endpoint of ['pages','media','sources','audit','users','me']){expect((await request.get('/api/admin/'+endpoint)).status()).toBe(401)}
 expect((await request.post('/api/admin/pages',{headers:{origin},data:{}})).status()).toBe(401);
 expect((await request.post('/api/auth/login',{headers:{origin:'https://untrusted.example'},data:{email:emails.SUPER_ADMIN,password}})).status()).toBe(403);
 await page.screenshot({path:screenshotDir+'/admin-login-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.reload();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:screenshotDir+'/admin-login-mobile.png',fullPage:true});
});
test('editor and publisher roles are enforced server-side',async()=>{
 const editor=await requests.newContext({baseURL:origin});await login(editor,'CONTENT_EDITOR');
 expect((await editor.get('/api/admin/users')).status()).toBe(403);expect((await editor.get('/api/admin/audit')).status()).toBe(403);
 const p=await db.aboutPage.findUniqueOrThrow({where:{slug:'about'}});
 for(const action of ['publish','unpublish','restore'])expect((await editor.post(`/api/admin/pages/${p.id}/${action}`,{headers:{origin},data:{version:p.version}})).status()).toBe(403);
 expect((await editor.delete('/api/admin/pages/'+p.id,{headers:{origin},data:{version:p.version,confirm:'about'}})).status()).toBe(403);
 const publisher=await requests.newContext({baseURL:origin});await login(publisher,'LIBRARIAN');expect((await publisher.get('/api/admin/users')).status()).toBe(403);expect((await publisher.get('/api/admin/audit')).status()).toBe(200);
 await editor.dispose();await publisher.dispose();
});
test('create, validate, preview, publish, edit, restore, order, unpublish and delete a page',async({page,request})=>{
 await page.goto('/admin/login');await page.getByLabel('Username, university ID or email').fill(emails.SUPER_ADMIN);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in to dashboard'}).click();await expect(page).toHaveURL(/\/admin$/);
 await page.screenshot({path:screenshotDir+'/dashboard-desktop.png',fullPage:true});
 await page.getByRole('link',{name:'About pages',exact:true}).click();await page.getByRole('link',{name:'Create page'}).click();
 await page.getByLabel('Page address').fill(prefix);await page.getByLabel('Title',{exact:true}).fill('A tested library page');await page.getByLabel('Intro',{exact:true}).fill('Published through the real dashboard.');await page.getByLabel('Navigation label').fill('Test navigation');
 await page.getByRole('button',{name:'Add section',exact:true}).click();await page.getByLabel('Description',{exact:true}).fill('Draft content version one');
 await page.getByRole('button',{name:'Preview draft',exact:true}).click();await expect(page.getByText('Draft content version one',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Continue editing'}).click();
 await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page).toHaveURL(/\/admin\/pages\/[a-f0-9-]{36}$/);const id=page.url().split('/').pop()!;createdPages.push(id);
 await expect(page.getByRole('button',{name:'Publish',exact:true})).toBeEnabled();expect((await request.get('/'+prefix)).status()).toBe(404);
 const detail=await page.request.get('/api/admin/pages/'+id);const original=await detail.json();
 expect((await page.request.put('/api/admin/pages/'+id,{headers:{origin},data:{slug:prefix,version:original.version,document:{...original.document,sourceUrls:['javascript:alert(1)']}}})).status()).toBe(422);
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Publish',exact:true}).click();await expect(page.getByRole('status')).toContainText('Page published');expect(await (await request.get('/'+prefix)).text()).toContain('Draft content version one');
 await page.getByLabel('Description',{exact:true}).fill('Draft content version two',{timeout:10000});await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.getByRole('status')).toContainText('Draft saved');expect(await (await request.get('/'+prefix)).text()).not.toContain('Draft content version two');
 const latest=await (await page.request.get('/api/admin/pages/'+id)).json();expect(latest.revisions.length).toBe(2);
 expect((await page.request.put('/api/admin/pages/'+id,{headers:{origin},data:{slug:prefix,version:original.version,document:original.document}})).status()).toBe(409);
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Publish',exact:true}).click();await expect(page.getByRole('status')).toContainText('Page published');expect(await (await request.get('/'+prefix)).text()).toContain('Draft content version two');expect(await (await request.get('/')).text()).toContain('Test navigation');
 let current=await (await page.request.get('/api/admin/pages/'+id)).json();expect((await page.request.post(`/api/admin/pages/${id}/restore`,{headers:{origin},data:{version:current.version,revisionId:original.draftRevisionId}})).status()).toBe(200);
 current=await (await page.request.get('/api/admin/pages/'+id)).json();expect(current.document.sections[0].body).toBe('Draft content version one');expect(current.publishedRevisionId).not.toBe(current.draftRevisionId);
 await page.reload();await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:screenshotDir+'/editor-mobile.png',fullPage:true});await page.setViewportSize({width:1280,height:900});
 await page.getByLabel('Navigation order').fill('0');await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.getByRole('status')).toContainText('Draft saved');
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Publish',exact:true}).click();await expect(page.getByRole('status')).toContainText('Page published');
 const publicPage=await page.context().newPage();await publicPage.goto('/'+prefix);await expect(publicPage.getByText('Draft content version one',{exact:true})).toBeVisible();await publicPage.close();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Unpublish page',exact:true}).click();await expect(page.getByRole('status')).toContainText('Page unpublished');expect((await request.get('/'+prefix)).status()).toBe(404);
 page.once('dialog',d=>d.accept(prefix));await page.getByRole('button',{name:'Delete page',exact:true}).click();await expect(page).toHaveURL(/\/admin\/pages$/);expect(await db.aboutPage.findUnique({where:{id}})).toBeNull();
 const cookies=await page.context().cookies();const session=cookies.find(c=>c.name==='susl_admin_session');expect(session?.httpOnly).toBe(true);expect(session?.sameSite).toBe('Strict');
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await expect(page).toHaveURL(/\/login$/);expect((await page.request.get('/api/admin/pages')).status()).toBe(401);
});
test('media validation, permissions, publication visibility and deletion protection',async({request})=>{
 const admin=await requests.newContext({baseURL:origin});await login(admin);
 const common={alt:'Test authorized image',rights:'Created for automated testing',sourceUrl:''};
 for(const file of [{name:'unsafe.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')},{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not an image')},{name:'large.png',mimeType:'image/png',buffer:Buffer.alloc(5*1024*1024+1)}])expect((await admin.post('/api/admin/media',{headers:{origin},multipart:{...common,file}})).status()).toBe(422);
 const buffer=await sharp({create:{width:20,height:20,channels:3,background:'#67052a'}}).png().toBuffer();
 const upload=await admin.post('/api/admin/media',{headers:{origin},multipart:{...common,file:{name:'test.png',mimeType:'image/png',buffer}}});expect(upload.status()).toBe(200);const media=await upload.json();createdMedia.push(media.id);expect(media.mimeType).toBe('image/webp');expect((await request.get('/media/'+media.id)).status()).toBe(404);expect((await admin.get('/media/'+media.id)).status()).toBe(200);
 const input={slug:prefix+'-media',version:0,document:{title:'Media test',intro:'Test',navLabel:'Media test',navOrder:99,seoTitle:'',seoDescription:'',sourceUrls:[],reviewNotes:'',sections:[{kind:'text',title:'Image',body:'Published image',imageId:media.id}]}};
 const created=await (await admin.post('/api/admin/pages',{headers:{origin},data:input})).json();createdPages.push(created.id);
 expect((await admin.post(`/api/admin/pages/${created.id}/publish`,{headers:{origin},data:{version:created.version}})).status()).toBe(200);expect((await request.get('/media/'+media.id)).status()).toBe(200);
 expect((await admin.delete('/api/admin/media/'+media.id,{headers:{origin},data:{confirm:'DELETE'}})).status()).toBe(409);
 expect((await admin.delete('/api/admin/pages/'+created.id,{headers:{origin},data:{version:created.version+1,confirm:'wrong'}})).status()).toBe(422);
 expect((await admin.delete('/api/admin/pages/'+created.id,{headers:{origin},data:{version:created.version+1,confirm:input.slug}})).status()).toBe(200);expect((await request.get('/media/'+media.id)).status()).toBe(404);
 expect((await admin.delete('/api/admin/media/'+media.id,{headers:{origin},data:{confirm:'DELETE'}})).status()).toBe(200);await admin.dispose();
});
test('all About layouts fit desktop and mobile widths',async({page})=>{
 for(const width of [1440,390]){await page.setViewportSize({width,height:900});for(const slug of ['about','vision-mission','librarian','branches','history','staff','opening-hours','location']){await page.goto('/'+slug);await expect(page.locator('h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),slug+' '+width).toBe(true);await page.screenshot({path:`${screenshotDir}/${slug}-${width}.png`,fullPage:true})}}
});
test('login limits repeated invalid attempts without revealing account existence',async({request})=>{
 for(let i=0;i<6;i++){const result=await request.post('/api/auth/login',{headers:{origin},data:{email:prefix+'-unknown@example.invalid',password:'incorrect password'}});expect(result.status()).toBe(i<5?401:429)}
});

test('administrator account changes revoke sessions and audits record mutations',async()=>{
 const admin=await requests.newContext({baseURL:origin});await login(admin);
 const newPassword=randomBytes(24).toString('base64url');
 const email=prefix+'-managed@example.invalid';
 const created=await admin.post('/api/admin/users',{headers:{origin},data:{name:'Managed test account',email,password:newPassword,role:'CONTENT_EDITOR'}});expect(created.status()).toBe(405);const {id}=await db.administrator.create({data:{name:'Managed test account',email,passwordHash:await hashPassword(newPassword),role:'CONTENT_EDITOR'}});actors.push(id);
 const editor=await requests.newContext({baseURL:origin});expect((await editor.post('/api/auth/login',{headers:{origin},data:{email,password:newPassword}})).status()).toBe(200);
 expect((await editor.get('/api/admin/pages')).status()).toBe(200);
 expect((await admin.put('/api/admin/users/'+id,{headers:{origin},data:{role:'CONTENT_EDITOR',active:false}})).status()).toBe(200);
 expect((await editor.get('/api/admin/pages')).status()).toBe(401);
 expect((await editor.post('/api/auth/login',{headers:{origin},data:{email,password:newPassword}})).status()).toBe(401);
 const me=await (await admin.get('/api/admin/me')).json();expect((await admin.put('/api/admin/users/'+me.id,{headers:{origin},data:{role:'CONTENT_EDITOR',active:false}})).status()).toBe(422);
 const audit=await (await admin.get('/api/admin/audit')).json();expect(audit.some((r:{action:string;entityId:string})=>r.action==='UPDATE_ADMINISTRATOR'&&r.entityId===id)).toBe(true);
 await db.session.updateMany({where:{administratorId:me.id},data:{expiresAt:new Date(Date.now()-1000)}});expect((await admin.get('/api/admin/pages')).status()).toBe(401);
 await admin.dispose();await editor.dispose();
});
