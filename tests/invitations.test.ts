import {test} from "node:test";
import assert from "node:assert/strict";
import {inviteInput,signupInput} from "../lib/invitations/schema";
import {emailConfiguration,invitationMessage,sendInvitationEmail} from "../lib/invitations/email";
const token='a'.repeat(64);
const signup={token,email:'invited@example.invalid',name:'Invited person',password:'a secure chosen password',confirmPassword:'a secure chosen password'};
test('invitation signup binds the email and rejects client-supplied roles and mismatched passwords',()=>{
 assert.equal(inviteInput.parse({email:'INVITED@example.invalid',role:'CONTENT_EDITOR'}).email,'invited@example.invalid');
 assert.equal(signupInput.safeParse(signup).success,true);
 assert.equal(signupInput.safeParse({...signup,role:'SUPER_ADMIN'}).success,false);
 assert.equal(signupInput.safeParse({...signup,confirmPassword:'a different password'}).success,false);
 assert.equal(signupInput.safeParse({...signup,token:''}).success,false);
 assert.equal(signupInput.safeParse({...signup,password:'short',confirmPassword:'short'}).success,false);
});
test('invitation email escapes names and sends only a signup link, never a password',async()=>{
 const previous={key:process.env.RESEND_API_KEY,from:process.env.RESEND_FROM_EMAIL,origin:process.env.APP_ORIGIN};
 Object.assign(process.env,{RESEND_API_KEY:'unit-test-key',RESEND_FROM_EMAIL:'SUSL Library <team@example.invalid>',APP_ORIGIN:'http://localhost:3002'});
 const input={id:'test-invitation',email:signup.email,name:'<img src=x onerror=alert(1)>',role:'CONTENT_EDITOR',signupUrl:'http://localhost:3002/admin/signup#token='+token,expiresAt:new Date('2027-02-01T00:00:00Z'),generation:'b'.repeat(64)};
 try{
  const message=invitationMessage(input);assert.ok(message.html.includes('&lt;img'));assert.ok(!message.html.includes('<img'));assert.ok(!message.text.includes(signup.password));assert.ok(message.text.includes(input.signupUrl));
  const result=await sendInvitationEmail(input,async(url,options)=>{assert.equal(url,'https://api.resend.com/emails');assert.equal(new Headers(options?.headers).get('Authorization'),'Bearer unit-test-key');assert.ok(!new Headers(options?.headers).get('Idempotency-Key')?.includes(token));return Response.json({id:'test-provider-message'})});assert.equal(result,'test-provider-message');
  await assert.rejects(()=>sendInvitationEmail(input,async()=>Response.json({message:'sensitive-provider-response'},{status:403})),e=>e instanceof Error&&!e.message.includes('sensitive-provider-response')&&e.message.includes('rejected'));
  process.env.RESEND_API_KEY='';assert.equal(emailConfiguration().configured,false);await assert.rejects(()=>sendInvitationEmail(input,async()=>{throw new Error('Should not be called')}),/Configure RESEND_API_KEY/);
 }finally{for(const [key,value] of Object.entries({RESEND_API_KEY:previous.key,RESEND_FROM_EMAIL:previous.from,APP_ORIGIN:previous.origin})){if(value===undefined)delete process.env[key];else process.env[key]=value}}
});
