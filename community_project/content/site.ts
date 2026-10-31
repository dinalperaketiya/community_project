export type PageRecord = {slug:string; title:string; intro:string; sections:{title:string; body:string}[]; icon?:string; source?:string; links?:{label:string;href:string}[]; category:string};
export const site = {
  name:"SUSL Library",
  university:"Sabaragamuwa University of Sri Lanka",
  tagline:"Discover knowledge. Shape your future.",
  description:"Find the books, digital resources and research support you need to learn, explore and succeed.",
  address:"P.O. Box 02, Belihuloya 70140, Sri Lanka",
  phone:"+94 45 228 0045",
  email:"library@lib.sab.ac.lk",
  official:"https://www.sab.ac.lk/lib/",
  universityUrl:"https://www.sab.ac.lk/",
  mainHours:"8:30 am – 5:30 pm",
  facebook:"https://www.facebook.com/susl.library/",
  youtube:"https://www.youtube.com/channel/UChEUlfiIj14QXCVh3_sAdiA",
};
const official=(slug:string)=>"https://www.sab.ac.lk/lib/"+slug;
export const hours = [
 {name:"Main Library",weekdays:"8:30 am – 5:30 pm",saturday:"8:30 am – 4:30 pm",sunday:"Closed",note:"Extended weekday hours during study leave and examinations."},
 {name:"Agricultural Sciences Library",weekdays:"8:00 am – 6:00 pm",saturday:"8:00 am – 5:00 pm",sunday:"Closed",note:"Exam-period hours may vary."},
 {name:"Management Studies Library",weekdays:"8:00 am – 4:00 pm",saturday:"Closed",sunday:"Closed",note:"Exam-period hours may vary."},
 {name:"Medicine Library",weekdays:"8:00 am – 4:00 pm",saturday:"Closed",sunday:"Closed",note:"Exam-period hours may vary."},
];
