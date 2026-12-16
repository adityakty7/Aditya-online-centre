import React from 'react';
import type {StructuredDocRequirement} from '../utils/rules';

export function ReduceFile({req,en,attach}:{req:StructuredDocRequirement;en:boolean;attach:(file:File)=>void}){
  const [busy,setBusy]=React.useState(false);
  const [failed,setFailed]=React.useState(false);
  const [copy,setCopy]=React.useState<File>();
  const [url,setUrl]=React.useState('');
  React.useEffect(()=>{
    if(!copy)return;
    const link=URL.createObjectURL(copy);
    setUrl(link);
    return ()=>URL.revokeObjectURL(link);
  },[copy]);
  const accepts=[...(req.allowedFormats.includes('pdf')?['.pdf']:[]),...(req.allowedFormats.includes('jpg')?['.jpg','.jpeg','.png']:[])];
  if(!accepts.length)return null;
  async function reduce(file:File){
    setCopy(undefined);setBusy(true);setFailed(false);
    try{
      const {shrink}=await import('../utils/shrink');
      setCopy(await shrink(file,req.maxSizeKb*1024));
    }catch{setFailed(true)}finally{setBusy(false)}
  }
  return <details className="doc-policy">
    <summary>{en?'File too large? Make a smaller copy':'फ़ाइल बड़ी है? छोटी कॉपी बनाएँ'}</summary>
    <p>{en?'On this device only. Up to 15 MB and 8 pages. Use scans or photos only. Digital signatures, forms and selectable text will be lost. Check the copy before attaching.':'सिर्फ़ इस डिवाइस पर। अधिकतम 15 MB और 8 पन्ने। सिर्फ़ स्कैन या फोटो चुनें। डिजिटल साइन, फॉर्म और चयन योग्य टेक्स्ट हट जाएँगे। जोड़ने से पहले कॉपी जाँचें।'}</p>
    <input type="file" aria-label={(en?'Reduce file size for ':'फ़ाइल छोटी करें ')+(en?req.labelEn:req.labelHi)} disabled={busy} accept={accepts.join(',')} onChange={e=>{const file=e.target.files?.[0];if(file)reduce(file);e.target.value=''}}/>
    <p role="status">{busy?(en?'Working…':'कॉपी बन रही है…'):failed?(en?'Could not make a readable copy. Try fewer pages or a different scan.':'साफ़ कॉपी नहीं बनी। कम पन्ने या अलग स्कैन आज़माएँ।'):''}</p>
    {copy&&url&&<><a href={url} target="_blank" rel="noopener noreferrer">{en?'Check copy':'कॉपी देखें'} · {Math.ceil(copy.size/1024)} KB</a>
      <button className="paper-btn" type="button" onClick={()=>{attach(copy);setCopy(undefined)}}>{en?'Attach copy':'कॉपी जोड़ें'}</button></>}
  </details>;
}
