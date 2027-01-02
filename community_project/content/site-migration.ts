import {defaultSettings,templates} from "../lib/site/defaults";
import {groups,type Block,type SiteData,type SiteKind} from "../lib/site/schema";

type ImportRecord = {[K in SiteKind]:{kind:K;key:string;data:SiteData<K>}}[SiteKind];
const official = (path:string)=>"https://www.sab.ac.lk/lib/"+path;
const home = official("node/1");
const formsSource = official("useful-forms");
const membership = official("library-membership");
const rules = official("rules-regulations");
const fines = official("fines-and-lost-items");
const other = official("other-services");
const training = official("libraining");
const human = official("hlp");
const outreach = official("comout");
const quality = official("lqac");
const activities = official("activities");
const contact = official("contact-us");
const orientation = official("orientation");
const consultations = official("consultations");
const convocation = "https://www.sab.ac.lk/sites/default/files/convocation/Convocation%20Tabloid%20Phase%20-%20II-min.pdf#page=25";
const institutionDelivery = "https://lib.cmb.ac.lk/document-delivery-service/";
const digitalRequest = "https://forms.gle/Vezj25NiZD2hzR32A";
const isbn = "https://isbn.lk/index.php/Welcome/isbn";
const directory = "https://isbn.lk/index.php/Welcome/search";
const text = (title:string,body:string,visible=true):Block=>({kind:"richText",title,body,visible});
const notice = (title:string,body:string):Block=>({kind:"notice",title,body,visible:true});
const list = (title:string,items:string[],ordered=false):Block=>({kind:"list",title,items,visible:true,ordered});
const link = (title:string,href:string):Block=>({kind:"link",title,href,visible:true});
const table = (title:string,columns:string[],rows:string[][],visible=true):Block=>({kind:"table",title,columns,rows,visible});
const doc = (title:string,href:string,visible=true):Block=>({kind:"document",title,label:"Open official document",href,mediaId:"",visible});
const page = (group:number,order:number,key:string,title:string,summary:string,sourceUrls:string[],blocks:Block[],reviewNotes=""):ImportRecord=>({
 kind:"PAGE",key,data:{...templates.PAGE,title,navLabel:title,summary,group:groups[group],order,sourceUrls,blocks,reviewNotes},
});
const pageRecords:ImportRecord[] = [
 page(0,10,"membership","Library Membership","Check membership eligibility and borrowing allowances.",[membership,formsSource],[
  text("Who can join","Registered internal students qualify while enrolled. Academic and non-academic staff membership follows the terms of appointment. External researchers and postgraduate candidates should seek the Librarian’s permission."),
  table("Undergraduate allowances",["Year","Lending books","Reference books"],[["First","3","1"],["Second","4","1"],["Third","4","2"],["Fourth","5","2"]]),
  table("Postgraduate allowances",["Programme","Lending books","Reference books"],[["Postgraduate Diploma","4","2"],["MPhil","5","2"],["PhD","6","2"]]),
  table("Academic and executive staff allowances",["Role","Lending books","Reference books"],[["Dean or Head","10","5"],["Senior Lecturer","5","5"],["Probationary or Temporary Lecturer","4","4"],["Instructor or Demonstrator","3","3"],["Visiting Lecturer","3","3"],["Executive staff","4","4"]]),
  text("Non-academic staff","Ask your department head to recommend your application. The published policy excludes textbooks and subject-specific materials from this allowance."),
  link("Membership application and other forms","/downloads"),
 ],"The source gives separate academic and postgraduate categories. Confirm current entitlements and effective dates against the approved circulation policy."),
 page(0,20,"borrowing","Borrowing & Regulations","Learn how to borrow materials and use library study spaces.",[rules,membership,fines],[
  list("Using the library",["Register before using library services and bring your university identity card for entry and borrowing.","Keep borrowed materials secure. Follow the staff and security checks when taking them out of the library.","Keep shelves in order, leave shared seats available, and take belongings with you when leaving the reading room.","Keep food and smoking outside library spaces. Ask security about items you may bring in."]),
  table("Published loan periods",["Material","Usual loan"],[["Lending items","14 days, excluding holidays"],["Reference items","Overnight subject to availability. The fines page lists 2 p.m. to 10 a.m. the next day, excluding holidays."]]),
  notice("Check the due date in Koha","Use the due date and time on your own loan record. Ask library staff if you have questions about renewals or reference loans."),
  link("View membership allowances","/membership"),link("Open your library account","/account"),
 ],"The regulations and other-services pages describe different spaces for group study. Confirm the scope of the quiet-study policy and the current loan periods."),
 page(0,30,"fines","Fines & Lost Items","Find out what to do about overdue, damaged or missing library materials.",[fines,formsSource],[
  text("Overdue or lost items","Check your existing Koha account for current charges. Contact the library about a missing item or to discuss payment and replacement procedures."),
  table("Overdue rates in the source",["Item type","Published source rate"],[["Lending","LKR 1 per day"],["Reference","LKR 1 per hour"]],false),
  table("Historical compensation schedule",["Time since publication","Share of original purchase value"],[["Up to 5 years","100%"],["Over 5 and through 10 years","200%"],["Over 10 and through 15 years","400%"],["Over 15 years","1,000%"]],false),
  text("Source notes on additional charges","The source lists an administration fee of LKR 15 per item and recovery of the binding cost if the library bound the item before issue.",false),
  link("Library account","/account"),link("Lost-book compensation forms","/downloads"),
 ],"The rates, multiples and fees have no effective date on the source. The hidden blocks retain the figures for review. Compare them with approved policy and Koha before publishing."),
 page(0,40,"document-supply","Document Supply Service","Find out how to request journal articles or book chapters that are unavailable locally.",[home,institutionDelivery],[
  text("Document supply through CONSAL","The library’s published guidance directs state-university academics to the University of Colombo Library for requests under the CONSAL arrangement. Ask the SUSL Librarian about a recommendation, availability and applicable conditions before requesting material."),
  list("Before requesting material",["Search the SUSL catalogue and check for a free or locally available copy.","Collect the title, author and publication details of the chapter or article.","Read the current instructions from the University of Colombo Library."],true),
  link("University of Colombo document delivery guidance",institutionDelivery),
  doc("Article request form","https://lib.cmb.ac.lk/wp-content/uploads/2019/08/Article-Request-Form-1.pdf"),
 ],"Confirm current programme eligibility, charges and delivery terms with the participating libraries."),
 page(0,50,"digital-delivery","Digital Document Delivery","Request library material to support distance learning.",[home],[
  text("Identify the material","Use the catalogue to find the title and relevant publication details. Follow the Library’s instructions for requesting material through Digital Document Delivery."),
  link("Search the catalogue","/catalogue"),link("Digital Document Delivery request portal",digitalRequest),
 ],"Official homepage destination verified reachable. Confirm response availability, copying limits and eligibility before announcing any service terms."),
 page(0,60,"downloads","Useful Forms","Download public library forms for membership, requisitions, replacement and interlibrary loans.",[formsSource],[
  text("Before submitting a form","Use the membership form for eligible staff applications. Send title requisitions through your department head and faculty dean."),
 ]),
 page(0,70,"other-services","Other Services","Photocopying, printing, binding and study facilities.",[other,rules],[
  text("Photocopying, printing and binding","The official service page lists an external vendor in the Main Library lending area. Ask the vendor about current prices and available formats."),
  table("Source photocopying charges",["Paper size","Listed price"],[["A5","LKR 3"],["A4","LKR 4"],["A3","LKR 8"],["B5","LKR 4"],["B4","LKR 8"]],false),
  table("Source printing charges",["Format","Listed price"],[["A4 black and white","LKR 10"],["A3 black and white","LKR 20"],["A4 colour","LKR 50"],["A3 colour","LKR 80"]],false),
  table("Source spiral binding charges",["Pages","A4","B4","A3"],[["100","LKR 100","LKR 150","LKR 200"],["200","LKR 150","LKR 250","LKR 200"],["300","LKR 200","LKR 300","LKR 250"]],false),
  text("Computers and reading spaces","The Main Library lists networked computers for library users and a reading room with tables and study carrels. Ask staff which spaces are available for group work."),
 ],"The vendor rate tables lack an effective date. Confirm prices, including the repeated A3 binding amount for 100 and 200 pages, and check group-study rules."),
 page(1,10,"research","Research Support","Find guidance on library research tools, referencing and publishing.",[home,consultations,convocation],[
  list("Research help",["Plan a literature search and locate resources.","Learn about citations, reference management and similarity checking.","Find guidance on journal selection and scholarly publishing."]),
  link("Contact the library about research help","/consultations"),
 ],"Official institutional reporting documents these areas of support. Current appointments, service hours and eligibility require confirmation."),
 page(1,20,"turnitin","Turnitin","Find the official route to similarity-checking support.",[home,"https://www.sab.ac.lk/downloads"],[
  text("Similarity checking","Turnitin checks submissions for matching text. Review any matches in context and ask the library about correct citation and account access."),
  link("University downloads and application forms","https://www.sab.ac.lk/downloads"),
  doc("Official Turnitin application","https://www.sab.ac.lk/sites/default/files/downloads/Turnitin%20Application.docx"),
 ]),
 page(1,30,"publication","Publication Support","Find scholarly publishing guidance and national identifier services.",[home,isbn,directory,convocation],[
  text("Publishing guidance","Ask the library for help with evaluating publication venues and planning references. The national identifier portal provides information about ISBN for books, ISSN for serials and ISMN for notated music."),
  link("Sri Lanka identifier portal",isbn),link("Search the Sri Lanka ISBN directory",directory),
 ]),
 page(1,40,"training","Workshops and Webinars","See confirmed sessions and browse the training archive.",[training,activities],[],
  "The source labels some 2023 sessions as upcoming. Their verified dates are archived. Undated announcements and old registration or meeting credentials were excluded."),
 page(1,50,"orientation","Library Orientation","Get started with the catalogue, library membership and study spaces.",[orientation,"https://www.sab.ac.lk/app/sites/default/files/Faculty%20Events/OP2024/Orientation%202024%20-%20FAPS%20Schedule%20%28Organizing%29%20-%20Program.pdf"],[
  list("Get started",["Check library membership and borrowing allowances.","Try the library catalogue to find books.","Check the opening hours and library network before visiting."]),
  link("Library membership","/membership"),link("Find libraries and branches","/branches"),link("Ask about orientation","/contact"),
 ],"The library’s orientation route has no programme details. A published faculty schedule confirms a historical library session. No future orientation date is verified."),
 page(1,60,"consultations","Consultations","Contact the library about guidance for your research or coursework.",[consultations,convocation,contact],[
  text("Preparing for a consultation","Share your research topic and the kind of help you need, such as finding academic sources or organising references."),
  link("Send a research support enquiry","/contact"),
 ],"The official consultation route has no booking instructions or current appointment schedule."),
 page(2,10,"news","Library News","Explore articles, announcements and updates from the SUSL Library.",[home,activities,outreach],[]),
 page(2,20,"human-library","Human Library Project","Explore recorded SUSL events that use conversation and lived experience to share knowledge.",[human],[
  text("About the project","The library invites guests to share their experiences through discussion with university readers. The initiative aims to support open dialogue and learning across the university community."),
 ]),
 page(2,30,"outreach","Community Outreach","Read about library collaboration with schools, public libraries and community organisations.",[outreach,home],[
  list("Projects listed by the library",["Consultation on redevelopment of the Opanayaka Public Library.","A children’s digital-reading demonstration with The Asia Foundation.","Reading Month activities and a book-donation programme in Godakawela."]),
 ]),
 page(2,40,"quality","Quality Assurance","Find out how the Library Quality Assurance Cell supports review and improvement.",[quality],[
  text("Library Quality Assurance Cell","The university senate approved the library cell in January 2022. The cell supports university-wide quality assurance and coordinates review and improvement work in the library."),
  list("Responsibilities",["Coordinate with the Centre for Quality Assurance and university committees.","Help prepare self-evaluation and annual reports.","Review feedback and follow up on issues related to library quality.","Support training and continuous improvement."]),
  table("Selected activities in the 2023 plan",["Proposed activity","Source note"],[["Staff quality awareness workshop","23 May 2023"],["Green Library awareness session","19 July 2023"],["Policy and procedure development","Planned"],["Green Library project","Listed as ongoing in the 2023 plan"]]),
  text("Committee roles","The published composition lists a chair, coordinator and convener, with representatives from the library, university staff and students."),
  table("Committee details from the source for review",["Role","Name listed in official source"],[["Chairperson","T. N. Neighsoorie"],["Coordinator","I. D. K. L. Fernando"],["Convener","H. P. K. N. D. Siriweera"]],false),
  doc("Quality Assurance handbook for university libraries","https://www.eugc.ac.lk/qac/downloads/QA%20Handbook%20for%20Libraries.pdf",false),
  doc("Institutional review manual","https://www.eugc.ac.lk/qac/downloads/IR-manual-january-2023.pdf",false),
  link("Official Quality Assurance Cell information",quality),
 ],"The source does not establish the current committee term. Verify the listed appointments and unavailable QAC downloads before showing those blocks."),
 page(2,50,"activities","Library Activities","Browse dated activities organised by the library.",[activities,quality],[]),
 page(3,10,"contact","Contact Us","Find library contact details or send an enquiry to the library team.",[contact],[]),
 page(3,20,"faq","Frequently Asked Questions","Find answers about library accounts, hours and services.",[home,membership,contact],[]),
 page(3,30,"feedback","Feedback","Share a suggestion or tell us about your experience using the library.",[home,contact],[]),
];

const formPath = official("sites/default/files/gallery/files/");
type FormSeed = [string,string,string,string,string];
const formRows:FormSeed[] = [
 ["staff-membership","Staff library membership application","Membership","For academic and non-academic staff applying for library membership.","LibMembershipForm.doc"],
 ["books-requisition","Book requisition","Requisitions","Recommend a book for the collection.","Requisition%20form%20(Books).doc"],
 ["periodicals-requisition","Periodical requisition","Requisitions","Recommend a journal or other periodical.","Requisition%20form%20(Periodicals).doc"],
 ["journal-article-requisition","ScienceDirect article requisition","Requisitions","Request an article through the published ScienceDirect requisition process.","Requisition%20form%20for%20articles%20from%20Elsevier%20Science%20Direct.pdf"],
 ["lost-book-en","Lost-book compensation form (English)","Lost items","Use this form to report and resolve a lost-book claim.","Form%20to%20recompense%20(English).pdf"],
 ["lost-book-si","Lost-book compensation form (Sinhala)","Lost items","Sinhala version of the lost-book compensation form.","Form%20to%20recompense%20(Sinhala).doc"],
 ["no-claims","No-claims report","Clearance","Request confirmation that you have no outstanding library claims.","No%20claims%20report.pdf"],
 ["ill-request","Interlibrary loan request","Interlibrary loans","Request a book from another Sri Lankan university library.","ILL%20request%20form.pdf"],
];
const formRecords:ImportRecord[] = formRows.map(([key,title,category,summary,filename],i)=>({
 kind:"FORM",key,data:{...templates.FORM,title,category,summary,order:(i+1)*10,href:formPath+filename,sourceUrls:[formsSource],
 label:filename.endsWith(".doc")?"Download Word document":"Download PDF"},
}));
const guide = (key:string,title:string,category:string,summary:string,sourceUrls:string[],blocks:Block[],links:{label:string;href:string}[]):ImportRecord=>({
 kind:"GUIDE",key,data:{...templates.GUIDE,title,category,summary,sourceUrls,blocks,links},
});
const guideRecords:ImportRecord[] = [
 guide("literature-search","Plan a literature search","Finding sources","Starting points for discovering books, articles and local research.",[home,convocation],[
  list("A search workflow",["Write down the main concepts in your research question and possible synonyms.","Look for books in Koha and publications in the institutional repository.","Check subject databases and record search terms so you can update your search later."],true),
 ],[{label:"Library catalogue",href:"/catalogue"},{label:"E-Repository",href:"/repository"},{label:"E-Databases",href:"/databases"}]),
 guide("citations-and-similarity","Citations and similarity checking","Academic integrity","Record sources as you work and check references before submission.",[home,convocation],[
  list("Citation checklist",["Keep the author, title, date and identifier for each source.","Follow the citation style specified by your department or publisher.","Review quotations and paraphrases, and check that each in-text citation has a corresponding reference."]),
 ],[{label:"Turnitin and account guidance",href:"/turnitin"}]),
 guide("publication-identifiers","Publication identifiers","Publishing","Find the national portal and identify the service for your publication.",[home,isbn],[
  table("Identifier types",["Identifier","Common use"],[["ISBN","Books"],["ISSN","Serials"],["ISMN","Notated music publications"]]),
 ],[{label:"National portal",href:isbn},{label:"Publication support",href:"/publication"}]),
];

const event = (key:string,title:string,date:string,summary:string,source:string,venue="Online"):ImportRecord=>({
 kind:"EVENT",key,data:{...templates.EVENT,title,date,summary,venue,category:"Webinar",sourceUrls:[source],reviewNotes:"Historical session. No registration is offered."},
});
const eventRecords:ImportRecord[] = [
 event("oxford-interface-2023-06-13","Exploring Oxford’s online scholarship platform","2023-06-13","An Oxford University Press webinar about finding content on its updated platforms.",training),
 event("oxford-interface-2023-06-29","Exploring Oxford’s online scholarship platform","2023-06-29","A second scheduled session about navigating Oxford’s online research resources.",training),
 event("resbaz-2023","ResBaz: Upskill your digital research practice","2023-09-28","SUSL Library’s online digital research session with contributors from the University of Kelaniya and Victoria University of Wellington.",activities),
];
const article = (key:string,title:string,section:SiteData<"ARTICLE">["section"],category:string,publicationDate:string,summary:string,source:string,blocks:Block[],featured=false):ImportRecord=>({
 kind:"ARTICLE",key,data:{...templates.ARTICLE,title,section,category,publicationDate,summary,sourceUrls:[source],blocks,department:"SUSL Library",featured,
 reviewNotes:"Archive date taken from the documented activity. Original posting date was unavailable."},
});
const articleRecords:ImportRecord[] = [
 article("lets-read-demonstration","Introducing the Let’s Read digital library","outreach","Community Outreach","2022-02-08","The Asia Foundation and SUSL Library demonstrated a free multilingual children’s reading platform.",outreach,[
  text("About the demonstration","The online session introduced readers to the platform’s books, including titles in Sinhala, Tamil and English."),
  link("Explore Let’s Read","https://www.letsreadasia.org/"),
 ],true),
 article("human-library-05","Human Library Event 5: Mahinda Prasad Masimbula","human-library","Human Library Project","2023-01-24","The library hosted an award-winning writer at the Faculty of Geomatics.",human,[
  text("The fifth Human Book","Mahinda Prasad Masimbula spoke at the Faculty of Geomatics auditorium in Belihuloya. University staff and students attended the session."),
 ],true),
 article("human-library-04","Human Library Event 4: Nishshanka Wijemanna","human-library","Human Library Project","2022-10-13","Author Nishshanka Wijemanna joined a discussion at the Faculty of Geomatics.",human,[
  text("Home libraries","The session included a discussion about keeping a home library and the value it can offer readers."),
 ]),
 article("human-library-03","Human Library Event 3: Ajith Perera","human-library","Human Library Project","2022-06-30","The Faculty of Geomatics hosted a conversation with potter Ajith Perera.",human,[]),
 article("human-library-02","Human Library Event 2: Mahinda Kumara Dalupotha","human-library","Human Library Project","2022-03-30","Folklorist Mahinda Kumara Dalupotha discussed the Sinhala and Tamil New Year.",human,[]),
 article("human-library-01","The first SUSL Human Library event","human-library","Human Library Project","2022-01-28","Professor R. M. Udaya Rathnayake was the first guest at the Faculty of Social Sciences and Languages.",human,[]),
 article("resbaz-digital-research-2023","Developing digital research skills at ResBaz","activities","Library Activities","2023-09-28","The library organised an online ResBaz session on digital research practice.",activities,[
  text("The 2023 session","The published programme listed contributions from Namali Suraweera of the University of Kelaniya and Rana Daoud of Victoria University of Wellington."),
 ]),
 article("library-quality-cell-approved","Senate approval for the Library Quality Assurance Cell","quality","Quality Assurance","2022-01-14","The university senate approved the establishment and composition of the library’s Quality Assurance Cell.",quality,[
  text("Library Committee approval","The Library Committee also approved the establishment of the cell on 8 March 2022."),
 ]),
];
const faqRows = [
 ["find-books","Using the library","How do I find a book?","Use the [Library Catalogue](/catalogue) to search Koha for books and availability.",home],
 ["library-account","Using the library","How do I access my library account?","Use [My library account](/account) to find the university-approved Koha sign-in route.",home],
 ["hours","Using the library","Where can I check opening hours?","Check [Opening Hours](/opening-hours) for the public schedule and any posted exceptions.",contact],
 ["membership","Membership","Do students need a membership application?","Internal student registration qualifies for eligibility. Check [Library Membership](/membership) and ask the library about registration before borrowing.",membership],
 ["contact","Support","Who do I contact for help?","Use [Contact Us](/contact) to reach the Main Library or find the published branch contacts.",contact],
];
const faqRecords:ImportRecord[] = faqRows.map(([key,category,title,answer,source],i)=>({
 kind:"FAQ",key,data:{...templates.FAQ,title,answer,category,order:i*10,sourceUrls:[source]},
}));

export const migrationRecords:ImportRecord[] = [
 ...pageRecords,...formRecords,...guideRecords,...eventRecords,...articleRecords,...faqRecords,
 {kind:"SETTINGS",key:"website",data:defaultSettings},
];

export const sourceReview:Record<string,string> = {
 [home]:"Review current eligibility and service arrangements for Document Supply and Digital Document Delivery. Historic announcements and undated postings were summarized only where corroborated.",
 [membership]:"Confirm circulation allowances and effective dates, especially non-academic and external membership terms.",
 [rules]:"Confirm current circulation policy and which reading rooms allow discussion. The general rules distinguish library use from vendor and study facilities described elsewhere.",
 [fines]:"No effective date is shown for overdue rates, compensation multiples or fees. The figures are imported into hidden editable blocks.",
 [formsSource]:"Eight official download URLs responded during verification. Documents use host-provided downloads. Confirm file versions and local redistribution rights before uploading copies.",
 [other]:"Vendor prices are undated and the A3 spiral binding rate repeats for two page counts. Confirm prices, printing formats and reading-room arrangements.",
 [training]:"The source mislabels old sessions as upcoming. Historic dates were imported without registrations. Confirm future dates.",
 [orientation]:"The official library source contains a title and contact template but no orientation schedule. Verify upcoming events before adding them.",
 [consultations]:"The official source contains no appointment, staff assignment or service hours. Confirm current arrangements.",
 [quality]:"The source lists a historic plan and roster without verifying current committee appointments. Two handbook/manual download destinations were inaccessible during the check.",
 [activities]:"Historical records were dated from the source. Dormant registration links, private meeting links and passcodes were excluded.",
 [digitalRequest]:"The official form destination responded. Confirm the service is accepting requests and review current terms.",
};
