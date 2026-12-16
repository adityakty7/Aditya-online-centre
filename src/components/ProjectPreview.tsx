import React from 'react';
const examples:Record<string,[string,string]>={
  website:['Share the page list, content, domain and launch date.','पेज सूची, सामग्री, डोमेन और लॉन्च की तारीख बताएँ।'],
  software:['Try a stock entry. Share staff roles, device count, existing records and required reports.','स्टॉक एंट्री आज़माएँ। कर्मचारी की भूमिका, डिवाइस, पुराने रिकॉर्ड और रिपोर्ट बताएँ।'],
  ecommerce:['Try a sample cart. Specify product count, payment gateway, shipping and maintenance needs.','कार्ट आज़माएँ। उत्पाद संख्या, भुगतान गेटवे, डिलीवरी और रखरखाव बताएँ।'],
  app:['Try a sample booking. Specify the platform, screens, backend and developer account. Testing comes before store submission and review.','बुकिंग आज़माएँ। प्लेटफ़ॉर्म, स्क्रीन, बैकएंड और डेवलपर खाता बताएँ। टेस्ट के बाद स्टोर में आवेदन और समीक्षा होती है।'],
};
export function ProjectPreview({id,en}:{id:string;en:boolean}){
  const [count,set]=React.useState(0);
  const item=examples[id];
  if(!item)return null;
  return <details className="project-preview">
    <summary>{en?'Example & quote checklist':'उदाहरण और कोटेशन की जानकारी'}</summary>
    <p>{item[en?0:1]}</p>
    <p>{en?'Confirm delivery dates, revision count, support period and recurring costs in the written quote before paying.':'भुगतान से पहले लिखित कोटेशन में डिलीवरी की तारीख, बदलाव की संख्या, सपोर्ट की अवधि और नियमित खर्च तय करें।'}</p>
    {id==='website'?<a href="/" className="paper-btn">{en?'Explore this website':'यह वेबसाइट देखें'}</a>:<div className="sample-counter">
      <b>{en?'Demo only':'केवल डेमो'}</b>
      {id==='app'?<button type="button" onClick={()=>set(count?0:1)}>{count?(en?'10 am selected · Undo':'सुबह 10 बजे चुना · हटाएँ'):(en?'Choose 10 am':'सुबह 10 बजे चुनें')}</button>:<>
        <span>{id==='software'?(en?'Pens in stock':'स्टॉक में पेन'):(en?'Notebook · ₹50':'कॉपी · ₹50')}</span>
        <button type="button" disabled={count===0} aria-label={en?'Remove one':'एक हटाएँ'} onClick={()=>set(count-1)}>−</button>
        <output>{count}{id==='ecommerce'?' · ₹'+count*50:''}</output>
        <button type="button" aria-label={en?'Add one':'एक जोड़ें'} onClick={()=>set(count+1)}>+</button>
      </>}
    </div>}
  </details>;
}

const guide:Record<string,[string,string]>={
  voter_id:['New registration uses Form 6. For an existing voter, choose the Form 8 address or correction option.','पहली बार पंजीकरण के लिए फॉर्म 6। पता या जानकारी बदलने के लिए फॉर्म 8 चुनें।'],
  driving_licence_vehicle_rc:['We prepare the online form. Tests, original document checks and RTO visits depend on the issuing office.','हम ऑनलाइन फॉर्म तैयार करते हैं। टेस्ट, मूल दस्तावेज़ की जाँच और RTO में उपस्थिति कार्यालय तय करता है।'],
  aadhaar:['Status guidance requires no ID upload. Complete authentication or biometrics yourself through UIDAI or an authorised centre.','स्थिति की जानकारी के लिए पहचान पत्र अपलोड नहीं चाहिए। UIDAI या अधिकृत केंद्र पर सत्यापन या बायोमेट्रिक खुद करें।'],
  letters_formatting:['Example — To the Principal, please issue my enrolment certificate for the current session. Confirm pages and edits before paying.','नमूना — प्रधानाचार्य महोदय, कृपया वर्तमान सत्र का नामांकन प्रमाणपत्र जारी करें। भुगतान से पहले पृष्ठ और संशोधन तय करें।'],
  resume_biodata:['Choose English or Hindi, share your preferred layout and confirm revisions before payment.','हिंदी या अंग्रेज़ी, पसंद का डिज़ाइन और संशोधन भुगतान से पहले तय करें।'],
  govt_job_assistance:['Have the exam name, notification link and closing date ready. Check eligibility on the official notice.','परीक्षा का नाम, विज्ञापन का लिंक और अंतिम तारीख तैयार रखें। पात्रता आधिकारिक विज्ञापन में देखें।'],
  pan:['The listed amount covers preparation. Authorised provider charges are separate.','यह शुल्क फॉर्म तैयार करने का है। अधिकृत प्रदाता का शुल्क अलग है।'],
};
export function CategoryHint({id,en}:{id:string;en:boolean}){
  return guide[id]?<p className="category-hint">{guide[id][en?0:1]}</p>:null;
}
