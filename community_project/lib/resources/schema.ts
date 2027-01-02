import {z} from 'zod';
export const kinds=['DATABASE','JOURNAL','EBOOK','COLLECTION','GOVERNMENT','SETTING'] as const;
const short=z.string().trim().max(240);const body=z.string().trim().max(12000);
function isSafeHttpUrl(s:string){try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&![...u.searchParams.keys()].some(k=>/^(password|passwd|secret|token|api_key|apikey|credential)$/i.test(k))}catch{return false}}
export const webUrl=z.union([z.literal(''),z.url().refine(isSafeHttpUrl,'Use a public HTTP or HTTPS URL without embedded credentials')]);
export const linkUrl=z.union([z.literal(''),z.string().trim().regex(/^\/(?!\/)[^\s]*$/,'Use a valid relative path'),z.url().refine(isSafeHttpUrl,'Use a public HTTP or HTTPS URL without embedded credentials')]);
export const relatedLink=z.object({label:short.min(1),href:linkUrl.refine(Boolean,'Enter a link URL or path')});
export const resourceData=z.object({title:short.min(1),description:body,category:short,author:short,publisher:short,isbn:short,url:webUrl,sourceUrls:z.array(webUrl).max(20),relatedLinks:z.array(relatedLink).max(20).optional(),access:body,reviewNotes:body,order:z.number().int().min(0).max(9999),imageId:short,originalImageId:short.optional(),uploadedImageId:short.optional(),documentId:short,visibility:z.enum(['PUBLIC','STAFF_ONLY','ADMIN_ONLY']),startingYear:z.number().int().min(1900).max(new Date().getFullYear()).optional(),pageKey:short.optional(),hidden:z.boolean().optional()});
export type ResourceData=z.infer<typeof resourceData>;
export const emptyResource:ResourceData={title:'',description:'',category:'',author:'',publisher:'',isbn:'',url:'',sourceUrls:[],relatedLinks:[],access:'',reviewNotes:'',order:0,imageId:'',documentId:'',visibility:'ADMIN_ONLY'};
export const subjectInput=z.object({facultyId:short.min(1),semesterId:short.nullable(),unitId:short.nullable(),code:short,name:short.min(1),sourceUrls:z.array(webUrl).max(20),reviewNotes:body,status:z.enum(['DRAFT','PUBLISHED','ARCHIVED']),order:z.number().int().min(0).max(9999)});
export const paperInput=z.object({subjectId:short.min(1),assetId:short.min(1),year:z.number().int().min(1900).max(new Date().getFullYear()),academicYear:short,examType:z.enum(['Final','Mid-semester','Repeat','Supplementary','Other']),sitting:short.min(1),description:body,visibility:z.enum(['PUBLIC','STAFF_ONLY','ADMIN_ONLY'])});
export const normalize=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase();
export function subjectIdentity(s:{facultyId:string;semesterId:string|null;unitId:string|null;code:string;name:string}){return [s.facultyId,s.semesterId||'?',s.unitId||'',normalize(s.code||s.name)].join('|')}
export const paperIdentity=(p:z.infer<typeof paperInput>)=>[p.subjectId,p.year,p.examType,normalize(p.sitting)].join('|');
export function resourceMediaIds(data:ResourceData,activeOnly=false){return [...new Set([data.imageId,data.documentId,...(!activeOnly?[data.originalImageId,data.uploadedImageId]:[])].filter((id):id is string=>!!id))]}
