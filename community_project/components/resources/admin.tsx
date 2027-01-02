"use client";
import {useState} from 'react';
import EntryAdmin from './entry-admin';
import TaxonomyAdmin from './taxonomy-admin';
import PaperAdmin from './paper-admin';

const mapping:Record<string,string>={
 databases:'DATABASE',
 journals:'JOURNAL',
 ebooks:'EBOOK',
 collections:'COLLECTION',
 'government-publications':'GOVERNMENT',
 'resource-settings':'SETTING'
};

export default function ResourceAdmin({module,role}:{module:string;role:string}){
 const [categories,setCategories]=useState(false);
 if(module==='resource-settings'&&role==='ADMIN'){
  return <>
   <div className="tab-bar">
    <button type="button" className={'button small '+(!categories?'primary':'secondary')} onClick={()=>setCategories(false)}>Page Settings</button>
    <button type="button" className={'button small '+(categories?'primary':'secondary')} onClick={()=>setCategories(true)}>Resource Categories</button>
   </div>
   {categories?<TaxonomyAdmin module="categories"/>:<EntryAdmin kind="SETTING" role={role}/>}
  </>;
 }
 if(mapping[module])return <EntryAdmin kind={mapping[module]} role={role}/>;
 if(module==='past-papers')return <PaperAdmin role={role}/>;
 if(['faculties','units','semesters','subjects'].includes(module)&&role==='ADMIN')return <TaxonomyAdmin module={module}/>;
 return <p>You do not have access to this section.</p>;
}
