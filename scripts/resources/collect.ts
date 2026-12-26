import {parse,type HTMLElement} from 'node-html-parser';
import {supplementSubjects} from './supplement';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {facultySeeds} from '../../lib/resources/catalogue';
import {courseTitle,isNoiseCourseName,semesterEvidence,candidateFingerprint,type SubjectCandidate} from '../../lib/resources/imports';

const rootDir='.local/m3';
const findings:{url:string;status:string;detail:string}[]=[];
const candidates=new Map<string,SubjectCandidate>();

async function get(url:string,attempts=3){
 const u=new URL(url);
 if(!['lms.sab.ac.lk','www.sab.ac.lk'].includes(u.hostname)||u.protocol!=='https:')throw new Error('Source outside allowlist');
 let lastError:unknown;
 for(let i=0;i<attempts;i++){
  try{
   const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(25000)});
   if(r.status>=300&&r.status<400)throw new Error('Redirect/restricted source');
   if(!r.ok)throw new Error('HTTP '+r.status);
   const html=await r.text();
   if(html.length>4_000_000)throw new Error('Page too large');
   return html;
  }catch(e){
   lastError=e;
   if(i<attempts-1)await new Promise(res=>setTimeout(res,400*(i+1)));
  }
 }
 throw lastError;
}

function add(c:SubjectCandidate){
 if(!c.name||isNoiseCourseName(c.name))return;
 const key=candidateFingerprint(c);
 const old=candidates.get(key);
 if(old){
  old.sourceUrls=[...new Set([...old.sourceUrls,...c.sourceUrls])];
  if(old.name!==c.name)old.reviewNotes+=' Conflicting course titles for this code: '+c.name;
 }else{
  candidates.set(key,c);
 }
}

function cleanText(s:string){return s.replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim()}

async function verifyDestination(url:string){
 try{
  const response=await fetch(url,{
   method:'GET',
   redirect:'follow',
   headers:{'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'},
   signal:AbortSignal.timeout(9000)
  });
  await response.body?.cancel().catch(()=>{});
  const finalUrl=new URL(response.url);
  return response.ok&&finalUrl.protocol==='https:'&&!/login|signin|auth/i.test(finalUrl.pathname);
 }catch{
  return false;
 }
}

function canonicalExternalUrl(raw:string){
 const u=new URL(raw);
 u.hash='';
 const normalizedPath=u.pathname.replace(/\/+$/,'')||'/';
 return `${u.protocol}//${u.hostname.replace(/^www\./,'').toLowerCase()}${normalizedPath}${u.search}`;
}

function extractDatabases(article:HTMLElement,sourceUrl:string){
 const secret=/password|username|user\s*name|login\s*id|access\s*code|credentials/i;
 const byUrl=new Map<string,Record<string,unknown>>();
 const expiredHosts=['nature.com','link.springer.com','sciencedirect.com','jove.com'];
 for(const a of article.querySelectorAll('a[href]')){
  const href=a.getAttribute('href')||'';
  if(!/^https?:/i.test(href))continue;
  let u:URL;try{u=new URL(href)}catch{continue}
  if(u.hostname.endsWith('sab.ac.lk')||/login|password|proxy|shibboleth|signin|start-session|ssostart/i.test(u.href)||u.username||u.password)continue;
  const host=u.hostname.replace(/^www\./,'').toLowerCase();
  if(expiredHosts.some(h=>host===h||host.endsWith('.'+h)))continue;
  const context=cleanText(a.closest('.gsc-column, tr, p, div')?.text||'');
  if(secret.test(context))continue;
  if(/\btrial\s+access\b|\bexpired\b|202[0-3]/i.test(context))continue;
  const linkLabel=cleanText(a.text);
  if(!linkLabel||/^https?:|^www\.|^click|^here$|^off-campus/i.test(linkLabel))continue;
  const canon=canonicalExternalUrl(u.href);
  const existing=byUrl.get(canon);
  if(existing){
   if(linkLabel.length>String(existing.title).length)existing.title=linkLabel;
   continue;
  }
  const openAccess=host==='sljol.info';
  byUrl.set(canon,{
   kind:'DATABASE',
   title:linkLabel,
   url:u.href,
   sourceUrls:[sourceUrl],
   category:openAccess?'Open access':'Institutional access — review',
   author:'',
   isbn:'',
   publisher:host==='sljol.info'?'National Science Foundation of Sri Lanka':'',
   description:openAccess
    ?'Sri Lanka Journals Online (SLJOL) provides open-access discovery for Sri Lankan scholarly journals, including Sabaragamuwa University publications.'
    :`Scholarly database platform (${linkLabel}) listed by SUSL Library. Confirm current institutional subscription and off-campus access arrangements.`,
   access:openAccess
    ?'Open-access platform managed by the National Science Foundation (NSF) of Sri Lanka.'
    :'Publisher access conditions apply. Current university subscription entitlement requires library confirmation.',
   reviewNotes:openAccess?'':'Institutional subscription and off-campus access status require administrator verification before publishing.'
  });
 }
 return [...byUrl.values()];
}

async function main(){
 await mkdir(rootDir,{recursive:true});
 const index=await get('https://lms.sab.ac.lk/course/index.php');
 const root=parse(index);
 const options=root.querySelectorAll('option[value*="categoryid="]').map(e=>({
  id:Number(new URL(e.getAttribute('value')!,'https://lms.sab.ac.lk').searchParams.get('categoryid')),
  path:e.text.split(' / ').map(v=>v.trim())
 }));
 const tasks:{url:string;path:string[];slug:string}[]=[];
 for(const [slug,,id] of facultySeeds){
  if(!id)continue;
  const base=options.find(o=>o.id===id);
  if(!base){findings.push({url:'https://lms.sab.ac.lk/course/index.php?categoryid='+id,status:'MISSING',detail:'Faculty category not found'});continue}
  for(const option of options.filter(o=>o.path.slice(0,base.path.length).join('/')===base.path.join('/')))
   tasks.push({url:'https://lms.sab.ac.lk/course/index.php?categoryid='+option.id,path:option.path,slug});
 }
 const visited=new Set<string>();let completed=0;
 async function worker(){
  while(tasks.length){
   const task=tasks.shift()!;
   if(visited.has(task.url))continue;
   visited.add(task.url);
   try{
    const html=await get(task.url);
    const page=parse(html);
    if(page.querySelector('form#login')&&!page.querySelector('.coursebox'))throw new Error('Login required; not accessed');
    const semester=semesterEvidence(task.path);
    let count=0;
    for(const e of page.querySelectorAll('.coursebox .coursename a, .coursebox .info h3 a')){
     const raw=cleanText(e.text);
     if(!raw)continue;
     const parsed=courseTitle(raw);
     const department=task.path.find(v=>/^Department\b/i.test(v))||'';
     const programme=task.path.find(v=>/Bachelor|B\.?Sc\b|B\.?A\b|Degree|Honours/i.test(v))||'';
     add({
      facultySlug:task.slug,...parsed,semester,department,programme,sourceUrls:[task.url],
      reviewNotes:[!parsed.code?'No reliable course code in public listing.':'',!semester?'No explicit semester evidence.':'',`LMS category: ${task.path.join(' > ')}. Current curriculum/duplicates require administrator review.`].filter(Boolean).join(' ')
     });
     count++;
    }
    for(const e of page.querySelectorAll('.paging a, .pagination a')){
     const href=e.getAttribute('href');
     if(!href)continue;
     const u=new URL(href,task.url);
     if(u.origin==='https://lms.sab.ac.lk'&&u.pathname==='/course/index.php'&&u.searchParams.get('categoryid')===new URL(task.url).searchParams.get('categoryid')){
      u.searchParams.delete('sesskey');
      tasks.push({...task,url:u.toString()});
     }
    }
    findings.push({url:task.url,status:'READ',detail:`${count} public course listings; category ${task.path.join(' > ')}`});
   }catch(e){
    findings.push({url:task.url,status:'REVIEW',detail:(e as Error).message});
   }
   completed++;
   if(completed%50===0)console.log(`Read ${completed} public category pages; ${candidates.size} distinct subject candidates.`);
   if(visited.size>=1500){tasks.length=0;findings.push({url:task.url,status:'REVIEW',detail:'Crawl safety limit reached; remaining categories require review.'})}
   await new Promise(r=>setTimeout(r,80));
  }
 }
 await Promise.all([worker(),worker(),worker(),worker()]);

 const supplemented=await supplementSubjects({candidates:[...candidates.values()],findings});
 await writeFile(rootDir+'/subjects.json',JSON.stringify({fetchedAt:new Date().toISOString(),...supplemented},null,2));
 console.log('Subject collection completed:',JSON.stringify(Object.fromEntries(facultySeeds.map(([slug])=>[slug,supplemented.candidates.filter(c=>c.facultySlug===slug).length]))));

 const sourceSlugs=['e-databases','e-journals','free-online-journals','e-books','oa-books','lending-section','reference-section','pr-section','periodicals','other-collections','government-publications'];
 const resources:Record<string,unknown>[]=[];
 const evidence:Record<string,unknown>[]=[];
 const collectionImages:Record<string,string>={};
 const secret=/password|username|user\s*name|login\s*id|access\s*code|credentials/i;

 for(const slug of sourceSlugs){
  const url='https://www.sab.ac.lk/lib/'+slug;
  try{
   const html=await get(url);
   const doc=parse(html);
   const article=doc.querySelector('[role="article"]');
   if(!article)throw new Error('No article region found');
   for(const el of article.querySelectorAll('script,style,form'))el.remove();

   if(['lending-section','reference-section','pr-section'].includes(slug)){
    const imgSrc=article.querySelector('img')?.getAttribute('src')||'';
    if(imgSrc&&/\.(png|jpe?g|webp)$/i.test(imgSrc))collectionImages[slug]=new URL(imgSrc,url).href;
   }

   if(slug==='e-databases'){
    resources.push(...extractDatabases(article,url));
   }else if(slug==='e-books'){
    for(const row of article.querySelectorAll('table tr')){
     const cells=row.querySelectorAll('td');
     if(cells.length<5)continue;
     const title=cleanText(cells[1].text);
     const href=cells[4].querySelector('a')?.getAttribute('href');
     if(!title||!href||secret.test(row.text))continue;
     const malformed=/TourisTourism|ManagTourism/i.test(title);
     resources.push({
      kind:'EBOOK',title,author:cleanText(cells[2].text),isbn:cleanText(cells[3].text),
      publisher:'Taylor & Francis',url:new URL(href,url).href,sourceUrls:[url],
      category:'Institutional access — review',
      description:'Electronic book listed by SUSL Library in the Taylor & Francis accessible e-books table.',
      access:'Listed for on-campus access; confirm current institutional entitlement with the library.',
      reviewNotes:malformed?'Source HTML title appears malformed; verify title and destination URL before publishing.':'Institutional e-book entitlement requires administrator verification before publishing.'
     });
    }
   }else if(slug==='oa-books'){
    for(const p of article.querySelectorAll('p')){
     const title=cleanText(p.text);
     if(!title||/following list guides/i.test(title)||title.length>200)continue;
     const dated=/covid/i.test(title);
     resources.push({
      kind:'EBOOK',title,url:'',sourceUrls:[url],
      category:'Open access',author:'',isbn:'',publisher:'',
      description:dated
       ?'Time-limited open textbooks announcement from the official Open Access Books list.'
       :'Open-access book discovery resource listed on the official SUSL Library Open Access Books page.',
      access:dated
       ?'Historical pandemic-period announcement; verify current availability before publishing.'
       :'Open-access book collection listed by SUSL Library. Verify current destination URL before publishing.',
      reviewNotes:dated
       ?'Dated announcement ("during Covid 19"); verify whether still active before publishing.'
       :'Official OA Books page lists title without a destination URL; add verified publisher URL before publishing.'
     });
    }
   }else if(['e-journals','free-online-journals'].includes(slug)){
    const seen=new Set<string>();
    for(const a of article.querySelectorAll('a[href]')){
     const href=a.getAttribute('href')||'';
     if(!/^https?:/i.test(href))continue;
     let u:URL;try{u=new URL(href)}catch{continue}
     if(u.hostname.endsWith('sab.ac.lk')||/login|password|proxy|shibboleth|signin/i.test(u.pathname)||u.username||u.password||/[?&](?:password|token|key|user)=/i.test(href))continue;
     const context=cleanText(a.closest('.gsc-column, tr, p')?.text||'');
     if(secret.test(context))continue;
     const title=cleanText(a.text)||cleanText(a.querySelector('img')?.getAttribute('alt')||'');
     if(!title||/^https?:|^www\.|^click|^here$|^image$/i.test(title)||title.length>240)continue;
     const canon=canonicalExternalUrl(u.href);
     if(seen.has(canon))continue;
     seen.add(canon);
     const isOA=slug==='free-online-journals';
     const isRetired=u.hostname.replace(/^www\./,'')==='hindawi.com';
     resources.push({
      kind:'JOURNAL',title,url:u.href,sourceUrls:[url],
      category:isOA?'Open access':'Electronic journals',author:'',isbn:'',publisher:'',
      description:isOA
       ?`${title} provides open-access scholarly journals curated by leading academic publishers.`
       :`Scholarly journal (${title}) listed by SUSL Library. Consult Periodicals for current institutional access.`,
      access:isOA
       ?'Publisher open-access journals platform.'
       :'Institutional journal subscription conditions apply. Current entitlement has not been verified.',
      reviewNotes:isRetired?'Hindawi platform retired into Wiley; verify replacement link before publishing.':isOA?'':'Subscription status requires administrator verification before publishing.'
     });
    }
   }
   const text=cleanText(article.text);
   evidence.push({url,checksum:createHash('sha256').update(html).digest('hex'),hasReadableContent:text.length>80,containsCredentialContext:secret.test(text),status:'READ'});
  }catch(e){
   evidence.push({url,status:'REVIEW',detail:(e as Error).message});
  }
 }

 for(const resource of resources){
  const url=String(resource.url||'');
  if(!url){resource.destinationVerified=false;continue}
  resource.destinationVerified=await verifyDestination(url);
 }
 await writeFile(rootDir+'/resources.json',JSON.stringify({fetchedAt:new Date().toISOString(),resources,evidence,collectionImages},null,2));
 console.log(`Collected ${resources.length} resource candidates. No exam PDFs were fetched.`);
}

main().catch(e=>{console.error(e.message);process.exitCode=1});
