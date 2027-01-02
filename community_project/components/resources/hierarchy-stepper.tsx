"use client";
import Link from "next/link";
import {ArrowRight} from "lucide-react";

const steps=[
 {id:"faculties",label:"Faculties & Depts",href:"/admin/resources-faculties",adminOnly:true},
 {id:"semesters",label:"Semesters",href:"/admin/resources-semesters",adminOnly:true},
 {id:"subjects",label:"Subjects",href:"/admin/resources-subjects",adminOnly:true},
 {id:"past-papers",label:"Past Papers",href:"/admin/resources-past-papers",adminOnly:false}
];

export default function HierarchyStepper({current,canManageTaxonomy}:{current:string;canManageTaxonomy:boolean}){
 const active=current==="units"?"faculties":current;
 const visible=steps.filter(s=>!s.adminOnly||canManageTaxonomy);
 if(visible.length<2)return null;
 return <nav className="hierarchy-stepper" aria-label="Past paper setup flow">
  {visible.map((step,i)=>(
   <span key={step.id} className="stepper-item">
    <Link href={step.href} className={active===step.id?"current":""}>
     <span className="stepper-num">{i+1}</span>
     {step.label}
    </Link>
    {i<visible.length-1&&<ArrowRight size={13} aria-hidden="true"/>}
   </span>
  ))}
 </nav>;
}
