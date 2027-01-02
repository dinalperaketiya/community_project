import {parse} from 'node-html-parser';
import {courseTitle,isNoiseCourseName,semesterEvidence,candidateFingerprint,type SubjectCandidate} from '../../lib/resources/imports';

const curriculumSpecs = [
 ['computing','https://www.sab.ac.lk/computing/undergraduate/bsc-se-curriculum','','BSc. Honours Degree in Software Engineering',/^(?:SE|IS|DS)(?:-[A-Z]+-)?\d{4}$/i],
 ['computing','https://www.sab.ac.lk/computing/undergraduate/bsc-is-curriculum','','BSc. Honours Degree in Information Systems',/^(?:SE|IS|DS)(?:-[A-Z]+-)?\d{4}$/i],
 ['computing','https://www.sab.ac.lk/computing/undergraduate/bsc-ds-curriculum','','BSc. Honours Degree in Data Science',/^(?:SE|IS|DS)(?:-[A-Z]+-)?\d{4}$/i],
 ['agricultural-sciences','https://www.sab.ac.lk/agri/ea-curriculum','Department of Export Agriculture','',null],
 ['geomatics','https://www.sab.ac.lk/geo/curriculum-gis','','',null],
 ['graduate-studies','https://www.sab.ac.lk/fgs/mba','','Master of Business Administration',null],
 ['graduate-studies','https://www.sab.ac.lk/fgs/mit','','Master of Information Technology',null],
] as const;

export async function supplementSubjects(data:{candidates:SubjectCandidate[];findings:{url:string;status:string;detail:string}[]}){
 const map=new Map(data.candidates.map(c=>[candidateFingerprint(c),c]));
 for(const [facultySlug,url,department,programme,codePattern] of curriculumSpecs){
  try{
   const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(25000)});
   if(!response.ok)throw new Error('HTTP '+response.status);
   const root=parse(await response.text());
   let semester:number|null=null;
   let count=0;
   for(const node of root.querySelectorAll('h2,h3,h4,h5,h6,table')){
    if(node.tagName!=='TABLE'){
     const text=node.text.trim();
     if(/\bSemester\b/i.test(text))semester=semesterEvidence([text]);
     continue;
    }
    for(const row of node.querySelectorAll('tr')){
     const cells=row.querySelectorAll('td,th').map(cell=>cell.text.replace(/\s+/g,' ').trim());
     const label=cells.find(c=>/^(?:Year\s+[IVX\d]+\s+)?Semester\s+[IVX\d]+$/i.test(c));
     if(label){semester=semesterEvidence([label]);continue}
     if(cells.length<2)continue;
     let code='';let name='';
     if(codePattern&&codePattern.test(cells[0])){
      code=cells[0].toUpperCase();name=cells[1];
     }else{
      const parsed=courseTitle(cells[0]+' '+cells[1]);
      code=parsed.code;name=parsed.name;
     }
     if(!code||!name||isNoiseCourseName(name))continue;
     const candidate:SubjectCandidate={
      facultySlug,code,name,semester,department,programme,sourceUrls:[url],
      reviewNotes:semester?'Explicit semester heading in official curriculum; administrator approval pending.':'Official course code/name; no reliable semester assignment extracted.'
     };
     const key=candidateFingerprint(candidate);
     const existing=map.get(key);
     if(existing){
      existing.sourceUrls=[...new Set([...existing.sourceUrls,url])];
      if(semester&&!existing.semester)existing.semester=semester;
     }else{
      map.set(key,candidate);
     }
     count++;
    }
   }
   data.findings.push({url,status:'READ',detail:`${count} official curriculum course rows extracted`});
  }catch(e){
   data.findings.push({url,status:'REVIEW',detail:(e as Error).message});
  }
 }
 // Consult handbook indexes as additional evidence without fetching protected
 // course content or copying handbook chapters/publications into the app.
 for(const url of ['https://www.sab.ac.lk/agri/student-handbook','https://www.sab.ac.lk/app/shbdownload']){
  try{
   const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)});
   if(!r.ok)throw new Error('HTTP '+r.status);
   const root=parse(await r.text());
   const links=root.querySelectorAll('a[href$=".pdf"]').length;
   data.findings.push({url,status:'REVIEW',detail:`Official handbook index consulted (${links} PDF links). PDF handbook tables need administrator review; no semester inferred from subject codes.`});
  }catch(e){
   data.findings.push({url,status:'REVIEW',detail:(e as Error).message});
  }
 }
 data.candidates=[...map.values()];
 return data;
}
