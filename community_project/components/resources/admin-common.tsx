"use client";
import type {ReactNode} from 'react';
export async function resourceApi<T=unknown>(path:string,method='GET',body?:unknown):Promise<T>{const r=await fetch('/api/resources/admin/'+path,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();if(!r.ok){if(r.status===401)window.location.assign('/admin/login');throw new Error(data.error+(data.issues?' '+data.issues.map((i:{path:string[];message:string})=>i.path.join('.')+': '+i.message).join('; '):''))}return data}
export function Field({label,children}:{label:string;children:ReactNode}){return <label>{label}{children}</label>}
export function Status({published,archived}:{published?:boolean;archived?:boolean}){return <span className={'status-pill '+(published&&!archived?'published':'draft')}>{archived?'Archived':published?'Published':'Draft'}</span>}
export type Faculty={id:string;name:string;slug:string;order:number;archived:boolean};
export type Unit={id:string;facultyId:string;name:string;kind:string;order:number;archived:boolean};
export type Semester={id:string;facultyId:string;name:string;number:number;order:number;archived:boolean};
export type Subject={id:string;facultyId:string;semesterId:string|null;unitId:string|null;code:string;name:string;sourceUrls:string[];reviewNotes:string;status:string;order:number;faculty?:Faculty;semester?:Semester;unit?:Unit};
export type Taxonomy={faculties:Faculty[];units:Unit[];semesters:Semester[];subjects:Subject[]};
export type AdminProps={role:string;module:string};
