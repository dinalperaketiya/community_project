import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName,PDFString} from 'pdf-lib';
import {semesterEvidence,courseTitle,isNoiseCourseName,csvCandidates,candidateFingerprint} from '../lib/resources/imports';
import {paperInput,paperIdentity,resourceData,emptyResource,webUrl,linkUrl} from '../lib/resources/schema';
import {validatePdf} from '../lib/resources/pdf';
import {isSettingHiddenFor,visible} from '../lib/resources/service';

test('subject parsing uses explicit codes and semester headings without inferring from course numbers',()=>{
 assert.deepEqual(courseTitle('SE1101 Computer Organization'),{code:'SE1101',name:'Computer Organization'});
 assert.deepEqual(courseTitle('2020 EA 41032 Applied Biotechnology'),{code:'EA 41032',name:'Applied Biotechnology'});
 assert.deepEqual(courseTitle('FST3212_Nutritional Aspects of Chronic Diseases'),{code:'FST3212',name:'Nutritional Aspects of Chronic Diseases'});
 assert.equal(courseTitle('Introduction to Biology').code,'');
 assert.equal(semesterEvidence(['Year II','Semester I']),3);
 assert.equal(semesterEvidence(['Semester VIII']),8);
 assert.equal(semesterEvidence(['SE1101 Programming']),null);
 assert.equal(isNoiseCourseName('Test Course 10'),true);
 assert.equal(isNoiseCourseName('Year 01 - Semester II'),true);
 assert.equal(isNoiseCourseName('Software Testing'),false);
});

test('CSV imports preserve quoted fields and produce stable duplicate fingerprints',()=>{
 const csv='faculty,code,name,semester,department,programme,source_url\ncomputing,SE1101,"Computer Organization, introduction",1,,,https://www.sab.ac.lk/computing/undergraduate/bsc-se-curriculum\n';
 const rows=csvCandidates(csv);
 assert.equal(rows[0].name,'Computer Organization, introduction');
 assert.equal(candidateFingerprint(rows[0]),candidateFingerprint({...rows[0],code:'se1101'}));
 assert.throws(()=>csvCandidates('faculty,name,semester\ncomputing,Test,not-a-number'));
});

test('paper identity distinguishes examination type and sitting and rejects future years',()=>{
 const paper={subjectId:'subject',assetId:'asset',year:new Date().getFullYear(),academicYear:'',examType:'Final',sitting:'Main sitting',description:'',visibility:'ADMIN_ONLY'};
 const parsed=paperInput.parse(paper);
 assert.notEqual(paperIdentity(parsed),paperIdentity({...parsed,examType:'Repeat'}));
 assert.notEqual(paperIdentity(parsed),paperIdentity({...parsed,sitting:'Second sitting'}));
 assert.equal(paperInput.safeParse({...paper,year:new Date().getFullYear()+1}).success,false);
});

test('resource links reject embedded credentials, validate related links and enforce visibility',()=>{
 assert.equal(webUrl.safeParse('https://user:password@example.com/').success,false);
 assert.equal(webUrl.safeParse('javascript:alert(1)').success,false);
 assert.equal(webUrl.safeParse('https://example.com/?password=secret').success,false);
 assert.equal(linkUrl.safeParse('/past-papers').success,true);
 assert.equal(linkUrl.safeParse('//evil.example').success,false);
 const parsed=resourceData.parse({...emptyResource,title:'Provider',access:'Institutional access unverified.',relatedLinks:[{label:'Past Papers',href:'/past-papers'}]});
 assert.equal(parsed.access,'Institutional access unverified.');
 assert.deepEqual(parsed.relatedLinks,[{label:'Past Papers',href:'/past-papers'}]);
 assert.deepEqual(visible(undefined),['PUBLIC']);
 assert.deepEqual(visible('CONTENT_EDITOR'),['PUBLIC','STAFF_ONLY']);
 assert.deepEqual(visible('SUPER_ADMIN'),['PUBLIC','STAFF_ONLY','ADMIN_ONLY']);
 assert.equal(isSettingHiddenFor({...emptyResource,title:'S',visibility:'ADMIN_ONLY'},undefined),true);
 assert.equal(isSettingHiddenFor({...emptyResource,title:'S',visibility:'ADMIN_ONLY'},'SUPER_ADMIN'),false);
 assert.equal(isSettingHiddenFor({...emptyResource,title:'S',visibility:'PUBLIC',hidden:true},undefined),true);
});

test('PDF validation accepts complete documents and rejects corrupt, encrypted or active-content uploads',async()=>{
 const document=await PDFDocument.create();
 document.addPage();
 const bytes=Buffer.from(await document.save());
 await validatePdf(bytes);
 await assert.rejects(()=>validatePdf(Buffer.from('%PDF-1.7\nnot a PDF\n%%EOF')));
 await assert.rejects(()=>validatePdf(bytes,10));
 document.catalog.set(PDFName.of('OpenAction'),document.context.obj({S:PDFName.of('JavaScript'),JS:PDFString.of('app.alert("test")')}));
 await assert.rejects(async()=>validatePdf(Buffer.from(await document.save())));
});
