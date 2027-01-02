import {test,expect} from "@playwright/test";
import {PrismaClient} from "@prisma/client";
import {randomBytes} from "node:crypto";
import {readFileSync,readdirSync} from "node:fs";
import path from "node:path";
import {hashPassword} from "../../lib/password";
import {site} from "../../content/site";

const db = new PrismaClient();
const origin = process.env.TEST_BASE_URL!;
const inbox = process.env.RESEND_TEST_INBOX!;
const payload = {
 kind:"CONTACT",name:"Asha Perera",faculty:"",category:"General enquiry",
 subject:"Private enquiry subject",message:"Private enquiry body for the library team.",
};

function emails(recipient:string) {
 return readdirSync(inbox).filter(file=>file.endsWith(".json"))
  .map(file=>JSON.parse(readFileSync(path.join(inbox,file),"utf8")))
  .filter(message=>message.to[0]===recipient);
}

test.beforeAll(()=>{
 if (!inbox) throw new Error("Use npm run test:invitations for isolated mocked email delivery.");
});
test.afterAll(()=>db.$disconnect());

test("contact and feedback emails acknowledge the saved message without repeating private details",async({request})=>{
 for (const [kind,label] of [["CONTACT","We received your enquiry"],["FEEDBACK","Thank you for your feedback"]] as const) {
  const email = kind.toLowerCase()+"-receipt@example.invalid";
  const rejected = await request.post("/api/enquiries",{headers:{origin},data:{...payload,kind,email,website:"spam"}});
  expect(rejected.status()).toBe(201);
  expect(await db.enquiry.count({where:{email}})).toBe(0);
  expect(emails(email)).toHaveLength(0);

  const response = await request.post("/api/enquiries",{headers:{origin},data:{...payload,kind,email}});
  expect(response.status()).toBe(201);
  expect(await response.json()).toEqual({ok:true});
  const entry = await db.enquiry.findFirstOrThrow({where:{email}});
  await expect.poll(async()=>(await db.enquiry.findUnique({where:{id:entry.id}}))?.acknowledgementStatus).toBe("SENT");

  const messages = emails(email);
  expect(messages).toHaveLength(1);
  const [message] = messages;
  expect(message.to).toEqual([email]);
  expect(message.reply_to).toBe(site.email);
  expect(message.subject).toBe(label+" | SUSL Library");
  expect(message.text).toContain("Hello Asha Perera,");
  expect(message.text).toContain(entry.id.toUpperCase());
  expect(message.html).toContain(label);
  expect(message.html).toContain("#481023");
  expect(JSON.stringify(message)).not.toContain(payload.message);
  expect(JSON.stringify(message)).not.toContain(payload.subject);
 }
});

test("mail failure preserves the enquiry and an administrator can retry the same acknowledgement",async({page,request})=>{
 const email = "enquiry-fail-once@example.invalid";
 const subject = "Enquiry acknowledgement failure test";
 const response = await request.post("/api/enquiries",{headers:{origin},data:{...payload,email,subject}});
 expect(response.status()).toBe(201);
 const enquiry = await db.enquiry.findFirstOrThrow({where:{email}});
 await expect.poll(async()=>(await db.enquiry.findUnique({where:{id:enquiry.id}}))?.acknowledgementStatus).toBe("FAILED");
 const endpoint = `/api/admin/site/inbox/${enquiry.id}/acknowledgement`;
 expect((await request.post(endpoint,{headers:{origin}})).status()).toBe(401);

 const adminEmail = "receipt-test-admin@example.invalid";
 const password = randomBytes(24).toString("base64url");
 const admin = await db.administrator.create({data:{email:adminEmail,name:"Receipt test administrator",passwordHash:await hashPassword(password),role:"SUPER_ADMIN"}});
 try {
  expect((await page.request.post("/api/auth/login",{headers:{origin},data:{email:adminEmail,password}})).status()).toBe(200);
  await page.goto("/admin/site-inbox");
  await page.getByRole("button",{name:subject,exact:true}).click();
  const status = page.getByRole("region",{name:"Acknowledgement email"});
  await expect(status).toContainText("The email service rejected the sender or API credentials.");
  await expect(status).not.toContainText("TEST PROVIDER SECRET");
  await status.getByRole("button",{name:"Retry acknowledgement email"}).click();
  await expect(status).toContainText("Accepted by the mail provider");
  expect((await page.request.post(endpoint,{headers:{origin}})).status()).toBe(200);
  const messages = emails(email);
  expect(messages).toHaveLength(2);
  expect(messages.map(message=>message.status).sort()).toEqual([200,403]);
  expect(messages.map(message=>message.idempotencyKey)).toEqual([
   "library-enquiry/"+enquiry.id,"library-enquiry/"+enquiry.id,
  ]);
  const saved = await db.enquiry.findUniqueOrThrow({where:{id:enquiry.id}});
  expect(saved.acknowledgementStatus).toBe("SENT");
  expect(saved.message).toBe(payload.message);
  expect(saved.status).toBe("NEW");
 } finally {
  await db.administrator.delete({where:{id:admin.id}});
 }
});
