import {test} from "node:test";
import assert from "node:assert/strict";
import {enquiryEmail} from "../lib/site/enquiry-email-template";

const enquiry = {id:"12345678-1234-1234-1234-123456789abc",kind:"CONTACT",name:"Nimália O’Connor",email:"reader@example.invalid"};
test("acknowledgements have plain-text and branded HTML versions",()=>{
 const email=enquiryEmail(enquiry,"SUSL Library <notifications@example.invalid>","library@example.invalid");
 assert.equal(email.subject,"We received your enquiry | SUSL Library");
 assert.equal(email.reply_to,"library@example.invalid");
 assert.match(email.text,/Hello Nimália O’Connor,/);
 assert.match(email.text,/A member of our team will review your message/);
 assert.match(email.html,/<h1[^>]*>We received your enquiry<\/h1>/);
 assert.match(email.text,/12345678-1234-1234-1234-123456789ABC/);
});

test("user-supplied HTML and links stay out of acknowledgement emails",()=>{
 for(const name of ["<strong>Injected</strong>","https://example.invalid","A <b>Reader</b>"]){
  const email=enquiryEmail({...enquiry,name},"notifications@example.invalid","library@example.invalid");
  assert.ok(!email.html.includes(name));
  assert.ok(!email.text.includes(name));
  assert.match(email.text,/^Hello,/);
 }
});
