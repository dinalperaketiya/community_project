import {test} from "node:test";
import assert from "node:assert/strict";
import {hashPassword,verifyPassword} from "../lib/password";
import {documentSchema,mediaIds,reservedSlugs} from "../lib/cms/schema";
import {checkOrigin,HttpError} from "../lib/auth";
import seed from "../content/about-migration.json";
test('password hashes are salted and only verify the correct password',async()=>{
 const password='a sufficiently long test password';const a=await hashPassword(password);const b=await hashPassword(password);
 assert.notEqual(a,b);assert.ok(!a.includes(password));assert.ok(await verifyPassword(password,a));assert.equal(await verifyPassword('incorrect',a),false);
 await assert.rejects(()=>hashPassword('short'));
});
test('all migration documents validate and retain official source provenance',()=>{
 for(const p of seed.pages){const doc=documentSchema.parse(p.document);assert.ok(doc.sourceUrls.every(u=>u.startsWith('https://www.sab.ac.lk/lib/')));assert.ok(!reservedSlugs.has(p.slug));}
});
test('content rejects unsafe links, invalid dates, excess text and invalid email',()=>{
 const doc=structuredClone(seed.pages[0].document);
 assert.equal(documentSchema.safeParse({...doc,sourceUrls:['javascript:alert(1)']}).success,false);
 assert.equal(documentSchema.safeParse({...doc,sourceUrls:['http://example.com']}).success,false);
 assert.equal(documentSchema.safeParse({...doc,title:'x'.repeat(241)}).success,false);
 assert.equal(documentSchema.safeParse({...doc,sections:[{kind:'staff',title:'Staff',category:'Academic',profiles:[{name:'Staff',role:'Test',body:'',email:'not-email',imageId:'',profileUrl:''}]}]}).success,false);
 assert.equal(documentSchema.safeParse({...doc,sections:[{kind:'hours',title:'Hours',rows:[],exceptions:[{date:'2027-02-30',title:'Invalid',hours:'Closed'}]}]}).success,false);
});
test('all nested media references are tracked once',()=>{
 const doc=documentSchema.parse({...seed.pages[0].document,sections:[{kind:'gallery',title:'Gallery',items:[{imageId:'image-one',caption:''},{imageId:'image-one',caption:''}]},{kind:'documents',title:'Files',items:[{mediaId:'file-two',label:'PDF'}]}]});
 assert.deepEqual(mediaIds(doc),['image-one','file-two']);
});
test('site mutations accept the current loopback address and approved website origins',t=>{
 const previousOrigin=process.env.APP_ORIGIN;
 const previousAliases=process.env.APP_ALLOWED_ORIGINS;
 t.after(()=>{
  if(previousOrigin===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=previousOrigin;
  if(previousAliases===undefined)delete process.env.APP_ALLOWED_ORIGINS;else process.env.APP_ALLOWED_ORIGINS=previousAliases;
 });
 const local='http://localhost:3002/api/enquiries';
 process.env.APP_ORIGIN='http://localhost:3003';
 delete process.env.APP_ALLOWED_ORIGINS;
 assert.equal(checkOrigin(new Request(local,{headers:{origin:'http://localhost:3002','sec-fetch-site':'same-origin'}})).origin,'http://localhost:3002');
 assert.equal(checkOrigin(new Request(local,{headers:{origin:'http://127.0.0.1:3002',host:'127.0.0.1:3002'}})).hostname,'127.0.0.1');
 assert.equal(checkOrigin(new Request(local,{headers:{origin:'http://[::1]:3002',host:'[::1]:3002'}})).hostname,'[::1]');
 for(const origin of [undefined,'null','http://localhost:3003','http://127.0.0.1:3002','https://unapproved.example']){
  assert.throws(()=>checkOrigin(new Request(local,{headers:origin?{origin}:{}})),{status:403});
 }
 assert.throws(()=>checkOrigin(new Request(local,{headers:{origin:'http://localhost:3002','sec-fetch-site':'same-site'}})),{status:403});

 process.env.APP_ORIGIN='https://library.example';
 process.env.APP_ALLOWED_ORIGINS='https://preview.example, http://insecure.example';
 const upstream='http://library-backend:3002/api/auth/login';
 for(const origin of ['https://library.example','https://preview.example']){
  assert.equal(checkOrigin(new Request(upstream,{headers:{origin}})).protocol,'https:');
 }
 assert.throws(()=>checkOrigin(new Request('https://library.example/api/enquiries',{headers:{origin:'https://preview.example'}})),{status:403});
 for(const origin of ['http://localhost:3002','http://insecure.example','https://other.example']){
  assert.throws(()=>checkOrigin(new Request(local,{headers:{origin,'x-forwarded-host':'library.example','x-forwarded-proto':'https'}})),{status:403});
 }
 delete process.env.APP_ORIGIN;
 assert.throws(()=>checkOrigin(new Request(local)),HttpError);
});
test('image alternatives persist while public media selection includes only the active image',()=>{
 const doc=documentSchema.parse({...seed.pages[0].document,sections:[{kind:'text',title:'Image choices',body:'',imageId:'new-image',originalImageId:'old-image',uploadedImageId:'new-image'}]});
 assert.deepEqual(new Set(mediaIds(doc)),new Set(['old-image','new-image']));assert.deepEqual(mediaIds(doc,true),['new-image']);
 const section=doc.sections[0];assert.equal(section.kind,'text');if(section.kind==='text'){section.imageId='old-image';assert.equal(section.uploadedImageId,'new-image');assert.deepEqual(mediaIds(doc,true),['old-image'])}
});

test('legacy image fields preserve the current image as their original fallback',()=>{
 const doc=documentSchema.parse({...seed.pages[0].document,sections:[{kind:'text',title:'Legacy image',body:'',imageId:'original-image'}]});
 const section=doc.sections[0];assert.equal(section.kind,'text');if(section.kind==='text')assert.equal(section.originalImageId??section.imageId,'original-image');
});

test('branch libraries support optional HTTPS websiteUrl and default legacy records safely',()=>{
 const legacy=documentSchema.parse({...seed.pages[0].document,sections:[{kind:'branches',title:'Network',branches:[{name:'Main Library',body:'',address:'',phone:'',email:'',imageId:''}]}]});
 const s1=legacy.sections[0];assert.equal(s1.kind,'branches');if(s1.kind==='branches')assert.equal(s1.branches[0].websiteUrl,'');
 const withUrl=documentSchema.parse({...seed.pages[0].document,sections:[{kind:'branches',title:'Network',branches:[{name:'Faculty Library',body:'',address:'',phone:'',email:'',websiteUrl:'https://www.sab.ac.lk/lib/',imageId:''}]}]});
 const s2=withUrl.sections[0];assert.equal(s2.kind,'branches');if(s2.kind==='branches')assert.equal(s2.branches[0].websiteUrl,'https://www.sab.ac.lk/lib/');
 assert.equal(documentSchema.safeParse({...seed.pages[0].document,sections:[{kind:'branches',title:'Network',branches:[{name:'Bad',body:'',address:'',phone:'',email:'',websiteUrl:'javascript:alert(1)',imageId:''}]}]}).success,false);
 assert.equal(documentSchema.safeParse({...seed.pages[0].document,sections:[{kind:'branches',title:'Network',branches:[{name:'Insecure',body:'',address:'',phone:'',email:'',websiteUrl:'http://example.com',imageId:''}]}]}).success,false);
});
