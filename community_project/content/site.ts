export type PageRecord = {slug:string; title:string; intro:string; sections:{title:string; body:string}[]; icon?:string; source?:string; links?:{label:string;href:string}[]; category:string};
export const site = {
  name:"SUSL Library",
  university:"Sabaragamuwa University of Sri Lanka",
  tagline:"Discover knowledge. Shape your future.",
  description:"Find the books, digital resources and research support you need to learn, explore and succeed.",
  address:"P.O. Box 02, Belihuloya 70140, Sri Lanka",
  phone:"+94 45 228 0045",
  email:"library@lib.sab.ac.lk",
  heroImage:"/campus-banner.png",
  officialLogo:"/official-logo.png",
  official:"https://www.sab.ac.lk/lib/",
  universityUrl:"https://www.sab.ac.lk/",
  facebook:"https://www.facebook.com/susl.library/",
  youtube:"https://www.youtube.com/channel/UChEUlfiIj14QXCVh3_sAdiA",
};
const official=(slug:string)=>"https://www.sab.ac.lk/lib/"+slug;
export const nav = [
 {label:"About",items:[["About the Library","about"],["Vision & Mission","vision-mission"],["Librarian’s Message","librarian"],["Library Network","branches"],["History","history"],["Staff Directory","staff"],["Opening Hours","opening-hours"],["Location & Structure","location"]]},
 {label:"Find Resources",items:[["Library Catalogue","catalogue"],["E-Repository","repository"],["E-Databases","databases"],["E-Journals","journals"],["E-Books & Open Access","ebooks"],["Past Examination Papers","past-papers"],["Physical Collections","collections"],["Government Publications","government-publications"]]},
];
const page=(slug:string,title:string,category:string,intro:string,body:string,source?:string,links?:PageRecord["links"]):PageRecord=>({slug,title,category,intro,sections:[{title:"Overview",body}],source:source?official(source):undefined,links});
export const pages:PageRecord[] = [
 page("about","About the Library","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("vision-mission","Vision & Mission","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("librarian","Librarian’s Message","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("branches","Library Network","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("history","History","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("staff","Staff Directory","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("opening-hours","Opening Hours","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("location","Location & Structure","About","",""), // Route identity only; published content is stored in PostgreSQL.
 page("catalogue","Library Catalogue","Find Resources","Search the collection using the existing Online Public Access Catalogue.","The catalogue is managed by Koha. Search requests go to the public catalogue, which supplies authoritative bibliographic and availability information.",""),
 page("repository","E-Repository","Find Resources","Explore research and institutional publications.","Search the university’s repository through its existing public search portal.",""),
 page("databases","E-Databases","Find Resources","Discover scholarly databases and licensed resources.","The library publishes a list of electronic databases. Access arrangements vary by database and institution; consult the library for the current subscriptions and off-campus access.","e-databases"),
 page("journals","E-Journals","Find Resources","Explore scholarly journals and publications.","Use the library’s journal and open-access resource listings to find research materials.","e-journals",[{label:"Open-access journals",href:official("free-online-journals")}]),
 page("ebooks","E-Books & Open Access","Find Resources","Explore digital books and open educational materials.","The university maintains lists of electronic books and openly accessible book collections. Access conditions vary by provider.","e-books",[{label:"Open-access books",href:official("oa-books")}]),
 page("past-papers","Past Examination Papers","Find Resources","Find examination material for your studies.","Past examination papers are listed among the library's periodical collections. Ask the library about the current digital or physical access arrangements.","periodicals"),
 page("collections","Physical Collections","Find Resources","Discover lending, reference and special collections.","The library maintains distinct lending, reference, permanent reference and periodical collections for different study and research needs.","lending-section",[{label:"Lending section",href:official("lending-section")},{label:"Reference section",href:official("reference-section")},{label:"Permanent reference",href:official("pr-section")},{label:"Periodicals",href:official("periodicals")},{label:"Other collections",href:official("other-collections")}]),
 page("government-publications","Government Publications","Find Resources","Explore government information resources.","Browse the library's published resource directory for government publications.","government-publications"),
];
export const quickLinks = [
 {title:"Library Catalogue",desc:"Find books & check availability",href:"/catalogue",icon:"book"},
 {title:"E-Repository",desc:"Explore university research",href:"/repository",icon:"archive"},
 {title:"E-Databases",desc:"Access scholarly resources",href:"/databases",icon:"database"},
 {title:"E-Journals",desc:"Explore academic journals",href:"/journals",icon:"journal"},
 {title:"Past Papers",desc:"Find examination resources",href:"/past-papers",icon:"file"},
 {title:"Useful Forms",desc:"Download library documents",href:"/downloads",icon:"download"},
];
export const services = [
 {title:"Borrowing & membership",desc:"Learn how to join and use the collections.",href:"/membership",icon:"book"},
 {title:"Research support",desc:"Find help with scholarly work and discovery.",href:"/research",icon:"search"},
 {title:"Document supply",desc:"Request help accessing academic publications.",href:"/document-supply",icon:"file"},
 {title:"Turnitin",desc:"Academic integrity and similarity checking.",href:"/turnitin",icon:"shield"},
];
export const highlights = [
 {title:"Explore the library collections",category:"Resources",desc:"Discover the lending, reference and periodical collections.",href:"/collections"},
 {title:"Make the most of digital resources",category:"E-resources",desc:"Find e-books, databases and electronic journals.",href:"/databases"},
 {title:"Research and publication assistance",category:"Research",desc:"Discover research tools and library consultation services.",href:"/research"},
];
