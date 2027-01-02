import {BookOpen,Archive,Database,Newspaper,FileText,Download,Search,ShieldCheck,ArrowUpRight} from "lucide-react";
const icons={book:BookOpen,archive:Archive,database:Database,journal:Newspaper,file:FileText,download:Download,search:Search,shield:ShieldCheck};
export function ResourceIcon({name,size=25}:{name:string;size?:number}){const Icon=icons[name as keyof typeof icons]||ArrowUpRight;return <Icon size={size} strokeWidth={1.7}/>}
