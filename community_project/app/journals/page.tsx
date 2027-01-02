import ResourcePage,{resourcePageMetadata} from "../../components/resources/resource-page";
export const dynamic="force-dynamic";
export function generateMetadata(){return resourcePageMetadata("journals")}
export default function Page(){return <ResourcePage pageKey="journals"/>}
