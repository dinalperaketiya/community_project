import {createHash} from 'node:crypto';
import {parse} from 'csv-parse/sync';
import {normalize} from './schema';
export type SubjectCandidate={facultySlug:string;name:string;code:string;semester:number|null;department:string;programme:string;sourceUrls:string[];reviewNotes:string};
export function candidateFingerprint(c:SubjectCandidate){return createHash('sha256').update([c.facultySlug,c.semester??'?',normalize(c.department),normalize(c.programme),normalize(c.code||c.name)].join('|')).digest('hex')}
export function semesterEvidence(path:string[]){
 const text=path.join(' / ');const numbers:Record<string,number>={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8};const number=(s:string)=>numbers[s.toUpperCase()]||Number(s);
 const years=[...text.matchAll(/\bYear\s*[-:]?\s*(VIII|VII|VI|IV|III|II|V|I|[1-8])\b/gi)];
 const sems=[...text.matchAll(/\bSem(?:ester)?\s*[-:]?\s*(VIII|VII|VI|IV|III|II|V|I|[1-8])\b/gi)];
 if(!sems.length)return null;const sem=number(sems[sems.length-1][1]);const year=years.length?number(years[years.length-1][1]):null;
 if(year&&sem<=2&&year<=4)return (year-1)*2+sem;
 return sem>=1&&sem<=8?sem:null;
}
export function isNoiseCourseName(name:string){
 const cleaned=name.replace(/\s+/g,' ').trim();
 return !cleaned||/^test(?:\s+(?:course|new\s+lms))?(?:\s*\d+)?$/i.test(cleaned)||/^year\s*0?\d+\s*[-–:]\s*sem(?:ester)?\s*[IVX\d]+$/i.test(cleaned);
}
export function courseTitle(raw:string){
 const cleaned=raw.replace(/\s+/g,' ').trim();
 const match=cleaned.match(/(?:^|[\s(])([A-Z]{2,10}(?:-[A-Z]{2,10}-)?[ -]*\d{3,6}(?:-\d)?[A-Z]?)(?=[\s_):–—-]|$)/);
 if(match&&!/^(YEAR|BATCH|SEMESTER)/i.test(match[1])){
  const code=match[1].trim().replace(/\s+/g,' ');
  const name=cleaned.replace(match[1],'').replace(/^\s*(?:20\d{2}\s+)?(?:Year\s+[IVX\d]+\s+Sem(?:ester)?\s+[IVX\d]+\s*)?/i,'').replace(/^[_\s():–—-]+|[_\s():–—-]+$/g,'').trim();
  if(name)return {code,name};
 }
 return {code:'',name:cleaned};
}
export function csvCandidates(csv:string):SubjectCandidate[]{
 const rows=parse(csv,{columns:true,bom:true,skip_empty_lines:true,trim:true,max_record_size:20000}) as Record<string,string>[];
 if(rows.length>3000)throw new Error('CSV files may contain at most 3,000 subjects.');
 return rows.map(r=>{const semester=r.semester?Number(r.semester):null;if(semester!==null&&(!Number.isInteger(semester)||semester<1||semester>99))throw new Error('Semester must be a positive integer.');if(!r.faculty||!r.name)throw new Error('CSV requires faculty and name columns.');return {facultySlug:r.faculty,name:r.name,code:r.code||'',semester,department:r.department||'',programme:r.programme||'',sourceUrls:r.source_url?[r.source_url]:[],reviewNotes:r.review_notes||(!r.code||!semester?'Missing code or semester: administrator review required.':'')}});
}
