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
  mainHours:"8:30 am – 5:30 pm",
  facebook:"https://www.facebook.com/susl.library/",
  youtube:"https://www.youtube.com/channel/UChEUlfiIj14QXCVh3_sAdiA",
};
const official=(slug:string)=>"https://www.sab.ac.lk/lib/"+slug;
export const hours = [
 {name:"Main Library",weekdays:"8:30 am – 5:30 pm",saturday:"8:30 am – 4:30 pm",sunday:"Closed",note:"Extended weekday hours during study leave and examinations; Sunday may open 8:15 am–12:15 pm."},
 {name:"Agricultural Sciences Library",weekdays:"8:00 am – 6:00 pm",saturday:"8:00 am – 5:00 pm",sunday:"Closed",note:"Exam-period hours may vary."},
 {name:"Management Studies Library",weekdays:"8:00 am – 4:00 pm",saturday:"Closed",sunday:"Closed",note:"Exam-period hours may vary."},
 {name:"Medicine Library",weekdays:"8:00 am – 4:00 pm",saturday:"Closed",sunday:"Closed",note:"Exam-period hours may vary."},
];
export const nav = [
 {label:"About",items:[["About the Library","about"],["Vision & Mission","vision-mission"],["Librarian’s Message","librarian"],["Library Network","branches"],["History","history"],["Staff Directory","staff"],["Opening Hours","opening-hours"],["Location & Structure","location"]]},
 {label:"Find Resources",items:[["Library Catalogue","catalogue"],["E-Repository","repository"],["E-Databases","databases"],["E-Journals","journals"],["E-Books & Open Access","ebooks"],["Past Examination Papers","past-papers"],["Physical Collections","collections"],["Government Publications","government-publications"]]},
 {label:"Library Services",items:[["Membership","membership"],["Borrowing & Regulations","borrowing"],["Fines & Lost Items","fines"],["Document Supply","document-supply"],["Digital Document Delivery","digital-delivery"],["Useful Forms","downloads"],["Other Services","other-services"]]},
 {label:"Research Support",items:[["Research Support","research"],["Turnitin","turnitin"],["Publication Support","publication"],["Workshops & Orientation","training"],["Consultations","consultations"]]},
 {label:"News & Projects",items:[["Library News","news"],["Human Library Project","human-library"],["Community Outreach","outreach"],["Quality Assurance","quality"]]},
 {label:"Help & Contact",items:[["Contact Us","contact"],["Frequently Asked Questions","faq"],["Feedback","feedback"]]},
];
const page=(slug:string,title:string,category:string,intro:string,body:string,source?:string,links?:PageRecord["links"]):PageRecord=>({slug,title,category,intro,sections:[{title:"Overview",body}],source:source?official(source):undefined,links});
export const pages:PageRecord[] = [
 page("about","About the Library","About","A place to learn, discover and exchange ideas.","SUSL Library supports learning, teaching and research with print and electronic collections, reader services and academic information support. Its network includes the Main Library and three faculty libraries.","vision-and-mission"),
 page("vision-mission","Vision & Mission","About","Knowledge and information for the university community.","The library aims to connect its community to information on campus and remotely, while supporting independent learning, research, critical thinking and creativity. See the university's published vision and mission for the official wording.","vision-and-mission"),
 page("librarian","Librarian’s Message","About","A welcome from the library leadership.","Read the current official message from the Librarian on the university website. This space is ready for an approved message and portrait.","librarians-message"),
 page("branches","Library Network","About","Four libraries supporting the university's academic community.","The library network comprises the Main Library, Faculty of Agricultural Sciences Library, Faculty of Management Studies Library and Faculty of Medicine Library.","library-network"),
 page("history","History","About","Discover the development of SUSL Library.","The official history records the development of library facilities and collections. Refer to the university's published account until an approved history is migrated.","history"),
 page("staff","Staff Directory","About","Find the right library team for your enquiry.","The library publishes directories for its academic, administrative and paraprofessional staff. Use the official listings for current staff details.","accprofile",[{label:"Academic staff",href:official("accprofile")},{label:"Administrative staff",href:official("adp")},{label:"Paraprofessional staff",href:official("parapprofiles")}]),
 page("opening-hours","Opening Hours","About","Plan your visit to one of our libraries.","Regular library hours are listed below. Poya days, public holidays, study leave and examinations may change the schedule.","opening-hours"),
 page("location","Location & Structure","About","Find the Main Library at Belihuloya.","The Main Library is located at Sabaragamuwa University of Sri Lanka in Belihuloya. For details of the building and layout, consult the official location page.","location"),
 page("catalogue","Library Catalogue","Find Resources","Search the collection using the existing Online Public Access Catalogue.","The catalogue is managed by Koha. Search requests go to the public catalogue, which supplies authoritative bibliographic and availability information.",""),
 page("repository","E-Repository","Find Resources","Explore research and institutional publications.","Search the university’s repository through its existing public search portal.",""),
 page("databases","E-Databases","Find Resources","Discover scholarly databases and licensed resources.","The library publishes a list of electronic databases. Access arrangements vary by database and institution; consult the library for the current subscriptions and off-campus access.","e-databases"),
 page("journals","E-Journals","Find Resources","Explore scholarly journals and publications.","Use the library’s journal and open-access resource listings to find research materials.","e-journals",[{label:"Open-access journals",href:official("free-online-journals")}]),
 page("ebooks","E-Books & Open Access","Find Resources","Explore digital books and open educational materials.","The university maintains lists of electronic books and openly accessible book collections. Access conditions vary by provider.","e-books",[{label:"Open-access books",href:official("oa-books")}]),
 page("past-papers","Past Examination Papers","Find Resources","Find examination material for your studies.","Past examination papers are listed among the library's periodical collections. Ask the library about the current digital or physical access arrangements.","periodicals"),
 page("collections","Physical Collections","Find Resources","Discover lending, reference and special collections.","The library maintains distinct lending, reference, permanent reference and periodical collections for different study and research needs.","lending-section",[{label:"Lending section",href:official("lending-section")},{label:"Reference section",href:official("reference-section")},{label:"Permanent reference",href:official("pr-section")},{label:"Periodicals",href:official("periodicals")},{label:"Other collections",href:official("other-collections")}]),
 page("government-publications","Government Publications","Find Resources","Explore government information resources.","Browse the library's published resource directory for government publications.","government-publications"),
 page("membership","Library Membership","Library Services","Find eligibility and borrowing entitlements.","Registered internal students are eligible for membership while enrolled. Staff and other readers have separate eligibility arrangements. The university identity card is required for library transactions.","library-membership"),
 page("borrowing","Borrowing & Regulations","Library Services","Understand how to use library services responsibly.","Follow the library’s circulation rules, protect materials, and observe reading-room regulations. Individual loan limits and renewal options depend on your membership and the existing library system.","rules-regulations"),
 page("fines","Fines & Lost Items","Library Services","Information on overdue items and replacement procedures.","Review the official policy for fines and lost or damaged materials. Your account and current charges are maintained in Koha.","fines-and-lost-items"),
 page("document-supply","Document Supply Service","Library Services","Request academic material that is unavailable locally.","The library participates in document supply arrangements for eligible academics. Contact the librarian for eligibility, application and current availability.","",[{label:"Document delivery service",href:"https://lib.cmb.ac.lk/document-delivery-service/"}]),
 page("digital-delivery","Digital Document Delivery","Library Services","Get assistance accessing library material remotely.","Identify the material in the public catalogue and contact the library about the appropriate digital delivery procedure. Service eligibility and copying limits apply.",""),
 page("downloads","Useful Forms","Library Services","Access forms and guidance published by the library.","Use the official library forms page for the latest approved documents.","useful-forms"),
 page("other-services","Other Services","Library Services","Explore the library’s reader assistance and facilities.","Ask the library about available facilities, document assistance and other reader services.","other-services"),
 page("research","Research Support","Research Support","Support for scholarly discovery, evaluation and publication.","Explore assistance with finding literature, referencing, publication and the responsible use of research tools. Contact the library for available sessions and eligibility.","consultations"),
 page("turnitin","Turnitin","Research Support","Similarity checking and academic integrity support.","The library provides information about Turnitin access for eligible users. Use approved account arrangements and consult staff if you need support.","",[{label:"Turnitin website",href:"https://www.turnitin.com/"}]),
 page("publication","Publication Support","Research Support","Guidance for scholarly publications and identifiers.","The official library website points authors toward Sri Lanka's ISBN, ISSN and ISMN services. Consult library staff about the appropriate publishing arrangements.","",[{label:"ISBN portal",href:"https://www.isbn.lk/"}]),
 page("training","Workshops & Orientation","Research Support","Build the skills to use library resources confidently.","The library publishes information on training, workshops and orientation. Contact staff for the next confirmed session.","libraining",[{label:"Orientation programmes",href:official("orientation")}]),
 page("consultations","Consultations","Research Support","Ask library staff for academic information support.","Library consultations can assist students and researchers in identifying resources. Contact the library to confirm an appointment and available services.","consultations"),
 page("news","Library News","News & Projects","Updates, announcements and library initiatives.","Explore the library’s published news and official social channels for current announcements. No new dates or news items have been invented for this prototype.",""),
 page("human-library","Human Library Project","News & Projects","Learn about the university’s human library initiative.","The official project page describes the library initiative and its activities.","hlp"),
 page("outreach","Community Outreach","News & Projects","Library engagement beyond campus.","Explore the university’s published library outreach activities and programmes.","comout"),
 page("quality","Quality Assurance","News & Projects","Library quality assurance and development.","The Library Quality Assurance Cell publishes information about its activities and improvement processes.","lqac",[{label:"Activities",href:official("activities")}]),
 page("contact","Contact Us","Help & Contact","We are here to help with your library enquiries.","Contact the Main Library at Belihuloya by telephone or email. For current branch-specific contacts, use the official contact page.","contact-us"),
 page("faq","Frequently Asked Questions","Help & Contact","Find answers to common library questions.","For personal account or overdue details, use your existing Koha account. The library can assist with membership, borrowing, resource access and other enquiries.",""),
 page("feedback","Feedback","Help & Contact","Help us improve library services.","Email your suggestions to the library. A locally managed feedback form and secure submission workflow can be added with the administration system.",""),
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
export const faq = [
 ["How do I find a book?","Use the Library Catalogue search. You will be taken to Koha for authoritative records and availability."],
 ["How do I access my library account?","Use the My Account page. Sign in only through the university-approved secure Koha portal."],
 ["When is the Main Library open?","Normally 8:30 am–5:30 pm on weekdays, 8:30 am–4:30 pm on Saturdays. Holidays and examination periods may alter this."],
 ["Can I access online resources off campus?","Access varies by resource. Contact the library or consult the electronic resource listing for current arrangements."],
];
