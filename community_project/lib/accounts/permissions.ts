export const roles = ["SUPER_ADMIN","ADMIN","LIBRARIAN","CONTENT_EDITOR"] as const;
export type AccountRole = (typeof roles)[number];
export const roleLabels:Record<AccountRole,string> = {
 SUPER_ADMIN:"Super administrator",ADMIN:"Administrator",LIBRARIAN:"Librarian",CONTENT_EDITOR:"Content editor",
};

export const areaLabels = {
 about:"About pages",services:"Library services",research:"Research support",news:"News and projects",contact:"Contact pages and FAQs",
 resources:"Electronic resources and collections",papers:"Past examination papers",taxonomy:"Faculties, semesters and subjects",
 media:"Media library",sources:"Source review",inbox:"Enquiry inbox",settings:"System and website settings",audit:"Activity history",users:"User management",
} as const;
export type Area = keyof typeof areaLabels;
export const areas = Object.keys(areaLabels) as [Area,...Area[]];
export type AccountAccess = {role:AccountRole;permissionExclusions:readonly string[]};
const editorial:Area[] = ["about","services","research","news","contact","resources","papers","media","sources"];
const defaults:Record<AccountRole,readonly Area[]> = {
 SUPER_ADMIN:areas,ADMIN:areas.filter(area=>area!=="users"),
 LIBRARIAN:[...editorial,"taxonomy","inbox","audit"],CONTENT_EDITOR:editorial,
};
export function roleAreas(role:AccountRole) {return defaults[role]}
export function permits(user:AccountAccess,area:Area,level:"edit"|"publish"="edit") {
 return !!defaults[user.role]?.includes(area) && !user.permissionExclusions.includes(area)
  && (level!=="publish"||user.role!=="CONTENT_EDITOR");
}
export function elevated(role?:AccountRole) {return role==="ADMIN"||role==="SUPER_ADMIN"}

export const groupAreas = {"Library Services":"services","Research Support":"research","News & Projects":"news","Help & Contact":"contact"} as const;
export function siteArea(kind:string,data?:unknown):Area|undefined {
 switch(kind) {
  case "PAGE": {
   const group=data&&typeof data==="object"&&"group" in data?String(data.group):"";
   return Object.hasOwn(groupAreas,group)?groupAreas[group as keyof typeof groupAreas]:undefined;
  }
  case "FORM":return "services";
  case "GUIDE":
  case "EVENT":return "research";
  case "ARTICLE":return "news";
  case "FAQ":return "contact";
  case "SETTINGS":return "settings";
 }
}
const dashboardAreas:Record<string,Area> = {
 pages:"about",media:"media",sources:"sources",audit:"audit","access-control":"users",users:"users",
 "site-help":"contact","site-services":"services","site-research":"research","site-news":"news",
 "site-inbox":"inbox","site-settings":"settings","resources-resource-settings":"settings",
 "resources-past-papers":"papers","resources-faculties":"taxonomy","resources-units":"taxonomy",
 "resources-semesters":"taxonomy","resources-subjects":"taxonomy",
};
export function dashboardArea(tab:string):Area|undefined {
 return dashboardAreas[tab] || (tab.startsWith("resources-")?"resources":undefined);
}
