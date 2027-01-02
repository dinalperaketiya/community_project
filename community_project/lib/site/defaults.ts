import {highlights, quickLinks, services, site} from "../../content/site";
import {groups, homeSections, type Block, type SiteData, type SiteKind, type SiteSettings} from "./schema";

export const defaultSettings: SiteSettings = {
 title: site.name, metadataTitle: site.name + " | " + site.university,
 metadataDescription: "Discover books, digital resources, library services and research support at Sabaragamuwa University of Sri Lanka.",
 university: site.university, logo: {imageId: "", caption: "Main Library — " + site.university},
 universityUrl: site.universityUrl, officialUrl: site.official, staffUrl: "",
 contact: {address: site.address, phone: site.phone, email: site.email},
 navigation: (["About", "Find Resources", ...groups] as const).map(source => ({label: source, source, items: []})),
 footer: [
  {label:"Explore",items:[{label:"Library catalogue",href:"/catalogue"},{label:"E-Repository",href:"/repository"},{label:"E-Databases",href:"/databases"},{label:"Past papers",href:"/past-papers"},{label:"Collections",href:"/collections"}]},
  {label:"Library information",items:[{label:"Opening hours",href:"/opening-hours"},{label:"Library network",href:"/branches"},{label:"Membership",href:"/membership"},{label:"Staff directory",href:"/staff"}]},
  {label:"Get in touch",items:[{label:"Contact us",href:"/contact"},{label:"Feedback",href:"/feedback"}]},
 ],
 socials: [{label:"Facebook",href:site.facebook},{label:"YouTube",href:site.youtube}],
 homeOrder: [...homeSections],
 banners: [{eyebrow:"Welcome to the university library",title:"Discover knowledge.",emphasis:"Shape your future.",body:site.description,imageId:"",linkLabel:"",href:""}],
 hoursTitle:"Main Library", hoursCaption:"Regular opening hours",
 quickHeading:"Explore library resources", quickIntro:"Find the information you need, wherever you are.",
 quickLinks:quickLinks.map(item=>({title:item.title,body:item.desc,href:item.href,icon:item.icon,imageId:""})),
 servicesHeading:"Here to support your next step.", servicesIntro:"From your first day on campus to your next publication, the library is your partner in learning.",
 serviceLinks:services.map(item=>({title:item.title,body:item.desc,href:item.href,icon:item.icon,imageId:""})),
 highlightsHeading:"Library highlights", highlightsIntro:"Discover the services and collections available to you.",
 highlights:highlights.map((item,index)=>({title:item.title,body:item.desc,href:item.href,icon:["book","database","search"][index],imageId:""})),
 announcementsHeading:"Announcements", announcements:[],
 visitTitle:"Visit our libraries", visitIntro:"Main Library and faculty libraries across the university.",
 visitLink:{label:"Library network",href:"/branches"}, homeBlocks:[],
 integrations:{kohaSearch:"",kohaCatalogue:"",kohaLogin:"",repositorySearch:"",repository:""},
 sourceUrls:["https://www.sab.ac.lk/lib/node/1","https://www.sab.ac.lk/lib/contact-us"], reviewNotes:"",
};

export const blockTemplates: {[K in Block["kind"]]: Extract<Block,{kind:K}>} = {
 heading:{kind:"heading",title:"Heading",visible:true},
 richText:{kind:"richText",title:"Text",visible:true,body:""},
 image:{kind:"image",title:"Image",visible:true,imageId:"",caption:""},
 gallery:{kind:"gallery",title:"Image gallery",visible:true,images:[]},
 table:{kind:"table",title:"Table",visible:true,columns:["Column 1","Column 2"],rows:[]},
 list:{kind:"list",title:"List",visible:true,ordered:false,items:[]},
 card:{kind:"card",title:"Information card",visible:true,body:"",href:""},
 notice:{kind:"notice",title:"Notice",visible:true,body:""},
 link:{kind:"link",title:"External link",visible:true,href:""},
 document:{kind:"document",title:"Downloadable document",visible:true,label:"Download",mediaId:"",href:""},
 accordion:{kind:"accordion",title:"Accordion",visible:true,items:[]},
 button:{kind:"button",title:"Call to action",visible:true,href:""},
};
const core = {title:"",summary:"",sourceUrls:[],reviewNotes:""};
const seo = {seoTitle:"",seoDescription:""};
const media = {imageId:"",attachments:[]};
export const templates: {[K in SiteKind]: SiteData<K>} = {
 PAGE:{...core,...seo,group:"Library Services",navLabel:"",order:0,visible:true,blocks:[]},
 FORM:{...core,category:"",order:0,label:"Download form",mediaId:"",href:""},
 GUIDE:{...core,...seo,...media,category:"",links:[],blocks:[]},
 EVENT:{...core,...media,category:"",date:"",endDate:"",registrationUrl:"",registrationDeadline:"",venue:"",blocks:[]},
 ARTICLE:{...core,...seo,...media,section:"news",category:"",department:"",publicationDate:"",featured:false,gallery:[],blocks:[]},
 FAQ:{...core,category:"",answer:"",order:0,visible:true},
 SETTINGS:defaultSettings,
};
