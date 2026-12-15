import React from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { HomeProps } from './HomeDiscovery';

const guides = [
  {
    key: 'bihar_certificates_ration', image: 'certificate', url: 'https://serviceonline.bihar.gov.in/',
    title: ['Apply for a Bihar income certificate', 'बिहार आय प्रमाणपत्र कैसे बनवाएँ'],
    steps: [
      ['On Bihar ServicePlus, choose the income certificate service and the issuing level required by your school or department.', 'बिहार ServicePlus पर आय प्रमाणपत्र चुनें। स्कूल या विभाग की माँग के अनुसार जारी करने वाला स्तर चुनें।'],
      ['Match your name and address to your records. Check the required declaration and proof for each source of income before submitting.', 'रिकॉर्ड से नाम और पता मिलाएँ। हर आय स्रोत की घोषणा और माँगे गए प्रमाण जाँचें।'],
      ['Save the acknowledgement number to track the application. Check the issuing authority and date on the downloaded certificate.', 'आवेदन ट्रैक करने के लिए पावती संख्या रखें। डाउनलोड के बाद अधिकारी और तारीख जाँचें।'],
    ],
  },
  {
    key: 'aadhaar', image: 'identity', url: 'https://uidai.gov.in/',
    title: ['Updating your Aadhaar mobile number','आधार में मोबाइल नंबर कैसे बदलें'],
    steps: [
      ['Check the current mobile update options on UIDAI. If the app cannot verify you, locate an authorised Aadhaar centre.', 'UIDAI पर मोबाइल अपडेट के मौजूदा विकल्प देखें। ऐप से सत्यापन न हो तो अधिकृत आधार केंद्र खोजें।'],
      ['Take your Aadhaar number and working phone. Complete verification yourself and confirm the new digits before accepting the change.', 'आधार नंबर और चालू फ़ोन साथ रखें। सत्यापन खुद करें और पुष्टि से पहले नया नंबर मिलाएँ।'],
      ['Keep the receipt and use its reference to check progress. Enter OTPs only in the official service.', 'रसीद रखें और उसके नंबर से स्थिति देखें। OTP केवल आधिकारिक सेवा में खुद डालें।'],
    ],
  },
  {
    key: 'scholarship_admission', image: 'scholarship', url: 'https://scholarships.gov.in/',
    title: ['Your scholarship checklist','छात्रवृत्ति के लिए ज़रूरी दस्तावेज़'],
    steps: [
      ['Read the scheme notice for the academic year, course, income criteria and separate application and institute deadlines.', 'योजना में सत्र, कोर्स, आय सीमा, आवेदन और संस्थान सत्यापन की अलग-अलग अंतिम तारीखें जाँचें।'],
      ['Keep your marksheet and admission proof ready. Check whether the scheme also asks for income, caste, residence or bank proof.', 'मार्कशीट और प्रवेश प्रमाण रखें। योजना में आय, जाति, निवास या बैंक प्रमाण की आवश्यकता जाँचें।'],
      ['Complete OTR where required. Match the spelling on all documents, preview the form and save the submitted copy.', 'ज़रूरत होने पर OTR पूरा करें। नाम की वर्तनी मिलाएँ, फ़ॉर्म दोबारा पढ़ें और जमा कॉपी रखें।'],
    ],
  },
  {
    key: 'pan', image: 'voter', url: 'https://www.incometax.gov.in/',
    title: ['Correct an existing PAN','पैन कार्ड में सुधार कैसे करें'],
    steps: [
      ['Use the authorised correction service for your existing PAN. Select reprint only when the recorded details are already correct.', 'मौजूदा पैन का अधिकृत सुधार विकल्प चुनें। दर्ज जानकारी सही हो तो ही रीप्रिंट चुनें।'],
      ['Mark the fields that need changes. Match the corrected name, date of birth and address with the accepted evidence.', 'बदलने वाले फ़ील्ड चुनें। सही नाम, जन्मतिथि और पता मान्य प्रमाण से मिलाएँ।'],
      ['Check the delivery address and fee before paying. Save the acknowledgement to track your request.', 'भुगतान से पहले पता और शुल्क जाँचें। ट्रैकिंग के लिए पावती रखें।'],
    ],
  },
  {
    key: 'resume_biodata', image: 'resume', url: '',
    title: ['Write a clear first resume','अपना पहला रिज़्यूमे बनाएँ'],
    steps: [
      ['Start with your name, contact details and target role. Keep your most relevant skills near the top.', 'नाम, संपर्क और वांछित पद से शुरुआत करें। ज़रूरी कौशल ऊपर रखें।'],
      ['Describe a project with an action and result. For example, mention the spreadsheet you built and how it reduced manual work.', 'प्रोजेक्ट में काम और नतीजा बताएँ। जैसे आपने कौन सी स्प्रेडशीट बनाई और उससे मैन्युअल काम कैसे घटा।'],
      ['Check dates, spelling and contact details. Export as a selectable-text PDF and open it on a phone before sending.', 'तारीख, वर्तनी और संपर्क जाँचें। टेक्स्ट वाली PDF बनाएँ और भेजने से पहले फ़ोन पर खोलें।'],
    ],
  },
];

export function HomeGuides({ en, browse }: Pick<HomeProps, 'en' | 'browse'>) {
  const [guide, setGuide] = React.useState<typeof guides[number]>();
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { if (guide) dialog.current?.showModal(); }, [guide]);
  const i = en ? 0 : 1;
  return <section className="paper-section">
    <h2>{en ? 'Practical guides' : 'आसान गाइड'}</h2>
    <div className="guide-row">{guides.map(item =>
      <button key={item.key} onClick={() => setGuide(item)} aria-haspopup="dialog">
        <img loading="lazy" src={'/assets/services/' + item.image + '-cover.webp'} alt=""/>
        <span>{item.title[i]}<ArrowUpRight/></span>
      </button>)}</div>
    {guide && <dialog ref={dialog} className="tool-dialog guide-dialog" aria-labelledby="guide-name" onClose={() => setGuide(undefined)}>
      <header><h3 id="guide-name">{guide.title[i]}</h3><button aria-label={en ? 'Close' : 'बंद करें'} onClick={() => dialog.current?.close()}><X/></button></header>
      <ol>{guide.steps.map(step => <li key={step[0]}>{step[i]}</li>)}</ol>
      <div className="paper-actions">
        {guide.url && <a className="paper-btn" href={guide.url} target="_blank" rel="noreferrer">{en ? 'Official portal' : 'आधिकारिक पोर्टल'} ↗</a>}
        <button className="paper-btn primary" onClick={() => { dialog.current?.close(); browse(guide.key); }}>{en ? 'Get help' : 'मदद लें'}</button>
      </div>
    </dialog>}
  </section>;
}
