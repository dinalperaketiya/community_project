import {currentAdmin} from "../../../../lib/auth";
import {settings} from "../../../../lib/resources/service";
import {publishedSettings} from "../../../../lib/site/repository";
import {integration} from "../../../../lib/integrations";

import {kohaDiscovery} from "../../../../lib/koha";

export async function GET() {
 const user = await currentAdmin();
 const [site,resources] = await Promise.all([publishedSettings(),settings(user?.role,true)]);
 const koha=kohaDiscovery();
 return Response.json({
  catalogue:koha.search||site.integrations.kohaSearch||resources.catalogue?.url||integration.kohaSearch,
  catalogueHome:koha.catalogue||site.integrations.kohaCatalogue||integration.kohaCatalogue,
  repository:site.integrations.repositorySearch||resources.repository?.url||integration.repositorySearch,
  repositoryHome:site.integrations.repository||integration.repository,
 },{headers:{"Cache-Control":"private, no-store"}});
}
