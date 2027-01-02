import {z} from "zod";

const short = z.string().trim().max(240);
const title = short.min(1);
const body = z.string().trim().max(16000);
const date = z.iso.date();
const id = z.string().max(80);
export const slugSchema = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const groups = ["Library Services", "Research Support", "News & Projects", "Help & Contact"] as const;

export function isSafeLink(value: string) {
 if (/^\/(?!\/)[a-zA-Z0-9][a-zA-Z0-9/_-]*(?:#[a-zA-Z0-9_-]+)?$/.test(value) || value === "/") return true;
 try {
  const url = new URL(value);
  return value.startsWith("https://") && url.protocol === "https:" && !!url.hostname && !url.username && !url.password && !/[\s\\]/.test(value);
 } catch {
  return false;
 }
}

const link = z.string().trim().max(2048).refine(isSafeLink, "Use a local page path or a public HTTPS URL.");
const external = link.refine(value => value.startsWith("https://"), "Use HTTPS.");
const optionalLink = z.union([z.literal(""), link]);
const optionalExternal = z.union([z.literal(""), external]);
const document = z.object({label: title, mediaId: id, href: optionalExternal})
 .refine(value => !!(value.mediaId || value.href), "Select a document or enter its official HTTPS link.");
const imageSelection = {imageId:id,originalImageId:id.optional(),uploadedImageId:id.optional()};
const visualImage = {...imageSelection,imageVisible:z.boolean().optional(),imageBlur:z.number().int().min(0).max(100).optional()};
const image = z.object({...visualImage,caption:short});
export type ImageAppearance = {imageVisible?:boolean;imageBlur?:number};
export function displayedImageId(image:{imageId:string}&ImageAppearance) {
 return image.imageVisible===false?"":image.imageId;
}
export function imageBlurFilter(percent=0) {
 return percent>0?`blur(${percent/5}px)`:undefined;
}
const action = z.object({label: title, href: link});
const accordion = z.object({question: title, answer: body});
const blockBase = {title, visible: z.boolean().default(true)};
export const blockSchema = z.discriminatedUnion("kind", [
 z.object({...blockBase, kind: z.literal("heading")}),
 z.object({...blockBase, kind: z.literal("richText"), body}),
 z.object({...blockBase, kind: z.literal("image"), ...image.shape}),
 z.object({...blockBase, kind: z.literal("gallery"), images: z.array(image).max(30)}),
 z.object({...blockBase, kind: z.literal("table"), columns: z.array(title).min(1).max(12), rows: z.array(z.array(short).max(12)).max(150)})
  .refine(table => table.rows.every(row => row.length === table.columns.length), "Each row must have one cell per column."),
 z.object({...blockBase, kind: z.literal("list"), ordered: z.boolean(), items: z.array(body).max(50)}),
 z.object({...blockBase, kind: z.literal("card"), body, href: optionalLink}),
 z.object({...blockBase, kind: z.literal("notice"), body}),
 z.object({...blockBase, kind: z.literal("link"), href: link}),
 z.object({...blockBase, kind: z.literal("document"), ...document.shape})
  .refine(value => !!(value.mediaId || value.href), "Select a document or enter its official HTTPS link."),
 z.object({...blockBase, kind: z.literal("accordion"), items: z.array(accordion).max(30)}),
 z.object({...blockBase, kind: z.literal("button"), href: link}),
]);
export type Block = z.infer<typeof blockSchema>;
const blocks = z.array(blockSchema).max(60);

const core = {
 title,
 summary: z.string().trim().max(1600),
 sourceUrls: z.array(external).max(20),
 reviewNotes: body,
};
const seo = {seoTitle: short, seoDescription: z.string().trim().max(320)};
const mediaFields = {...visualImage, attachments: z.array(document).max(30)};
const order = z.number().int().min(0).max(999);
const pageSchema = z.object({...core, ...seo, group: z.enum(groups), navLabel: title, order, visible: z.boolean(), blocks});
const formSchema = z.object({...core, ...document.shape, category: title, order})
 .refine(value => !!(value.mediaId || value.href), "Select a document or enter its official HTTPS link.");
const guideSchema = z.object({...core, ...seo, ...mediaFields, category: title, links: z.array(action).max(30), blocks});
const eventSchema = z.object({...core, ...mediaFields, category: title, date, endDate: z.union([date, z.literal("")]),
 registrationUrl: optionalExternal, registrationDeadline: z.union([date, z.literal("")]), venue: short, blocks})
 .refine(event => !event.endDate || event.endDate >= event.date, "End date must be on or after the start date.")
 .refine(event => !event.registrationUrl || !!event.registrationDeadline && event.registrationDeadline <= event.date, "A registration link needs a deadline on or before the start date.");
export const articleSections = ["news", "human-library", "outreach", "quality", "activities"] as const;
const articleSchema = z.object({...core, ...seo, ...mediaFields, section: z.enum(articleSections), category: title, department: title,
 publicationDate: date, featured: z.boolean(), gallery: z.array(image).max(30), blocks});
const faqSchema = z.object({...core, category: title, answer: body.min(1), order, visible: z.boolean()});

const navGroup = z.object({label: title, source: z.enum(["manual","About","Find Resources",...groups]), items: z.array(action).max(40)});
const homeCard = z.object({title,body:short,href:link,icon:short,...visualImage});
export const homeSections = ["Hero", "Opening hours", "Quick access", "Services", "Highlights", "Announcements", "Visit", "Content"] as const;
function unique<T>(items: T[]) {return new Set(items).size === items.length;}

const settingsSchema = z.object({
 title,
 metadataTitle: title,
 metadataDescription: z.string().max(320),
 university: title,
 logo: z.object({...imageSelection,caption:short}),
 universityUrl: external,
 officialUrl: external,
 staffUrl: optionalExternal,
 contact: z.object({address: title, phone: title, email: z.email()}),
 footer: z.array(z.object({label: title, items: z.array(action).max(40)})).max(10),
 socials: z.array(action).max(15),
 navigation: z.array(navGroup).max(12).refine(items => unique(items.map(item => item.label)), "Navigation group labels must be unique."),
 homeOrder: z.array(z.enum(homeSections)).max(homeSections.length).refine(unique, "Select each section only once."),
 banners: z.array(z.object({eyebrow:short,title,emphasis:short,body,...visualImage,linkLabel:short,href:optionalLink})).max(12),
 hoursTitle: title,
 hoursCaption: short,
 quickHeading: title,
 quickIntro: short,
 quickLinks: z.array(homeCard).max(30),
 servicesHeading: title,
 servicesIntro: short,
 serviceLinks: z.array(homeCard).max(30),
 highlightsHeading: title,
 highlightsIntro: short,
 highlights: z.array(homeCard).max(30),
 announcementsHeading: title,
 announcements: blocks,
 visitTitle: title,
 visitIntro: short,
 visitLink: action,
 homeBlocks: blocks,
 integrations: z.object({
  kohaSearch: optionalExternal, kohaCatalogue: optionalExternal, kohaLogin: optionalExternal,
  repositorySearch: optionalExternal, repository: optionalExternal,
 }),
 sourceUrls: z.array(external).max(20),
 reviewNotes: body,
});
export const schemas = {PAGE: pageSchema, FORM: formSchema, GUIDE: guideSchema, EVENT: eventSchema, ARTICLE: articleSchema, FAQ: faqSchema, SETTINGS: settingsSchema};
export type SiteKind = keyof typeof schemas;
export type SiteData<K extends SiteKind> = z.infer<(typeof schemas)[K]>;
export type SiteSettings = SiteData<"SETTINGS">;
export const siteKind = z.enum(["PAGE","FORM","GUIDE","EVENT","ARTICLE","FAQ","SETTINGS"]);
export const enquiryCategories = ["Membership and borrowing","Resources and document supply","Research support","Website assistance","General enquiry"] as const;
export const enquiryStatuses = ["NEW","IN_PROGRESS","RESOLVED"] as const;
export const enquirySchema = z.object({
 kind: z.enum(["CONTACT","FEEDBACK"]), name: short.min(2), email: z.email().max(254),
 faculty: short, category: z.enum(enquiryCategories), subject: short.min(3),
 message: z.string().trim().min(10).max(4000), website: short.default(""),
});
export function relativeDate(now = new Date()) {
 return new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit"}).format(now);
}
export function isUpcoming(event: SiteData<"EVENT">, today = relativeDate()) {
 return (event.endDate || event.date) >= today;
}
export function registrationOpen(event: SiteData<"EVENT">, today = relativeDate()) {
 return isUpcoming(event, today) && !!event.registrationUrl && event.registrationDeadline >= today;
}
export function mediaReferences(value: unknown, publicOnly = false) {
 const refs = new Map<string, "image" | "document" | "conflict">();
 function walk(item: unknown) {
  if (!item || typeof item !== "object" || publicOnly && "visible" in item && item.visible === false) return;
  const homeOrder = publicOnly && "homeOrder" in item && Array.isArray(item.homeOrder) ? item.homeOrder : null;
  for (const [key, child] of Object.entries(item)) {
   const homeSection = homepageMediaSections[key];
   if (homeOrder && homeSection && !homeOrder.includes(homeSection)) continue;
   const image = key === "imageId" || !publicOnly && (key === "originalImageId" || key === "uploadedImageId");
   if (publicOnly && key === "imageId" && "imageVisible" in item && item.imageVisible===false) continue;
   if (typeof child === "string" && child && (key === "mediaId" || image)) {
    const type = image ? "image" : "document";
    const previous = refs.get(child);
    refs.set(child, previous && previous !== type ? "conflict" : type);
   } else if (typeof child === "object") walk(child);
  }
 }
 walk(value);
 return refs;
}

const homepageMediaSections:Partial<Record<string,(typeof homeSections)[number]>> = {
 banners:"Hero",quickLinks:"Quick access",serviceLinks:"Services",highlights:"Highlights",
 announcements:"Announcements",homeBlocks:"Content",
};
