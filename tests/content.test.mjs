import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=readFileSync(new URL('../content/site.ts',import.meta.url),'utf8');
test('All original About and Find Resources navigation slugs have route records',()=>{
 const nav=data.split('export const nav = [')[1].split('];')[0];
 const slugs=[...nav.matchAll(/\["[^"]+","([^"]+)"\]/g)].map(m=>m[1]);
 const records=new Set([...data.matchAll(/page\("([^"]+)"/g)].map(m=>m[1]));
 assert.ok(slugs.length>=16);
 for(const slug of slugs)assert.ok(records.has(slug),slug);
 assert.equal(records.size,slugs.length);
});
test('No fake patron password form',()=>{
 const account=readFileSync(new URL('../app/account/page.tsx',import.meta.url),'utf8');
 assert.ok(!account.includes('type="password"'));
});
test('Verified search inputs are kept separate',()=>{
 const src=readFileSync(new URL('../components/search-box.tsx',import.meta.url),'utf8');
 assert.match(src,/integration.kohaSearch/);
 assert.match(src,/integration.repositorySearch/);
});
