import {CalendarDays, FileText, Globe, HandHelping, Inbox, Mail, Microscope, Newspaper, Settings} from "lucide-react";
import type {groups, SiteKind} from "../../lib/site/schema";

type Group = (typeof groups)[number];
export type AdminSection = {id:string;title:string;description:string;icon:typeof Globe;entries:{kind:SiteKind;label:string}[];group?:Group;adminOnly?:boolean};

export const adminSections:AdminSection[] = [
 {id:"site-services",title:"Library Services",description:"Maintain service pages, borrowing policies and downloadable forms.",icon:HandHelping,group:"Library Services",entries:[{kind:"PAGE",label:"Service pages"},{kind:"FORM",label:"Downloadable forms"}]},
 {id:"site-research",title:"Research Support",description:"Maintain support pages, research guides, workshops and webinars.",icon:Microscope,group:"Research Support",entries:[{kind:"PAGE",label:"Support pages"},{kind:"GUIDE",label:"Research guides"},{kind:"EVENT",label:"Workshops and webinars"}]},
 {id:"site-news",title:"News & Projects",description:"Maintain project pages and publish library articles.",icon:Newspaper,group:"News & Projects",entries:[{kind:"PAGE",label:"News and project pages"},{kind:"ARTICLE",label:"Articles and project updates"}]},
 {id:"site-help",title:"Help & Contact",description:"Maintain contact and feedback pages and frequently asked questions.",icon:Mail,group:"Help & Contact",entries:[{kind:"PAGE",label:"Help pages"},{kind:"FAQ",label:"FAQs"}]},
 {id:"site-inbox",title:"Enquiry Inbox",description:"Review contact enquiries and feedback, assign a status and write internal notes.",icon:Inbox,adminOnly:true,entries:[]},
 {id:"site-settings",title:"Website Settings",description:"Manage the homepage, navigation, branding, footer, contact details and approved integrations.",icon:Settings,adminOnly:true,entries:[{kind:"SETTINGS",label:"Website settings"}]},
];
export const entryIcon = {PAGE:FileText,FORM:FileText,GUIDE:FileText,EVENT:CalendarDays,ARTICLE:Newspaper,FAQ:Mail,SETTINGS:Settings};
