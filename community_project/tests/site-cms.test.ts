import assert from "node:assert/strict";
import {test} from "node:test";
import {migrationRecords} from "../content/site-migration";
import {defaultSettings, templates} from "../lib/site/defaults";
import {blockSchema,isSafeLink,isUpcoming,mediaReferences,registrationOpen,relativeDate,schemas} from "../lib/site/schema";

test("curated site records have unique identities and valid schemas",()=>{
 const keys = migrationRecords.map(record=>record.kind+":"+record.key);
 assert.equal(keys.length,new Set(keys).size);
 for (const record of migrationRecords) assert.ok(schemas[record.kind].safeParse(record.data).success,record.key);
 assert.equal(migrationRecords.filter(record=>record.kind==="PAGE").length,21);
 assert.equal(migrationRecords.filter(record=>record.kind==="FORM").length,8);
});

test("link policy accepts public HTTPS and local page paths",()=>{
 for (const value of ["/","/research/guides/literature-search","https://www.sab.ac.lk/lib/useful-forms"]) assert.equal(isSafeLink(value),true);
 for (const value of ["//example.org","/\\example.org","https://user:secret@example.org","http://example.org","javascript:void(0)","data:text/plain,example"]) assert.equal(isSafeLink(value),false);
});

test("hidden blocks do not make their media publicly accessible",()=>{
 const blocks = [{kind:"image",title:"Draft information",visible:false,imageId:"hidden",caption:""},{kind:"gallery",title:"Gallery",visible:true,images:[{imageId:"shown",caption:"Public"}]}];
 assert.deepEqual([...mediaReferences(blocks).keys()],["hidden","shown"]);
 assert.deepEqual([...mediaReferences(blocks,true).keys()],["shown"]);
 assert.equal(blockSchema.safeParse({kind:"table",title:"Incomplete",columns:["A","B"],rows:[["A"]]}).success,false);
});

test("settings retain replacement choices while only visible homepage images are public",()=>{
 const card={...defaultSettings.highlights[0],imageId:"replacement",originalImageId:"original",uploadedImageId:"replacement",imageBlur:40};
 const value={...defaultSettings,highlights:[card]};
 const draft=schemas.SETTINGS.parse(value);
 assert.equal(draft.highlights[0].imageBlur,40);
 assert.deepEqual([...mediaReferences(draft).keys()],["replacement","original"]);
 assert.deepEqual([...mediaReferences(draft,true).keys()],["replacement"]);
 assert.equal(mediaReferences({...draft,highlights:[{...card,imageVisible:false}]},true).size,0);
 assert.equal(mediaReferences({...draft,homeOrder:["Hero"]},true).size,0);
 assert.equal(schemas.SETTINGS.safeParse({...draft,highlights:[{...card,imageBlur:101}]}).success,false);
});

test("workshop dates and registration use Sri Lanka calendar days",()=>{
 const event = {...templates.EVENT,title:"Workshop",category:"Education",date:"2027-01-02",endDate:"2027-01-03",registrationUrl:"https://www.sab.ac.lk",registrationDeadline:"2027-01-01"};
 assert.equal(schemas.EVENT.safeParse(event).success,true);
 assert.equal(relativeDate(new Date("2027-01-01T20:00:00Z")),"2027-01-02");
 assert.equal(registrationOpen(event,"2027-01-01"),true);
 assert.equal(registrationOpen(event,"2027-01-02"),false);
 assert.equal(isUpcoming(event,"2027-01-03"),true);
 assert.equal(isUpcoming(event,"2027-01-04"),false);
 assert.equal(schemas.EVENT.safeParse({...event,registrationDeadline:""}).success,false);
 assert.equal(schemas.SETTINGS.safeParse({...defaultSettings,homeOrder:["Hero","Hero"]}).success,false);
});
