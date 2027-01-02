// Loaded ONLY by the isolated email test process via node --require.
// The application has no test-mail mode or public email preview endpoint.
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const originalFetch=globalThis.fetch;
globalThis.fetch=async function(resource,options){
 const url=typeof resource==='string'?resource:resource instanceof URL?resource.toString():resource.url;
 if(url!=='https://api.resend.com/emails')return originalFetch(resource,options);
 const inbox=process.env.RESEND_TEST_INBOX;if(!inbox)throw new Error('An isolated test inbox is required.');
 const message=JSON.parse(options.body);const to=message.to[0];
 if(!to.endsWith('@example.invalid'))throw new Error('Test mail is restricted to example.invalid recipients.');
 fs.mkdirSync(inbox,{recursive:true,mode:0o700});
 const previous=fs.readdirSync(inbox).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(inbox,f),'utf8'))).filter(m=>m.to[0]===to);
 const failed=to.includes('fail-once')&&previous.length===0;
 const record={...message,idempotencyKey:new Headers(options.headers).get('Idempotency-Key'),status:failed?403:200,createdAt:Date.now()};
 fs.writeFileSync(path.join(inbox,`${Date.now()}-${crypto.randomUUID()}.json`),JSON.stringify(record),{mode:0o600});
 return failed?Response.json({message:'TEST PROVIDER SECRET MUST NOT BE EXPOSED'},{status:403}):Response.json({id:crypto.randomUUID()});
};
