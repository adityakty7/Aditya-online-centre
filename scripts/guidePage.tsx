import { label as totalLabel } from '../api/_pricing.js';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUSINESS_INFO as centre } from '../src/config/businessInfo';
import { type Guide, guides, guidePath } from '../src/data/guides';
import { routeUrl } from '../src/utils/routes';
import type { DigitalService, Language } from '../src/types';

type Pair = [string, string];
// Keep article-only text out of the interactive homepage bundle.
export const advice: Record<string, { intro: Pair; example: Pair }> = {
  'bihar-income-certificate': {
    intro: ['Applying for a Bihar income certificate through RTPS? Check the issuing level, income period and proof your school or department requires.',
      'बिहार आरटीपीएस से आय प्रमाणपत्र के लिए आवेदन करने से पहले जारी करने वाला स्तर, आय की अवधि और ज़रूरी प्रमाण जाँचें।'],
    example: ['For a scholarship, read the certificate date in the scheme notice. A valid older certificate can still fall outside that window. Check whether the applicant or a parent must be named before starting a fresh application.',
      'छात्रवृत्ति के लिए योजना की सूचना में प्रमाणपत्र जारी होने की तारीख की शर्त देखें। पुराना प्रमाणपत्र उस अवधि से बाहर हो सकता है। आवेदन से पहले जाँचें कि प्रमाणपत्र विद्यार्थी के नाम से चाहिए या अभिभावक के।'],
  },
  'aadhaar-mobile-update': {
    intro: ['Changing a mobile number linked to Aadhaar? Check UIDAI options, what to take to an authorised centre and how to track the update.',
      'आधार में मोबाइल नंबर बदलने के लिए यूआईडीएआई के विकल्प, अधिकृत केंद्र पर ले जाने वाली चीज़ें और अपडेट की स्थिति जाँचने का तरीका जानें।'],
    example: ['If you lost the old SIM, tell the operator you cannot receive its OTP. Ask which verification method is available before paying. We can help locate an authorised centre. Only UIDAI and its authorised channels can change the record.',
      'पुराना सिम खो गया है तो बताएं कि उस पर ओटीपी नहीं मिल सकता। भुगतान से पहले सत्यापन का तरीका पूछें। हम अधिकृत केंद्र खोजने में मदद कर सकते हैं। रिकॉर्ड में बदलाव यूआईडीएआई के अधिकृत माध्यम से ही होता है।'],
  },
  'scholarship-documents': {
    intro: ['Prepare a scholarship application with separate checks for fresh and renewal forms, bank details and institute verification.',
      'छात्रवृत्ति के नए आवेदन या नवीनीकरण से पहले बैंक विवरण, पढ़ाई के कागज़ और संस्थान सत्यापन की तैयारी करें।'],
    example: ['If you received a scholarship last year, check whether the same scheme requires a renewal. Keep your previous application ID. After submitting, check for a separate institute verification step and note its deadline.',
      'पिछले साल छात्रवृत्ति मिली थी तो उसी योजना में नवीनीकरण का नियम देखें। पुरानी आवेदन आईडी रखें। फॉर्म जमा करने के बाद संस्थान के सत्यापन की स्थिति और अंतिम तारीख भी देखें।'],
  },
  'pan-correction': {
    intro: ['Compare PAN correction and reprint requests. Check the spelling, supporting proof and delivery address before submitting.',
      'पैन कार्ड में सुधार और रीप्रिंट का अंतर समझें। आवेदन से पहले नाम की वर्तनी, प्रमाण और डिलीवरी का पता जाँचें।'],
    example: ['If the card is lost but your recorded details are correct, check the reprint option. If your recorded name is wrong, a reprint will repeat the error. Use correction for the existing PAN and keep the reference number.',
      'कार्ड खो गया है और रिकॉर्ड सही है तो रीप्रिंट विकल्प देखें। रिकॉर्ड में नाम गलत है तो रीप्रिंट से वही गलती फिर छपेगी। मौजूदा पैन में सुधार कराएँ और संदर्भ संख्या रखें।'],
  },
  'first-resume': {
    intro: ['Make a first job résumé with examples from coursework, projects or volunteering and a PDF employers can open on a phone.',
      'पहली नौकरी के लिए पढ़ाई, प्रोजेक्ट या स्वयंसेवा के उदाहरणों से रिज़्यूमे बनाएँ। भेजने से पहले फोन पर PDF जाँचें।'],
    example: ['For a data entry role, replace “Computer knowledge” with a specific task you actually completed, such as “Checked attendance entries in Excel and flagged duplicate roll numbers.” Leave out Aadhaar, PAN and bank details.',
      'डेटा एंट्री की नौकरी में “कंप्यूटर का ज्ञान” की जगह वह काम लिखें जो आपने किया हो। जैसे “Excel में हाज़िरी जाँची और दो बार दर्ज रोल नंबर पहचाने।” आधार, पैन और बैंक विवरण न लिखें।'],
  },
  'bihar-farmer-id': {
    intro: ['Identify the right Bihar farmer registration number and check PM-KISAN status before starting another registration.',
      'बिहार में फार्मर आईडी और कृषि डीबीटी पंजीकरण का अंतर जानें। नया आवेदन करने से पहले पीएम-किसान की स्थिति देखें।'],
    example: ['A request for the 13-digit Bihar agriculture registration number is different from a PM-KISAN status enquiry. Take the notice or a screenshot with personal numbers covered. For a registry request, check the land details with the current jamabandi.',
      'बिहार कृषि विभाग की 13 अंकों की पंजीकरण संख्या माँगी गई है तो पीएम-किसान की स्थिति दिखाना पर्याप्त नहीं होगा। सूचना या निजी नंबर छिपाकर उसका स्क्रीनशॉट लाएँ। फार्मर रजिस्ट्री के लिए ज़मीन का ब्यौरा मौजूदा जमाबंदी से मिलाएँ।'],
  },
  'bihar-bhu-lagan': {
    intro: ['Find the correct jamabandi, check Bihar land rent and keep payment evidence if the online receipt is delayed.',
      'बिहार में भू-लगान भरने से पहले सही जमाबंदी खोजें, बकाया देखें और ऑनलाइन रसीद में देरी होने पर भुगतान का प्रमाण रखें।'],
    example: ['Two raiyats may have the same name in a mauza. Compare the plot number and area as well. If the entry is wrong, record the discrepancy and check the correction process with the circle office before paying.',
      'एक मौज़े में दो रैयतों के नाम एक जैसे हो सकते हैं। खेसरा और रकबा भी मिलाएँ। प्रविष्टि गलत दिखे तो अंतर लिख लें और भुगतान से पहले अंचल कार्यालय से सुधार की प्रक्रिया पूछें।'],
  },
  'pf-withdrawal': {
    intro: ['Review UAN details, KYC and bank information before an EPFO claim. Learn what to check if a previous claim was rejected.',
      'ईपीएफओ में दावा भेजने से पहले यूएएन, केवाईसी और बैंक विवरण मिलाएँ। पुराना दावा खारिज हुआ है तो अगला कदम समझें।'],
    example: ['If the rejection mentions bank details, compare the account shown on the member portal with your active account. Check the correction status before submitting again. Never give an operator your UAN password or OTP.',
      'दावा बैंक विवरण के कारण खारिज हुआ है तो सदस्य पोर्टल पर दिखने वाले खाते को चालू खाते से मिलाएँ। दोबारा दावा भेजने से पहले सुधार की स्थिति देखें। यूएएन पासवर्ड या ओटीपी किसी को न बताएँ।'],
  },
};

export function renderGuide(g: Guide, lang: Language, services: DigitalService[]) {
  const en = lang === 'en', i = en ? 0 : 1;
  const home = en ? '/' : '/hi';
  const related = services.filter(s => g.services.includes(s.id) && s.isActive);
  const content = advice[g.slug];
  return renderToStaticMarkup(<>
    <header><nav aria-label={en ? 'Navigation' : 'नेविगेशन'}>
      <a className="brand" href={home}><img src="/centre.webp" width="34" height="34" alt=""/>{en ? centre.businessName : centre.businessNameHi}</a>
      <a href={guidePath(g,!en)} lang={en ? 'hi' : 'en'}>{en ? 'हिन्दी' : 'English'}</a>
    </nav></header>
    <main>
      <article>
        <p className="kicker"><a href={home}>{en ? 'Home' : 'होम'}</a> / {en ? 'Practical guides' : 'आसान गाइड'}</p>
        <h1>{g.title[i]}</h1>
        <p className="intro">{content.intro[i]}</p>
        <img className="cover" width="720" height="480" src={'/assets/services/'+g.image+'-cover.webp'} alt={g.title[i]}/>
        <h2>{en ? 'Steps to follow' : 'इन चरणों का पालन करें'}</h2>
        <ol>{g.steps.map(step => <li key={step[0]}>{step[i]}</li>)}</ol>
        <aside><h2>{en ? 'A practical example' : 'एक उदाहरण'}</h2><p>{content.example[i]}</p></aside>
        {g.url && <p><a href={g.url} rel="noreferrer">{en ? 'Check the official portal' : 'आधिकारिक पोर्टल देखें'} ↗</a></p>}
      </article>
      <section>
        <h2>{en ? 'Help in Kateya, Gopalganj' : 'कटेया, गोपालगंज में सहायता'}</h2>
        <p>{en ? centre.addressEn : centre.addressHi}<br/>{en ? centre.workingDaysEn : centre.workingDaysHi}</p>
        <p>{en ? 'Confirm the total for your application before paying.' : 'भुगतान से पहले अपने आवेदन का कुल शुल्क तय करें।'}</p>
        {related.map(s => <p key={s.id}><a href={routeUrl('service-detail',s.id,'all',lang)}>{en?s.titleEn:s.titleHi} · {totalLabel(s,en)}</a></p>)}
        <a className="cta" href={routeUrl('contact','','all',lang)}>{en ? 'Contact the centre' : 'सेंटर से संपर्क करें'} →</a>
      </section>
      <section><h2>{en ? 'More guides' : 'अन्य गाइड'}</h2>
        <ul>{guides.filter(other=>other!==g).map(other=><li key={other.slug}><a href={guidePath(other,en)}>{other.title[i]}</a></li>)}</ul>
      </section>
    </main>
    <footer><nav><a href={routeUrl('services','','all',lang)}>{en?'Services':'सेवाएँ'}</a>
      <a href={home+'#work-samples'}>{en?'Work samples':'काम के नमूने'}</a>
      <a href={home+'#free-tools'}>{en?'Free tools':'मुफ़्त टूल'}</a>
    </nav></footer>
  </>);
}

export const guideStyle = `
*{box-sizing:border-box}
body{margin:0;background:#fff9ed;color:#15233a;font:1.075rem/1.65 system-ui,sans-serif;overflow-wrap:anywhere}
main,nav{max-width:50rem;margin:auto;padding:1.25rem}
nav,.brand{display:flex;align-items:center;gap:.65rem}
nav{justify-content:space-between;flex-wrap:wrap}
header,footer,.cta{background:#142036;color:#fff6e4}
a{color:#9b3910;text-underline-offset:.2em}
nav a{color:inherit}
.brand,.cta{font-weight:750;text-decoration:none}
.brand img{border-radius:.5rem}
h1,h2{line-height:1.25;text-wrap:balance}
h1{font-size:clamp(2rem,5vw,3rem);margin:.45em 0}
h2{font-size:1.45rem}
.intro{font-size:1.15em}
.kicker,li::marker{color:#953908;font-weight:700}
.cover{float:right;width:36%;height:auto;margin:0 0 1rem 1.5rem;border-radius:1rem}
li{margin-bottom:.8rem}
ul,ol{padding-left:1.5rem}
aside{clear:both;background:#ffe9ce;padding:1rem 1.4rem;border-left:.3rem solid #f66920}
aside h2,aside p{margin:.35rem 0}
section{border-top:1px solid #dfccb2;margin-top:2rem;padding-top:.5rem}
.cta{display:inline-block;border-radius:2rem;padding:.75rem 1.15rem}
@media(max-width:36rem){.cover{float:none;margin:0;width:100%}nav{font-size:.92rem}}
`;
