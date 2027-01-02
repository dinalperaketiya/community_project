import {redirect} from "next/navigation";
import {currentAdmin} from "../../../lib/auth";
import {dashboardArea,permits} from "../../../lib/accounts/permissions";
import Dashboard from "../../../components/admin/dashboard";
export const dynamic="force-dynamic";
export const metadata={title:"Library Administration",robots:{index:false,follow:false}};
export default async function Admin({params}:{params:Promise<{path?:string[]}>}){
 const user=await currentAdmin();if(!user)redirect("/login");const {path}=await params;
 if(path?.[0]==="users")redirect("/admin/access-control");
 const area=dashboardArea(path?.[0]||"");
 if(area&&!permits(user,area))redirect("/admin");

 return <Dashboard user={user} path={path||[]}/>;
}
