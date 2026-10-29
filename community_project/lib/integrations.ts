export const integration = {
  kohaSearch: process.env.NEXT_PUBLIC_KOHA_SEARCH_URL || "http://opac.lib.sab.ac.lk/cgi-bin/koha/opac-search.pl",
  kohaCatalogue: process.env.NEXT_PUBLIC_KOHA_CATALOGUE_URL || "http://opac.lib.sab.ac.lk/",
  kohaLogin: process.env.NEXT_PUBLIC_KOHA_LOGIN_URL || "",
  repositorySearch: process.env.NEXT_PUBLIC_REPOSITORY_SEARCH_URL || "http://repo.lib.sab.ac.lk:8080/xmlui/discover",
  repository: process.env.NEXT_PUBLIC_REPOSITORY_URL || "http://repo.lib.sab.ac.lk:8080/xmlui/",
};
export function secureLoginUrl(): string | null {
  try {
    const url = new URL(integration.kohaLogin);
    return url.protocol === "https:" ? url.href : null;
  } catch { return null; }
}
