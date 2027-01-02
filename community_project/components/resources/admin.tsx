"use client";
import {useState} from 'react';
import EntryAdmin from './entry-admin';
import TaxonomyAdmin from './taxonomy-admin';
import {permits,type AccountAccess} from '../../lib/accounts/permissions';
import PaperAdmin from './paper-admin';

const mapping:Record<string,string>={
 databases:'DATABASE',
 journals:'JOURNAL',
 ebooks:'EBOOK',
 collections:'COLLECTION',
 'government-publications':'GOVERNMENT',
 'resource-settings':'SETTING'
};

export default function ResourceAdmin({module,access}:{module:string;access:AccountAccess}){
 const [categories,setCategories]=useState(false);
 if(module==='resource-settings'&&permits(access,"settings")){
  return <>
   <div className="tab-bar">
    <button type="button" className={'button small '+(!categories?'primary':'secondary')} onClick={()=>setCategories(false)}>Page Settings</button>
    <button type="button" className={'button small '+(categories?'primary':'secondary')} onClick={()=>setCategories(true)}>Resource Categories</button>
   </div>
   {categories?<TaxonomyAdmin module="categories"/>:<EntryAdmin kind="SETTING" access={access}/>}
  </>;
 }
 if(mapping[module])return <EntryAdmin kind={mapping[module]} access={access}/>;
 if(module==='past-papers')return <PaperAdmin access={access}/>;
 if(['faculties','units','semesters','subjects'].includes(module)&&permits(access,"taxonomy"))return <TaxonomyAdmin module={module}/>;
 return <p>You do not have access to this section.</p>;
}
