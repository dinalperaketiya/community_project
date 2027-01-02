import {currentAdmin} from "../../../../lib/auth";
import {settings} from "../../../../lib/resources/service";
import {publishedSettings} from "../../../../lib/site/repository";
import {integration} from "../../../../lib/integrations";

export async function GET() {
 const user = await currentAdmin();
 const [site,resources] = await Promise.all([publishedSettings(),settings(user?.role,true)]);
 return Response.json({
  catalogue:site.integrations.kohaSearch||resources.catalogue?.url||integration.kohaSearch,
  catalogueHome:site.integrations.kohaCatalogue||integration.kohaCatalogue,
  repository:site.integrations.repositorySearch||resources.repository?.url||integration.repositorySearch,
  repositoryHome:site.integrations.repository||integration.repository,
 },{headers:{"Cache-Control":"private, no-store"}});
}
