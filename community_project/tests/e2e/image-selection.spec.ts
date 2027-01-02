import {test,expect} from '@playwright/test';
import {loadEnvConfig} from '@next/env';
import {randomBytes} from 'node:crypto';
import {unlink} from 'node:fs/promises';
import sharp from 'sharp';
import {db} from '../../lib/db';
import {hashPassword} from '../../lib/password';
import {mediaRoot} from '../../lib/media';
loadEnvConfig(process.cwd());
const origin=process.env.TEST_BASE_URL||'http://localhost:3002';
test('upload inline, preview, persist and publish old/new image choices on desktop and mobile',async({page,request})=>{
 const suffix=randomBytes(6).toString('hex');const email='image-test-'+suffix+'@example.invalid';const password=randomBytes(24).toString('base64url');let pageId='';let newImage='';
 const user=await db.administrator.create({data:{email,name:'Image selection test',role:'SUPER_ADMIN',passwordHash:await hashPassword(password)}});
 try{
  const original=await db.media.findFirstOrThrow({where:{mimeType:{startsWith:'image/'},sourceUrl:{startsWith:'https://www.sab.ac.lk/'}}});
  expect((await page.request.post('/api/auth/login',{headers:{origin},data:{email,password}})).status()).toBe(200);
  const created=await page.request.post('/api/admin/pages',{headers:{origin},data:{slug:'image-choice-'+suffix,version:0,document:{title:'Image choice test',intro:'Test image switching',navLabel:'Image test',navOrder:99,seoTitle:'',seoDescription:'',sourceUrls:[],reviewNotes:'',sections:[{kind:'text',title:'Selected picture',body:'Image switching test',imageId:original.id}]}}});expect(created.status()).toBe(200);pageId=(await created.json()).id;
  await page.goto('/admin/pages/'+pageId);await expect(page.getByRole('radio',{name:'Use old system image',exact:true})).toBeChecked();
  await page.getByText('Upload a new image here',{exact:true}).click();await page.getByLabel('New image file').setInputFiles({name:'invalid.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});await page.getByRole('button',{name:'Upload and use new image'}).click();await expect(page.locator('.image-picker [role=alert]')).toContainText('JPEG, PNG or WebP');
  const buffer=await sharp({create:{width:60,height:40,channels:3,background:'#741a32'}}).png().toBuffer();
  await page.getByLabel('New image file').setInputFiles({name:'new-image.png',mimeType:'image/png',buffer});await page.getByLabel('New image alternative text').fill('New replacement image '+suffix);await page.getByLabel('New image usage permission').fill('Created for automated image tests');await page.getByRole('button',{name:'Upload and use new image'}).click();await expect(page.getByRole('radio',{name:'Use new image',exact:true})).toBeChecked();
  newImage=await page.getByLabel('Replacement image',{exact:true}).inputValue();expect((await request.get('/media/'+newImage)).status()).toBe(404);
  await page.getByRole('button',{name:'Preview draft',exact:true}).click();await expect(page.locator('.preview-panel .about-feature-image')).toHaveAttribute('src','/media/'+newImage);await page.getByRole('button',{name:'Continue editing'}).click();
  await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.locator('.admin-alert.success').first()).toContainText('Draft saved');await page.reload();await expect(page.getByRole('radio',{name:'Use new image',exact:true})).toBeChecked();await expect(page.getByLabel('Old system image',{exact:true})).toHaveValue(original.id);
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Publish',exact:true}).click();await expect(page.locator('.admin-alert.success').first()).toContainText('Page published');expect((await request.get('/media/'+newImage)).status()).toBe(200);
  const publicPage=await page.context().newPage();await publicPage.goto('/image-choice-'+suffix);await expect(publicPage.locator('.about-feature-image')).toHaveAttribute('src','/media/'+newImage);await publicPage.close();
  await page.getByRole('radio',{name:'Use old system image',exact:true}).check();await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.locator('.admin-alert.success').first()).toContainText('Draft saved');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Publish',exact:true}).click();await expect(page.locator('.admin-alert.success').first()).toContainText('Page published');expect((await request.get('/media/'+newImage)).status()).toBe(404);
  await page.reload();await expect(page.getByRole('radio',{name:'Use old system image',exact:true})).toBeChecked();await expect(page.getByLabel('Replacement image',{exact:true})).toHaveValue(newImage);
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'.local/screenshots/image-picker-mobile.png',fullPage:true});
  await page.getByRole('radio',{name:'Use new image',exact:true}).check();await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.locator('.admin-alert.success').first()).toContainText('Draft saved');const saved=await (await page.request.get('/api/admin/pages/'+pageId)).json();expect(saved.document.sections[0]).toMatchObject({imageId:newImage,originalImageId:original.id,uploadedImageId:newImage});
 }finally{
  if(pageId)await db.aboutPage.deleteMany({where:{id:pageId}});if(newImage){const media=await db.media.findUnique({where:{id:newImage}});if(media){await db.media.delete({where:{id:newImage}});await unlink(mediaRoot()+'/'+media.filename).catch(()=>{})}}
  await db.administrator.delete({where:{id:user.id}});await db.$disconnect();
 }
});
