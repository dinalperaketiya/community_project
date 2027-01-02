export async function siteApi<T>(path:string,method="GET",body?:unknown):Promise<T> {
 const response = await fetch("/api/admin/site/"+path,{method,headers:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 const data = await response.json();
 if (!response.ok) {
  if (response.status===401) window.location.assign("/admin/login");
  const issues = (data.issues as {path:string[];message:string}[]|undefined)?.map(issue=>issue.path.join(" ")+" — "+issue.message).join(" ");
  throw new Error([data.error,issues].filter(Boolean).join(" "));
 }
 return data;
}
