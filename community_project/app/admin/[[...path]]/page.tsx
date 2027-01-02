import {redirect} from "next/navigation";
import {currentAdmin} from "../../../lib/auth";
import Dashboard from "../../../components/admin/dashboard";
export const dynamic="force-dynamic";
export const metadata={title:"Library Administration",robots:{index:false,follow:false}};
export default async function Admin({params}:{params:Promise<{path?:string[]}>}){
 const user=await currentAdmin();if(!user)redirect("/admin/login");const {path}=await params;
 if(path?.[0]==="users")redirect("/admin/access-control");
 if((path?.[0]==="access-control"||["resources-faculties","resources-units","resources-semesters","resources-subjects","resources-resource-settings","site-inbox","site-settings"].includes(path?.[0]||""))&&user.role!=="ADMIN")redirect("/admin");
 return <Dashboard user={user} path={path||[]}/>;
}
