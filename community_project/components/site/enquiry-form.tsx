"use client";

import {useState, type FormEvent} from "react";
import {enquiryCategories} from "../../lib/site/schema";

export default function EnquiryForm({kind}:{kind:"CONTACT"|"FEEDBACK"}) {
 const [busy,setBusy] = useState(false);
 const [notice,setNotice] = useState("");
 const [error,setError] = useState("");
 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const form = event.currentTarget;
  setBusy(true);
  setNotice("");
  setError("");
  try {
   const response = await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,...Object.fromEntries(new FormData(form))})});
   const result = await response.json();
   if (!response.ok) throw new Error(result.issues?.map((issue:{path:string[];message:string})=>issue.path.join(" ")+" "+issue.message).join(". ") || result.error);
   form.reset();
   setNotice("Your message was sent to the library.");
  } catch (failure) {
   setError((failure as Error).message || "Your message could not be sent.");
  } finally {
   setBusy(false);
  }
 }
 return <form className="site-enquiry" onSubmit={submit} aria-label={kind==="CONTACT"?"Contact enquiry":"Library feedback"}>
  <h2>{kind==="CONTACT"?"Send an enquiry":"Share your feedback"}</h2>
  <p id="enquiry-privacy">Authorized library staff use this information to respond and follow up. Keep passwords, account numbers and sensitive information out of your message.</p>
  <div className="form-grid">
   <label>Name<input name="name" autoComplete="name" required minLength={2} maxLength={240}/></label>
   <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
   <label>Faculty (optional)<input name="faculty" maxLength={240}/></label>
   <label>Enquiry category<select name="category" required defaultValue=""><option value="" disabled>Choose a category</option>{enquiryCategories.map(category=><option key={category}>{category}</option>)}</select></label>
  </div>
  <label>Subject<input name="subject" required minLength={3} maxLength={240}/></label>
  <label>Message<textarea name="message" rows={6} required minLength={10} maxLength={4000} aria-describedby="enquiry-privacy"/></label>
  <div className="enquiry-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
  <button className="button primary" disabled={busy}>{busy?"Sending…":"Send message"}</button>
  {notice&&<p role="status" className="notice">{notice}</p>}
  {error&&<p role="alert" className="admin-alert error">{error}</p>}
 </form>;
}
