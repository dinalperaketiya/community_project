import {PDFDocument,PDFDict,PDFArray,PDFName} from 'pdf-lib';
import {HttpError} from '../auth';
export async function validatePdf(bytes:Buffer,max=25*1024*1024){
 if(!bytes.length||bytes.length>max)throw new HttpError(422,'Choose a PDF no larger than 25 MB.');
 if(bytes.subarray(0,5).toString()!=='%PDF-'||!bytes.subarray(-2048).includes(Buffer.from('%%EOF')))throw new HttpError(422,'The file is not a complete PDF.');
 try{
  const doc=await PDFDocument.load(bytes,{ignoreEncryption:false,updateMetadata:false,throwOnInvalidObject:true});
  if(!doc.getPageCount())throw new Error('No pages');
  const seen=new Set<unknown>();
  function inspect(v:unknown){if(seen.has(v))return;seen.add(v);if(v instanceof PDFDict){for(const [key,value] of v.entries()){if(['JavaScript','JS','OpenAction','AA','EmbeddedFiles','Launch','RichMedia'].includes(key.decodeText()))throw new Error('Active content');if(key.decodeText()==='S'&&value instanceof PDFName&&['JavaScript','Launch','SubmitForm','ImportData'].includes(value.decodeText()))throw new Error('Active action');inspect(value)}}else if(v instanceof PDFArray){for(const child of v.asArray())inspect(child)}}
  for(const [,object] of doc.context.enumerateIndirectObjects())inspect(object);
 }catch{throw new HttpError(422,'The PDF is unreadable, encrypted, empty or contains unsupported active content.')}
}
