import {test} from "node:test";
import assert from "node:assert/strict";
import {accountLookup,identifier,newPassword,resetToken} from "../lib/accounts/credentials";
import {permits,roleAreas,siteArea} from "../lib/accounts/permissions";
import {kohaAuth,kohaDiscovery} from "../lib/koha";
import {invitationMessage} from "../lib/invitations/email";

test("credentials accept normalized emails, usernames and university IDs and route lookups safely",()=>{
 assert.equal(identifier.parse("  ADMIN@Lib.Sab.Ac.LK  "),"admin@lib.sab.ac.lk");
 assert.deepEqual(accountLookup("admin@lib.sab.ac.lk"),{email:"admin@lib.sab.ac.lk"});
 assert.equal(identifier.parse("LIB-001.staff"),"lib-001.staff");
 assert.deepEqual(accountLookup("lib-001.staff"),{username:"lib-001.staff"});
 assert.equal(identifier.safeParse("bad user!").success,false);
 assert.equal(newPassword.safeParse("short").success,false);
 assert.equal(resetToken.safeParse("a".repeat(64)).success,true);
 assert.equal(resetToken.safeParse("xyz").success,false);
});

test("RBAC matrix enforces role defaults, publish levels and permission exclusions",()=>{
 const superAdmin={role:"SUPER_ADMIN" as const,permissionExclusions:[]};
 const admin={role:"ADMIN" as const,permissionExclusions:[]};
 const librarian={role:"LIBRARIAN" as const,permissionExclusions:[]};
 const editor={role:"CONTENT_EDITOR" as const,permissionExclusions:[]};

 assert.equal(permits(superAdmin,"users","publish"),true);
 assert.equal(permits(admin,"users"),false);
 assert.equal(permits(admin,"settings","publish"),true);
 assert.equal(permits(librarian,"taxonomy","edit"),true);
 assert.equal(permits(librarian,"inbox","edit"),true);
 assert.equal(permits(librarian,"papers","publish"),true);
 assert.equal(permits(librarian,"settings"),false);
 assert.equal(permits(librarian,"users"),false);
 assert.equal(permits(editor,"about","edit"),true);
 assert.equal(permits(editor,"about","publish"),false);
 assert.equal(permits(editor,"taxonomy"),false);
 assert.equal(permits(editor,"inbox"),false);
 assert.equal(permits({role:"CONTENT_EDITOR",permissionExclusions:["news"]},"news"),false);
 assert.equal(permits({role:"LIBRARIAN",permissionExclusions:["inbox","taxonomy"]},"taxonomy"),false);
 assert.ok(!roleAreas("ADMIN").includes("users"));
 assert.equal(siteArea("PAGE",{group:"Library Services"}),"services");
 assert.equal(siteArea("SETTINGS"),"settings");
});

test("Koha adapter enforces HTTPS for auth/reset and fails closed outside redirect mode",async()=>{
 const prev={
  mode:process.env.KOHA_AUTH_MODE,
  login:process.env.KOHA_OPAC_LOGIN_URL,
  reset:process.env.KOHA_OPAC_RESET_URL,
  pubLogin:process.env.NEXT_PUBLIC_KOHA_LOGIN_URL,
  base:process.env.KOHA_BASE_URL,
  search:process.env.KOHA_OPAC_SEARCH_URL,
 };
 try{
  Object.assign(process.env,{
   KOHA_AUTH_MODE:"redirect",
   KOHA_OPAC_LOGIN_URL:"http://insecure.example/login",
   KOHA_OPAC_RESET_URL:"https://catalogue.example/reset",
   NEXT_PUBLIC_KOHA_LOGIN_URL:"",
   KOHA_BASE_URL:"https://catalogue.example/",
   KOHA_OPAC_SEARCH_URL:"https://catalogue.example/search",
  });
  const insecure=await kohaAuth();
  assert.equal(insecure.destination("login"),null);
  assert.equal(insecure.destination("reset"),null);

  process.env.KOHA_OPAC_LOGIN_URL="https://catalogue.example/login";
  const secure=await kohaAuth();
  assert.equal(secure.destination("login")?.href,"https://catalogue.example/login");
  assert.equal(secure.destination("reset")?.href,"https://catalogue.example/reset");
  assert.equal(kohaDiscovery().catalogue,"https://catalogue.example/");
  assert.equal(kohaDiscovery().search,"https://catalogue.example/search");

  process.env.KOHA_AUTH_MODE="oidc";
  assert.equal((await kohaAuth()).destination("login"),null);
 }finally{
  for(const [k,v] of Object.entries({KOHA_AUTH_MODE:prev.mode,KOHA_OPAC_LOGIN_URL:prev.login,KOHA_OPAC_RESET_URL:prev.reset,NEXT_PUBLIC_KOHA_LOGIN_URL:prev.pubLogin,KOHA_BASE_URL:prev.base,KOHA_OPAC_SEARCH_URL:prev.search})){
   if(v===undefined)delete process.env[k];else process.env[k]=v;
  }
 }
});

test("invitation email uses readable role labels",()=>{
 const prev={key:process.env.RESEND_API_KEY,from:process.env.RESEND_FROM_EMAIL};
 process.env.RESEND_API_KEY="unit-test-key";
 process.env.RESEND_FROM_EMAIL="SUSL Library <team@example.invalid>";
 try{
  const msg=invitationMessage({
   id:"inv-1",email:"staff@example.invalid",name:"Staff",role:"CONTENT_EDITOR",
   signupUrl:"https://library.example/admin/signup#token="+"a".repeat(64),
   expiresAt:new Date("2027-02-01T00:00:00Z"),generation:"b".repeat(64),
  });
  assert.ok(msg.text.includes("content editor access"));
  assert.ok(!msg.text.includes("content_editor"));
 }finally{
  if(prev.key===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=prev.key;
  if(prev.from===undefined)delete process.env.RESEND_FROM_EMAIL;else process.env.RESEND_FROM_EMAIL=prev.from;
 }
});
