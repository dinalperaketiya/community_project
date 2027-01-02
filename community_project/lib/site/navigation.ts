import {cache} from "react";
import {nav} from "../../content/site";
import type {Role} from "@prisma/client";
import {publishedNavigation} from "../cms/repository";
import {isSettingHiddenFor, settings} from "../resources/service";
import {publicArticles, publicEntries, publicSitePages, publishedSettings} from "./repository";

export type NavLink = {label:string;href:string};
export type NavGroup = {label:string;items:NavLink[]};

export const websiteNavigation = cache(async (role?:Role) => {
 const [site,about,milestone,resources,articles,guides] = await Promise.all([
  publishedSettings(),publishedNavigation(),publicSitePages(),settings(),
  publicArticles(),publicEntries("GUIDE"),
 ]);
 const active = new Set([
  "/","/search","/account",
  ...about.map(row=>"/"+row.slug),
  ...milestone.map(row=>"/"+row.key),
  ...(nav.find(group=>group.label==="Find Resources")?.items||[]).map(([,slug])=>"/"+slug),
  ...articles.map(row=>"/news/"+row.key),
  ...guides.map(row=>"/research/guides/"+row.key),
 ]);
 const isVisible = ({href}:NavLink) => {
  if (!href.startsWith("/")) return true;
  const path = href.split("#",1)[0];
  return active.has(path)&&!isSettingHiddenFor(resources[path.slice(1)],role);
 };
 const linksFor = (source:string):NavLink[] => {
  if (source==="About") return about.map(row=>({label:row.label,href:"/"+row.slug}));
  if (source==="Find Resources") return (nav.find(group=>group.label===source)?.items||[])
   .map(([name,slug],i)=>({label:resources[slug]?.title||name,href:"/"+slug,order:resources[slug]?.order??i+100}))
   .sort((a,b)=>a.order-b.order);
  return milestone.filter(row=>row.data.group===source).map(row=>({label:row.data.navLabel,href:"/"+row.key}));
 };
 const navigation = site.navigation.map(group=>({
  label:group.label,items:[...linksFor(group.source).filter(link=>!group.items.some(item=>item.href===link.href)),...group.items].filter(isVisible),
 })).filter(group=>group.items.length);
 return {site,navigation,isVisible};
});
