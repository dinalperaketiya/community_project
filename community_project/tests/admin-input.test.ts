import {test} from "node:test";
import assert from "node:assert/strict";
import {parseAdminInput} from "../scripts/lib/admin-input";
test('first-administrator setup normalizes the email and validates private password input',()=>{
 const valid={ADMIN_EMAIL:'ADMIN@example.invalid',ADMIN_NAME:' Library administrator ',ADMIN_PASSWORD:'a long private test password'};
 const input=parseAdminInput(valid);assert.equal(input.ADMIN_EMAIL,'admin@example.invalid');assert.equal(input.ADMIN_NAME,'Library administrator');
 assert.throws(()=>parseAdminInput({...valid,ADMIN_PASSWORD:'short'}));assert.throws(()=>parseAdminInput({...valid,ADMIN_EMAIL:'not-an-email'}));assert.throws(()=>parseAdminInput({...valid,ADMIN_NAME:' '}));
});
