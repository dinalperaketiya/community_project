import {test,expect,request as requests} from '@playwright/test';
import {loadEnvConfig} from '@next/env';
import {randomUUID,randomBytes} from 'node:crypto';
import {unlink} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {PDFDocument,PDFName,PDFString} from 'pdf-lib';
import {db} from '../../lib/db';
import {hashPassword} from '../../lib/password';
import {mediaRoot} from '../../lib/media';

loadEnvConfig(process.cwd());
const origin=process.env.TEST_BASE_URL||'http://localhost:3002';
const prefix='m3-test-'+randomUUID().slice(0,8);
const password=randomBytes(24).toString('base64url');
const emails={SUPER_ADMIN:prefix+'-admin@example.invalid',CONTENT_EDITOR:prefix+'-editor@example.invalid',LIBRARIAN:prefix+'-pub@example.invalid'};
const actors:string[]=[];
const createdSubjects:string[]=[];
const createdPapers:string[]=[];
const createdAssets:string[]=[];
const createdMedia:string[]=[];
const createdEntries:string[]=[];
const createdImportFingerprints:string[]=[];
const screenshotDir='.local/screenshots';

async function makePdf(labelText:string){
 const doc=await PDFDocument.create();
 const page=doc.addPage([400,200]);
 page.drawText(labelText,{x:30,y:100});
 return Buffer.from(await doc.save());
}

async function login(ctx:import('@playwright/test').APIRequestContext,role:keyof typeof emails='SUPER_ADMIN'){
 const r=await ctx.post('/api/auth/login',{headers:{origin},data:{email:emails[role],password}});
 expect(r.status()).toBe(200);
}

test.beforeAll(async()=>{
 mkdirSync(screenshotDir,{recursive:true});
 const passwordHash=await hashPassword(password);
 for(const role of Object.keys(emails) as (keyof typeof emails)[]){
  const u=await db.administrator.create({data:{name:'M3 Test '+role,email:emails[role],passwordHash,role}});
  actors.push(u.id);
 }
});

test.afterAll(async()=>{
 await db.pastPaper.deleteMany({where:{id:{in:createdPapers}}});
 for(const id of createdAssets){
  const a=await db.paperAsset.findUnique({where:{id}});
  if(a){await db.paperAsset.delete({where:{id}}).catch(()=>{});await unlink(path.join(mediaRoot(),'papers',a.filename)).catch(()=>{})}
 }
 await db.subject.deleteMany({where:{id:{in:createdSubjects}}});
 if(createdImportFingerprints.length)await db.subjectImport.deleteMany({where:{fingerprint:{in:createdImportFingerprints}}});
 await db.resourceEntry.deleteMany({where:{id:{in:createdEntries}}});
 for(const id of createdMedia){
  const m=await db.media.findUnique({where:{id}});
  if(m){await db.media.delete({where:{id}}).catch(()=>{});await unlink(path.join(mediaRoot(),m.filename)).catch(()=>{})}
 }
 await db.administrator.deleteMany({where:{id:{in:actors}}});
 await db.$disconnect();
});

test('unauthorized resource and past-paper endpoints and cross-origin mutations are blocked',async({page,request})=>{
 await page.goto('/admin/resources-past-papers');
 await expect(page).toHaveURL(/\/login$/);
 for(const endpoint of ['taxonomy','papers','entries','faculties','subjects','imports','assets']){
  expect((await request.get('/api/resources/admin/'+endpoint)).status(),endpoint).toBe(401);
 }
 expect((await request.post('/api/resources/admin/papers',{headers:{origin},data:{}})).status()).toBe(401);

 const editor=await requests.newContext({baseURL:origin});
 await login(editor,'CONTENT_EDITOR');
 expect((await editor.get('/api/resources/admin/subjects')).status()).toBe(403);
 expect((await editor.get('/api/resources/admin/imports')).status()).toBe(403);
 expect((await editor.post('/api/resources/admin/faculties',{headers:{origin},data:{name:'X',slug:'x',order:99,archived:false}})).status()).toBe(403);
 expect((await editor.post('/api/resources/admin/subjects',{headers:{origin:'https://untrusted.example'},data:{}})).status()).toBe(403);
 await editor.dispose();
});

test('full admin past-paper workflow: subject creation, invalid/valid PDF, multiple sittings, publish, public search, preview, download, replace, archive and delete',async({page,request})=>{
 test.setTimeout(120000);
 const faculty=await db.faculty.findUniqueOrThrow({where:{slug:'computing'}});
 const semester=await db.semester.findUniqueOrThrow({where:{facultyId_number:{facultyId:faculty.id,number:1}}});
 const code='TST'+prefix.slice(-4).toUpperCase();
 const subjectName='Automated Test Algorithms '+prefix;
 const currentYear=new Date().getFullYear();

 await page.goto('/admin/login');
 await page.getByLabel('Username, university ID or email').fill(emails.SUPER_ADMIN);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in to dashboard'}).click();
 await expect(page).toHaveURL(/\/admin$/);

 // 1. Create and publish subject
 await page.getByRole('link',{name:'Subjects',exact:true}).click();
 await page.getByRole('button',{name:'Add subject'}).click();
 await page.getByLabel('Subject faculty').selectOption(faculty.id);
 await page.getByLabel('Subject semester').selectOption(semester.id);
 await page.getByLabel('Subject code').fill(code);
 await page.getByLabel('Subject name').fill(subjectName);
 await page.getByLabel('Subject status',{exact:true}).selectOption('PUBLISHED');
 await page.getByRole('button',{name:'Save record'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('Record saved');
 const subjectRow=await db.subject.findFirstOrThrow({where:{code,name:subjectName}});
 createdSubjects.push(subjectRow.id);

 // 2. Open Past Papers and test invalid file rejection + valid PDF upload + publish
 await page.getByRole('link',{name:'Past Papers',exact:true}).click();
 await page.getByRole('button',{name:'Add past paper'}).click();
 await page.getByLabel('Paper faculty').selectOption(faculty.id);
 await page.getByLabel('Paper semester').selectOption(semester.id);
 await page.getByLabel('Search paper subjects').fill(code);
 await page.getByLabel('Paper subject',{exact:true}).selectOption(subjectRow.id);
 await page.getByLabel('Paper examination year').selectOption(String(currentYear));
 await page.getByText('Optional details (academic year & notes)').click();
 await page.getByLabel('Paper academic year').fill('2026/2027');
 await page.getByLabel('Paper examination type').selectOption('Final');
 await page.getByLabel('Paper sitting').fill('Main sitting');
 await page.getByLabel('Paper visibility').selectOption('PUBLIC');
 await page.getByLabel('Paper publication status').selectOption('PUBLISHED');

 // Invalid non-PDF rejected
 await page.getByLabel('Past paper PDF').setInputFiles({name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});
 await page.getByLabel('Paper upload permission').fill('Authorized for automated Milestone 3 testing');
 await page.getByRole('button',{name:'Upload PDF'}).click();
 await expect(page.locator('.admin-alert.error')).toContainText('Choose a PDF');

 // Active-content JS PDF rejected server-side
 const jsPdf=await PDFDocument.create();jsPdf.addPage();
 jsPdf.catalog.set(PDFName.of('OpenAction'),jsPdf.context.obj({S:PDFName.of('JavaScript'),JS:PDFString.of('app.alert(1)')}));
 await page.getByLabel('Past paper PDF').setInputFiles({name:'active.pdf',mimeType:'application/pdf',buffer:Buffer.from(await jsPdf.save())});
 await page.getByRole('button',{name:'Upload PDF'}).click();
 await expect(page.locator('.admin-alert.error')).toContainText('active content');

 // Valid PDF upload
 const pdfBytes1=await makePdf(code+' Exam Paper v1');
 await page.getByLabel('Past paper PDF').setInputFiles({name:'paper-v1.pdf',mimeType:'application/pdf',buffer:pdfBytes1});
 await page.getByRole('button',{name:'Upload PDF'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('PDF validated and stored privately');

 const adminCtx=page.request;
 const assetsBefore=await (await adminCtx.get('/api/resources/admin/assets')).json();
 const asset1=assetsBefore[0].id;
 createdAssets.push(asset1);
 // Private while unsaved/unpublished for anonymous users
 expect((await request.get('/papers/files/'+asset1)).status()).toBe(404);

 // Admin preview iframe works
 await page.getByRole('button',{name:'Preview PDF'}).click();
 await expect(page.locator('iframe[title="Admin past paper preview"]')).toHaveAttribute('src','/papers/files/'+asset1);

 await page.getByRole('button',{name:'Save paper'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('Paper published');
 const papers=await (await adminCtx.get('/api/resources/admin/papers')).json();
 const paper1=papers.find((p:{draftRevision:{subjectId:string}})=>p.draftRevision.subjectId===subjectRow.id);
 expect(paper1).toBeTruthy();
 createdPapers.push(paper1.id);

 // 3. Verify duplicate same subject+year+examType+sitting is rejected (409)
 const dupResp=await adminCtx.post('/api/resources/admin/papers',{headers:{origin},data:{version:0,document:{subjectId:subjectRow.id,assetId:asset1,year:currentYear,academicYear:'',examType:'Final',sitting:'Main sitting',description:'',visibility:'PUBLIC'}}});
 expect(dupResp.status()).toBe(409);

 // Verify second paper for same subject & year with different examType ('Repeat') succeeds
 const repeatResp=await adminCtx.post('/api/resources/admin/papers',{headers:{origin},data:{version:0,document:{subjectId:subjectRow.id,assetId:asset1,year:currentYear,academicYear:'',examType:'Repeat',sitting:'Main sitting',description:'Repeat sitting paper',visibility:'PUBLIC'}}});
 expect(repeatResp.status()).toBe(200);
 const repeatCreated=await repeatResp.json();
 createdPapers.push(repeatCreated.id);
 expect((await adminCtx.post('/api/resources/admin/papers/'+repeatCreated.id+'/publish',{headers:{origin},data:{version:repeatCreated.version}})).status()).toBe(200);

 // 4. Public search, filter, preview & download on /past-papers
 const publicPage=await page.context().newPage();
 await publicPage.goto('/past-papers');
 await publicPage.getByLabel('Filter faculty').selectOption(faculty.id);
 await publicPage.getByLabel('Filter semester').selectOption(semester.id);
 await publicPage.getByLabel('Filter examination year').selectOption(String(currentYear));
 await publicPage.getByLabel('Search subjects').fill(code);
 await expect(publicPage.getByText(subjectName).first()).toBeVisible();
 await expect(publicPage.getByText('2 examination papers')).toBeVisible();

 // Check PDF preview modal & verify response headers allow same-origin iframe
 await publicPage.getByRole('button',{name:'Preview'}).first().click();
 const modal=publicPage.getByRole('dialog',{name:'Past paper PDF preview'});
 await expect(modal).toBeVisible();
 const pdfResp=await request.get('/papers/files/'+asset1);
 expect(pdfResp.status()).toBe(200);
 expect(pdfResp.headers()['content-type']).toBe('application/pdf');
 expect(pdfResp.headers()['x-frame-options']).toBe('SAMEORIGIN');
 const dlResp=await request.get('/papers/files/'+asset1+'?download=1');
 expect(dlResp.status()).toBe(200);
 expect(dlResp.headers()['content-disposition']).toContain('attachment');
 await publicPage.keyboard.press('Escape');
 await expect(modal).toBeHidden();

 // Empty state check
 await publicPage.getByLabel('Search subjects').fill(prefix+'-NO-SUCH-SUBJECT');
 await expect(publicPage.getByText('No papers match your search')).toBeVisible();
 await publicPage.getByRole('button',{name:'Reset filters'}).click();
 await publicPage.close();

 // 5. Replace PDF, archive & delete with confirmation
 const pdfBytes2=await makePdf(code+' Exam Paper v2');
 await page.getByLabel('Past paper PDF').setInputFiles({name:'paper-v2.pdf',mimeType:'application/pdf',buffer:pdfBytes2});
 await page.getByLabel('Paper upload permission').fill('Authorized replacement PDF for test');
 await page.getByRole('button',{name:'Upload replacement PDF'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('PDF validated');
 const assetsAfter=await (await adminCtx.get('/api/resources/admin/assets')).json();
 const asset2=assetsAfter[0].id;
 createdAssets.push(asset2);
 await page.getByLabel('Paper publication status').selectOption('PUBLISHED');
 await page.getByRole('button',{name:'Save paper'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('Paper published');
 expect((await request.get('/papers/files/'+asset2)).status()).toBe(200);

 // Archive hides from public & PDF endpoint
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Archive paper'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('Paper archive completed');
 // Remove repeat paper so asset1 is unreferenced once paper1 deleted
 const repeatDetail=await (await adminCtx.get('/api/resources/admin/papers/'+repeatCreated.id)).json();
 await adminCtx.delete('/api/resources/admin/papers/'+repeatCreated.id,{headers:{origin},data:{version:repeatDetail.version,confirm:'DELETE'}});

 // Delete paper1 with confirmation
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Delete paper'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('Paper delete completed');
 expect((await request.get('/papers/files/'+asset2)).status()).toBe(404);
 expect((await request.get('/papers/files/'+asset1)).status()).toBe(404);
});

test('idempotent CSV subject import, duplicate detection and bulk review protection',async({request})=>{
 const admin=await requests.newContext({baseURL:origin});
 await login(admin,'SUPER_ADMIN');
 const faculty=await db.faculty.findUniqueOrThrow({where:{slug:'geomatics'}});
 const semester=await db.semester.findUniqueOrThrow({where:{facultyId_number:{facultyId:faculty.id,number:2}}});
 const code='CSV'+prefix.slice(-4).toUpperCase();
 const src=`https://www.sab.ac.lk/geo/${prefix}`;
 const csv=`faculty,code,name,semester,department,programme,source_url,review_notes\ngeomatics,${code},"Geomatics CSV Test Subject",2,,,${src},\ngeomatics,,"Unassigned Missing Code Subject",,,,${src},"Needs manual review"\n`;
 const badCsvResp=await admin.post('/api/resources/admin/imports',{headers:{origin},data:{csv:'faculty,name\ngeomatics,Too,Many,Columns\n'}});
 expect(badCsvResp.status()).toBe(422);
 const first=await admin.post('/api/resources/admin/imports',{headers:{origin},data:{csv}});
 expect(first.status()).toBe(200);
 const firstBody=await first.json();
 expect(firstBody.rows).toBe(2);
 expect(firstBody.added).toBe(2);

 // Re-uploading same CSV is idempotent (0 new rows)
 const second=await admin.post('/api/resources/admin/imports',{headers:{origin},data:{csv}});
 expect((await second.json()).added).toBe(0);

 const rows=await db.subjectImport.findMany({where:{sourceUrl:src}});
 for(const r of rows)createdImportFingerprints.push(r.fingerprint);
 const readyRow=rows.find(r=>(r.proposed as {code:string}).code===code)!;
 const incompleteRow=rows.find(r=>!(r.proposed as {code:string}).code)!;

 // Incomplete row cannot be published without code & semester
 const badApprove=await admin.post('/api/resources/admin/imports/'+incompleteRow.id+'/approve',{headers:{origin},data:{publish:true,document:{facultyId:faculty.id,semesterId:null,unitId:null,code:'',name:'Unassigned Missing Code Subject',sourceUrls:[src],reviewNotes:'',order:0}}});
 expect(badApprove.status()).toBe(422);

 // Approving valid row creates subject once; matching identity on manual create rejects duplicate (409)
 const approve=await admin.post('/api/resources/admin/imports/'+readyRow.id+'/approve',{headers:{origin},data:{publish:true,document:{facultyId:faculty.id,semesterId:semester.id,unitId:null,code,name:'Geomatics CSV Test Subject',sourceUrls:[src],reviewNotes:'',order:0}}});
 expect(approve.status()).toBe(200);
 const created=await approve.json();
 createdSubjects.push(created.id);
 expect(created.duplicate).toBe(false);

 const dupSubject=await admin.post('/api/resources/admin/subjects',{headers:{origin},data:{facultyId:faculty.id,semesterId:semester.id,unitId:null,code,name:'Geomatics CSV Test Subject',sourceUrls:[src],reviewNotes:'',status:'PUBLISHED',order:0}});
 expect(dupSubject.status()).toBe(409);

 // Verify unauthorized access to approve-all, clear-selected and clear-all
 const editor=await requests.newContext({baseURL:origin});
 await login(editor,'CONTENT_EDITOR');
 expect((await editor.post('/api/resources/admin/imports/approve-all',{headers:{origin},data:{publish:false}})).status()).toBe(403);
 expect((await editor.post('/api/resources/admin/imports/clear-selected',{headers:{origin},data:{ids:['x'],confirm:'CLEAR'}})).status()).toBe(403);
 expect((await editor.post('/api/resources/admin/imports/clear-all',{headers:{origin},data:{csvOnly:true,confirm:'CLEAR'}})).status()).toBe(403);
 expect((await admin.post('/api/resources/admin/imports/approve-all',{headers:{origin:'https://untrusted.example'},data:{publish:false}})).status()).toBe(403);
 expect((await admin.post('/api/resources/admin/imports/clear-all',{headers:{origin},data:{csvOnly:true}})).status()).toBe(422);
 await editor.dispose();
 await admin.dispose();
});

test('CSV import UI approve all approves all valid rows and keeps incomplete rows in review',async({page})=>{
 const faculty=await db.faculty.findUniqueOrThrow({where:{slug:'geomatics'}});
 const codeA='ALL'+prefix.slice(-4).toUpperCase()+'A';
 const codeB='ALL'+prefix.slice(-4).toUpperCase()+'B';
 const codeC='ALL'+prefix.slice(-4).toUpperCase()+'C';
 const src=`https://www.sab.ac.lk/geo/all-${prefix}`;
 const csv1=`faculty,code,name,semester,department,programme,source_url,review_notes\ngeomatics,${codeA},"Batch Approve A",1,,,${src},\ngeomatics,${codeB},"Batch Approve B",2,,,${src},\ngeomatics,,"Missing Code C",1,,,${src},"Incomplete"\n`;
 const csv2=`faculty,code,name,semester,department,programme,source_url,review_notes\ngeomatics,${codeC},"Auto Approve C",3,,,${src},\ngeomatics,,"Missing Code D",2,,,${src},"Incomplete"\n`;

 const offFp='off-inc-'+prefix;
 createdImportFingerprints.push(offFp);
 await db.subjectImport.create({data:{fingerprint:offFp,batch:'Official test '+prefix,proposed:{facultySlug:'geomatics',code:'',name:'Official Incomplete '+prefix,semester:null,department:'',programme:'',sourceUrls:[src],reviewNotes:'Incomplete'},sourceUrl:src,findings:'Incomplete'}});

 await page.goto('/admin/login');
 await page.getByLabel('Username, university ID or email').fill(emails.SUPER_ADMIN);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in to dashboard'}).click();
 await expect(page).toHaveURL(/\/admin$/);

 await page.getByRole('link',{name:'Subjects',exact:true}).click();
 await page.getByRole('button',{name:'Import preview / CSV'}).click();

 // 1. Upload CSV and click "Approve all from CSV"
 await page.getByLabel('Publish approved subjects').check();
 await page.getByLabel('Subject CSV file').setInputFiles({name:'batch1.csv',mimeType:'text/csv',buffer:Buffer.from(csv1)});
 await expect(page.getByRole('region',{name:'Uploaded CSV batch approval'})).toContainText('2 ready');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Approve all from CSV (2)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('2 candidate(s) approved as published');

 // 2. Upload second CSV with auto-approve checked
 await page.getByLabel('Approve all valid rows automatically on CSV import').check();
 await page.getByLabel('Subject CSV file').setInputFiles({name:'batch2.csv',mimeType:'text/csv',buffer:Buffer.from(csv2)});
 await expect(page.locator('.admin-alert.success')).toContainText('Approved 1 ready subject(s) as published');

 const imported=await db.subjectImport.findMany({where:{sourceUrl:src}});
 for(const r of imported)createdImportFingerprints.push(r.fingerprint);
 expect(imported.filter(r=>r.status==='APPROVED').length).toBe(3);
 expect(imported.filter(r=>r.status==='REVIEW').length).toBe(3);

 const approvedSubjects=await db.subject.findMany({where:{code:{in:[codeA,codeB,codeC]}}});
 expect(approvedSubjects.length).toBe(3);
 expect(approvedSubjects.every(s=>s.facultyId===faculty.id&&s.status==='PUBLISHED')).toBe(true);
 for(const s of approvedSubjects)createdSubjects.push(s.id);

 // 3. Clear selected incomplete CSV row
 await page.getByLabel('Import source filter').selectOption('CSV');
 await page.getByLabel('Search import candidates').fill('all-'+prefix);
 await page.getByLabel('Select Missing Code C').check();
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Clear selected (1)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('1 selected import record(s) cleared');
 expect(await db.subjectImport.count({where:{sourceUrl:src,status:'REVIEW'}})).toBe(2);

 // 4. Clear all incomplete rows across all sources (including non-CSV official-style test row)
 await page.getByLabel('Import source filter').selectOption('ALL');
 await page.getByLabel('Search import candidates').fill('all-'+prefix);
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Clear all incomplete (2)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('2 import record(s) cleared');
 expect(await db.subjectImport.count({where:{sourceUrl:src,status:'REVIEW'}})).toBe(0);
 // Approved subjects remain untouched
 expect(await db.subject.count({where:{code:{in:[codeA,codeB,codeC]}}})).toBe(3);

 // 5. Clear approved CSV queue rows via Clear all CSV in Approved tab
 await page.getByLabel('Import queue status').selectOption('APPROVED');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Clear all CSV (3)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('3 import record(s) cleared');
 expect(await db.subjectImport.count({where:{sourceUrl:src}})).toBe(0);
 expect(await db.subject.count({where:{code:{in:[codeA,codeB,codeC]}}})).toBe(3);

 // 6. Bulk subject status changes (DRAFT / PUBLISHED / ARCHIVED) + incomplete publish guard
 const draftSubject=await db.subject.create({data:{facultyId:faculty.id,semesterId:null,unitId:null,code:'',name:'Incomplete Draft all-'+prefix,identity:faculty.id+'|?||incomplete draft all-'+prefix,sourceUrls:[],reviewNotes:'',status:'DRAFT',order:0}});
 createdSubjects.push(draftSubject.id);
 await page.reload();
 await page.getByLabel('Filter managed records').fill('all-'+prefix);
 await page.getByRole('button',{name:'Select all 4'}).click();
 await page.getByLabel('Target subject status').selectOption('DRAFT');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Update all matching (4)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('4 subject(s) updated to DRAFT');
 expect(await db.subject.count({where:{code:{in:[codeA,codeB,codeC]},status:'DRAFT'}})).toBe(3);

 await page.getByLabel('Target subject status').selectOption('PUBLISHED');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Update all matching (4)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('3 subject(s) updated to PUBLISHED (1 incomplete or archived skipped)');
 expect(await db.subject.count({where:{code:{in:[codeA,codeB,codeC]},status:'PUBLISHED'}})).toBe(3);
 expect((await db.subject.findUniqueOrThrow({where:{id:draftSubject.id}})).status).toBe('DRAFT');

 await page.getByLabel('Select subject '+codeA).check();
 await page.getByLabel('Target subject status').selectOption('ARCHIVED');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Update selected (1)'}).click();
 await expect(page.locator('.admin-alert.success')).toContainText('1 subject(s) updated to ARCHIVED');
 expect((await db.subject.findFirstOrThrow({where:{code:codeA}})).status).toBe('ARCHIVED');

 // Verify EDITOR is forbidden from subjects/bulk-status
 const editor=await requests.newContext({baseURL:origin});
 await login(editor,'CONTENT_EDITOR');
 expect((await editor.post('/api/resources/admin/subjects/bulk-status',{headers:{origin},data:{status:'DRAFT'}})).status()).toBe(403);
 await editor.dispose();
});

test('electronic resources, physical collections, government publications, Koha search and responsive layouts',async({page,request})=>{
 // Verify expired trials (JoVE / Trial Access) are NOT exposed on public /databases
 const dbEntries=await (await request.get('/api/resources/entries?kind=DATABASE')).json();
 expect(dbEntries.some((e:{title:string})=>/jove|trial access/i.test(e.title))).toBe(false);

 // Verify collections & government publications & journals load cleanly with real content
 await page.goto('/collections');
 await expect(page.getByRole('heading',{level:1})).toContainText('Physical Collections');
 await expect(page.getByRole('heading',{name:'Lending collection'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Permanent reference'})).toBeVisible();

 await page.goto('/journals');
 await expect(page.getByRole('heading',{level:1})).toContainText('E-Journals');
 await expect(page.locator('.directory-card').first()).toBeVisible();

 await page.goto('/government-publications');
 await expect(page.getByRole('heading',{level:1})).toContainText('Government Publications');
 await expect(page.getByRole('heading',{name:'Government publications collection'})).toBeVisible();

 // Admin creates and publishes a Government Publication entry with authorized PDF, verifies public view, then cleans up
 const admin=await requests.newContext({baseURL:origin});
 await login(admin,'SUPER_ADMIN');
 const pdfBytes=await makePdf('Gazette Sample Notice '+prefix);
 const uploadRes=await admin.post('/api/admin/media',{headers:{origin},multipart:{alt:'Test Gazette '+prefix,rights:'Created for automated Milestone 3 test',sourceUrl:'',file:{name:'gazette.pdf',mimeType:'application/pdf',buffer:pdfBytes}}});
 expect(uploadRes.status()).toBe(200);
 const media=await uploadRes.json();
 createdMedia.push(media.id);
 const entryRes=await admin.post('/api/resources/admin/entries',{headers:{origin},data:{kind:'GOVERNMENT',key:'gov:'+prefix,version:0,document:{title:'Test Circular '+prefix,description:'Test circular description',category:'Circulars',author:'',publisher:'SUSL',isbn:'',url:'',sourceUrls:[],relatedLinks:[{label:'Collections',href:'/collections'}],access:'Public circular test entry',reviewNotes:'',order:0,imageId:'',documentId:media.id,visibility:'PUBLIC'}}});
 expect(entryRes.status()).toBe(200);
 const entry=await entryRes.json();
 createdEntries.push(entry.id);
 expect((await admin.post('/api/resources/admin/entries/'+entry.id+'/publish',{headers:{origin},data:{version:entry.version}})).status()).toBe(200);

 await page.goto('/government-publications');
 await expect(page.getByRole('heading',{name:'Test Circular '+prefix})).toBeVisible();
 await page.getByLabel('Resource category').selectOption('Circulars');
 await expect(page.getByRole('heading',{name:'Test Circular '+prefix})).toBeVisible();

 // Koha and E-Repository contracts remain intact
 await page.goto('/catalogue');
 await expect(page.locator('.search-form')).toHaveAttribute('action',/opac\.lib\.sab\.ac\.lk/);
 await page.goto('/repository');
 await expect(page.locator('.search-form')).toHaveAttribute('action',/repo\.lib\.sab\.ac\.lk/);

 // Desktop (1440px) and mobile (390px) responsiveness across Milestone 3 pages
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  for(const p of ['past-papers','collections','databases','journals','ebooks','government-publications']){
   await page.goto('/'+p);
   await expect(page.locator('h1')).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p+' '+width).toBe(true);
   await page.screenshot({path:`${screenshotDir}/m3-${p}-${width}.png`,fullPage:true});
  }
 }
 await admin.dispose();
});
