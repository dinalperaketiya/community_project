import {z} from "zod";
const short=z.string().trim().max(240);
const text=z.string().trim().max(12000);
const email=z.union([z.literal(""),z.email()]);
export const safeUrl=z.union([z.literal(""),z.url().refine(v=>new URL(v).protocol==="https:","Use an HTTPS URL")]);
const imageId=z.string().max(80).default("");
const images={imageId,originalImageId:z.string().max(80).optional(),uploadedImageId:z.string().max(80).optional()};
const base={title:short.min(1)};
export const sectionSchema=z.discriminatedUnion("kind",[
 z.object({...base,kind:z.literal("text"),body:text,...images}),
 z.object({...base,kind:z.literal("vision"),vision:text,mission:text}),
 z.object({...base,kind:z.literal("message"),name:short,role:short,body:text,...images}),
 z.object({...base,kind:z.literal("timeline"),events:z.array(z.object({year:short,title:short,body:text,...images})).max(100)}),
 z.object({...base,kind:z.literal("staff"),category:short,profiles:z.array(z.object({name:short.min(1),role:short,email,body:text,...images,profileUrl:safeUrl})).max(100)}),
 z.object({...base,kind:z.literal("branches"),branches:z.array(z.object({name:short.min(1),body:text,address:short,phone:short,email,websiteUrl:safeUrl.default(""),...images})).max(50)}),
 z.object({...base,kind:z.literal("hours"),rows:z.array(z.object({name:short.min(1),weekdays:short,saturday:short,sunday:short,note:text})).max(50),exceptions:z.array(z.object({date:z.iso.date(),title:short,hours:short})).max(200)}),
 z.object({...base,kind:z.literal("location"),address:short,body:text,phone:short,email,directionsUrl:safeUrl,...images,buildings:z.array(z.object({name:short,body:text})).max(50)}),
 z.object({...base,kind:z.literal("gallery"),items:z.array(z.object({...images,caption:short})).max(30)}),
 z.object({...base,kind:z.literal("documents"),items:z.array(z.object({mediaId:z.string().min(1).max(80),label:short})).max(50)})
]);
export const documentSchema=z.object({
 title:short.min(1),intro:z.string().trim().max(1000),navLabel:short.min(1),navOrder:z.number().int().min(0).max(999),
 seoTitle:short,seoDescription:z.string().trim().max(320),sourceUrls:z.array(safeUrl).max(20),reviewNotes:text,
 sections:z.array(sectionSchema).max(40)
});
export const pageInput=z.object({slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),version:z.number().int().min(0),document:documentSchema});
export type PageDocument=z.infer<typeof documentSchema>;
export type Section=z.infer<typeof sectionSchema>;
export const reservedSlugs=new Set(["admin","login","api","media","search","account","catalogue","repository","databases","journals","ebooks","past-papers","collections","government-publications","membership","borrowing","fines","document-supply","digital-delivery","downloads","other-services","research","turnitin","publication","training","consultations","news","human-library","outreach","quality","contact","faq","feedback","orientation","activities","papers"]);
export function mediaIds(document:PageDocument,activeOnly=false){
 const ids=new Set<string>();
 function walk(value:unknown){if(!value||typeof value!=="object")return;for(const [key,child] of Object.entries(value)){if((key==="imageId"||key==="mediaId"||!activeOnly&&(key==="originalImageId"||key==="uploadedImageId"))&&typeof child==="string"&&child)ids.add(child);else if(typeof child==="object")walk(child)}}
 walk(document.sections);return [...ids];
}
