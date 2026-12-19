import {rankMatch} from '../utils/serviceSearch';
import { fallbackCover, artworkForService } from '../utils/catalogArtwork';
import { buildServiceWhatsAppUrl } from '../utils/rules';

type Pair = [string, string];
interface Form {
  name: Pair;
  summary: Pair;
  portal: string;
  otp?: 'required' | 'conditional';
  deadline?: string;
  category: 'certificate' | 'scholarship' | 'citizen';
  freeRegistration?: boolean;
}
const nsp = 'https://scholarships.gov.in/All-Scholarships';
const forms: Form[] = [
  { category: 'scholarship', name: ['INSPIRE science scholarship', 'INSPIRE विज्ञान छात्रवृत्ति'], summary: ['2025 Class XII cohort studying eligible basic or natural sciences. Check the merit criteria before applying.', '2025 में बारहवीं पास और पात्र मूल या प्राकृतिक विज्ञान पाठ्यक्रम में पढ़ रहे विद्यार्थी आवेदन से पहले मेरिट मानदंड देखें।'], deadline: '2026-12-07T23:59:00+05:30', portal: 'https://www.online-inspire.gov.in/' },
  { category: 'scholarship', name: ['NSP One-Time Registration', 'NSP एक बार पंजीकरण'], summary: ['Create the student’s OTR for scholarship applications. Keep the registered mobile ready and complete face authentication in the NSP app.', 'छात्रवृत्ति के लिए विद्यार्थी की OTR आईडी बनाएँ। पंजीकृत मोबाइल तैयार रखें और NSP ऐप पर चेहरा सत्यापन पूरा करें।'], otp: 'required', portal: 'https://scholarships.gov.in/Students' },
  { category: 'scholarship', name: ['AICTE Swanath scholarship · technical degree', 'AICTE स्वनाथ छात्रवृत्ति · तकनीकी डिग्री'], summary: ['For eligible technical degree students in the Swanath categories. Check the scheme specifications on NSP and sign in with your OTR.', 'स्वनाथ योजना की पात्र श्रेणियों के तकनीकी डिग्री विद्यार्थी NSP पर नियम देखें और OTR से लॉगिन करें।'], otp: 'conditional', deadline: '2026-12-31T23:59:59+05:30', portal: nsp },
  { category: 'scholarship', name: ['PM scholarship · CAPF & Assam Rifles', 'प्रधानमंत्री छात्रवृत्ति · CAPF और असम राइफल्स'], summary: ['For eligible dependants under the force-specific scheme. Check the service and course criteria on NSP before applying with OTR.', 'बल से संबंधित योजना के पात्र आश्रित NSP पर सेवा और पाठ्यक्रम की शर्तें जाँचें, फिर OTR से आवेदन करें।'], otp: 'conditional', deadline: '2026-12-31T23:59:59+05:30', portal: nsp },
  { category: 'certificate', name: ['Income, caste & residence certificates · Bihar', 'आय, जाति और निवास प्रमाणपत्र · बिहार'], summary: ['Choose your certificate on Bihar RTPS. Address jurisdiction, evidence and Aadhaar verification depend on the service.', 'बिहार RTPS पर प्रमाणपत्र चुनें। क्षेत्राधिकार, दस्तावेज़ और आधार सत्यापन सेवा पर निर्भर हैं।'], otp: 'conditional', portal: 'https://serviceonline.bihar.gov.in/' },
  { category: 'certificate', name: ['State certificates · ServicePlus', 'राज्य के प्रमाणपत्र · ServicePlus'], summary: ['Select the applicant’s state and district to find available certificate applications and track their status.', 'आवेदक का राज्य और ज़िला चुनकर उपलब्ध प्रमाणपत्र के फ़ॉर्म और आवेदन की स्थिति देखें।'], otp: 'conditional', portal: 'https://serviceonline.gov.in/' },
  { category: 'certificate', name: ['Disability certificate & UDID', 'दिव्यांगता प्रमाणपत्र और UDID'], summary: ['Apply online, then attend the designated hospital for assessment. Aadhaar eKYC updates use the linked mobile.', 'ऑनलाइन आवेदन के बाद जाँच के लिए निर्धारित अस्पताल जाएँ। आधार eKYC अपडेट में लिंक मोबाइल चाहिए।'], otp: 'conditional', portal: 'https://swavlambancard.gov.in/Applyforudid' },
  { category: 'citizen', name: ['New voter registration & corrections', 'नया वोटर पंजीकरण और सुधार'], summary: ['Use ECI Form 6 for new registration or Form 8 for address changes and corrections. The applicant verifies their own login.', 'नए पंजीकरण के लिए फ़ॉर्म 6 और पता बदलने या सुधार के लिए फ़ॉर्म 8 चुनें। लॉगिन सत्यापन आवेदक स्वयं करें।'], otp: 'required', portal: 'https://voters.eci.gov.in/' },
  { category: 'citizen', name: ['e-Shram self-registration', 'ई-श्रम स्व-पंजीकरण'], summary: ['Free registration for eligible unorganised workers aged 16–59. Self-registration uses an Aadhaar-linked mobile. For biometric registration visit a CSC or State Seva Kendra.', '16–59 वर्ष के पात्र असंगठित श्रमिकों के लिए निःशुल्क पंजीकरण। स्वयं आवेदन में आधार से जुड़ा मोबाइल चाहिए। बायोमेट्रिक पंजीकरण CSC या राज्य सेवा केंद्र में होता है।'], otp: 'required', freeRegistration: true, portal: 'https://eshram.gov.in/' },
  { category: 'citizen', name: ['Passport application & reissue', 'पासपोर्ट आवेदन और रीइश्यू'], summary: ['Complete the official application and schedule an appointment. The applicant visits the passport centre with the required documents.', 'आधिकारिक फ़ॉर्म भरें और अपॉइंटमेंट लें। आवेदक ज़रूरी दस्तावेज़ों के साथ पासपोर्ट केंद्र जाएँ।'], portal: 'https://www.passportindia.gov.in/psp/Apply' },
  { category: 'citizen', name: ['Learner’s licence application', 'लर्नर लाइसेंस आवेदन'], summary: ['Select your state on Sarathi. Aadhaar authentication, test and RTO visit requirements depend on your state and application route.', 'सारथी पर राज्य चुनें। आधार सत्यापन, टेस्ट और RTO जाने की प्रक्रिया राज्य और आवेदन विकल्प पर निर्भर है।'], otp: 'conditional', portal: 'https://sarathi.parivahan.gov.in/sarathiservice/stateSelection.do' },
];
export function matchingForms(category: string, search: string) {
  const q = search.trim().toLowerCase();
  return forms.filter(f => {
    const matches = ['all', 'government_forms', 'online_forms'].includes(category) ||
      (category === 'scholarship_admission' && f.category === 'scholarship') ||
      (category === 'other_online_forms' && f.category !== 'scholarship');
    return matches && rankMatch(q,'',f.name,f.summary)>0;
  });
}

export function GovernmentForms({ items, en }: { items: Form[]; en: boolean }) {
  if (!items.length) return null;
  const i = en ? 0 : 1;
  return <section className="gov-directory" aria-labelledby="gov-forms-heading">
    <h2 id="gov-forms-heading">{en ? 'Government forms & scholarships' : 'सरकारी फ़ॉर्म और छात्रवृत्तियाँ'}</h2>
    <p>{en ? 'Check eligibility and current dates on the official portal. The centre quotes any assistance charge separately from the official fee.' : 'पात्रता और वर्तमान तिथि आधिकारिक पोर्टल पर जाँचें। केंद्र का सहायता शुल्क सरकारी शुल्क से अलग बताया जाता है।'}</p>
    <p>{en ? 'Enter any OTP yourself on the official portal or app. Keep the code private, including on calls and WhatsApp.' : 'OTP आधिकारिक पोर्टल या ऐप पर स्वयं दर्ज करें। कॉल या WhatsApp पर भी कोड साझा न करें।'}</p>
    {([
      ['certificate', 'Certificates', 'प्रमाणपत्र'],
      ['scholarship', 'Scholarships', 'छात्रवृत्तियाँ'],
      ['citizen', 'Citizen services', 'नागरिक सेवाएँ'],
    ] as const).map(([category, labelEn, labelHi]) => {
      const now = Date.now();
      const group = items.filter(form => form.category === category);
      const rank = (form: Form) => !form.deadline ? 1 : now >= Date.parse(form.deadline) ? 2 : 0;
      group.sort((a, b) => rank(a) - rank(b) || (a.deadline ?? '').localeCompare(b.deadline ?? ''));
      return group.length > 0 && <section key={category} className="mt-5" aria-labelledby={`gov-group-${category}`}>
        <h3 id={`gov-group-${category}`} className="mb-3 text-lg font-bold">{en ? labelEn : labelHi}</h3>
        {category==='certificate' && <p className="category-hint">{en?'Choose the service for your state, district and local office. For Bihar, confirm the block or circle and the issuing authority before submitting.':'राज्य, ज़िला और स्थानीय कार्यालय देखकर सेवा चुनें। बिहार में आवेदन से पहले प्रखंड या अंचल और प्रमाणपत्र जारी करने वाला अधिकारी जाँचें।'}</p>}
        {category==='scholarship' && <p className="category-hint">{en?'Check the academic year, eligible course, income limit and student deadline in the latest official notice. Institute verification can have a different deadline. Dates below are saved references and may change.':'नए नोटिस में सत्र, कोर्स, आय सीमा और छात्र की अंतिम तिथि जाँचें। संस्थान के सत्यापन की तारीख अलग हो सकती है। नीचे दी तारीखें बदल सकती हैं।'}</p>}
        {([false,true] as const).map(archive=>{
          const cards=group.filter(f=>(rank(f)===2)===archive);
          if(!cards.length)return null;
          const grid=<div className="paper-service-list">{cards.map(f => {
          const ended = rank(f) === 2;
          const artCategory = category === 'scholarship' ? 'scholarship_admission' :
            f.portal.includes('eci.gov.in') ? 'voter_id' :
            f.portal.includes('parivahan.gov.in') ? 'driving_licence_vehicle_rc' : 'bihar_certificates_ration';
          const art = artworkForService({ id: '', titleEn: f.name[0], category: artCategory });
          return <article key={f.name[0]} className="paper-service gov-form">
            <div className="service-artwork"><img className="service-art-cover" src={art.cover} onError={fallbackCover} alt={en ? f.name[0] + " application assistance in Kateya" : f.name[1] + " के आवेदन में सहायता, कटेया"} loading="lazy" width={720} height={480}/></div>
            <div className="paper-service-body">
              <h4>{f.name[i]}</h4>
              {f.otp && <span className="gov-otp">{f.otp === 'required' ? (en ? 'OTP verification' : 'OTP सत्यापन') : (en ? 'OTP may be required' : 'OTP की ज़रूरत हो सकती है')}</span>}
              <p>{f.summary[i]}</p>
              {f.portal.includes('passportindia.gov.in')&&<details className="project-preview">
                <summary>{en?'Before your appointment':'अपॉइंटमेंट से पहले'}</summary>
                <p>{en?'Use Passport Seva’s Document Advisor for your case. Check your centre and time, bring the appointment reference, originals and any requested self-attested copies. For reissue, check the old passport requirements.':'Passport Seva के Document Advisor में अपनी सूची देखें। केंद्र और समय जाँचें। अपॉइंटमेंट नंबर, मूल दस्तावेज़ और माँगी गई स्वप्रमाणित प्रतियाँ ले जाएँ। रीइश्यू के लिए पुराने पासपोर्ट की शर्तें जाँचें।'}</p>
              </details>}
              {f.deadline && <small>{ended ? (en ? 'Listed date passed. Check for extensions' : 'दी गई तिथि बीती। विस्तार की सूचना जाँचें') : (en ? 'Student application deadline' : 'छात्र आवेदन की अंतिम तिथि')} · {new Date(f.deadline).toLocaleDateString(en ? 'en-IN' : 'hi-IN', {dateStyle:'medium',timeZone:'Asia/Kolkata'})}</small>}
              <div className="paper-service-actions"><a className="paper-btn primary" href={f.portal} target="_blank" rel="noreferrer">{en ? 'Official portal' : 'आधिकारिक पोर्टल'}</a>
              {!ended && !f.freeRegistration && <a className="paper-details-link" href={buildServiceWhatsAppUrl(f.name[i])}>{en ? 'Ask the centre' : 'केंद्र से पूछें'}</a>}</div>
            </div>
          </article>;
          })}</div>;
          return archive?<details className="doc-policy" key="previous">
            <summary>{en?'Past application windows':'पुरानी आवेदन अवधि'} ({cards.length})</summary>{grid}
          </details>:<div key="current">{grid}</div>;
        })}
      </section>;
    })}
  </section>;
}
