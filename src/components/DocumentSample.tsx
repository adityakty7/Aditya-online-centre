import type { Language } from '../types';

export function DocumentSample({ biodata, lang }: { biodata: boolean; lang: Language }) {
  const en = lang === 'en';
  const sections = biodata ? [
    [en ? 'Personal details' : 'व्यक्तिगत परिचय', en ? 'Education · Bachelor of Arts' : 'शिक्षा · कला स्नातक', en ? 'Languages · Hindi and English' : 'भाषाएँ · हिन्दी और अंग्रेज़ी'],
    [en ? 'Family & home' : 'परिवार और निवास', en ? 'Hometown · Gopalganj, Bihar' : 'गृह नगर · गोपालगंज, बिहार', en ? 'Family values · Education and mutual respect' : 'पारिवारिक मूल्य · शिक्षा और आपसी सम्मान'],
    [en ? 'Interests' : 'रुचियाँ', en ? 'Reading, music and gardening' : 'पढ़ना, संगीत और बागवानी'],
  ] : [
    [en ? 'Profile' : 'परिचय', en ? 'Commerce graduate seeking an office assistant role. Comfortable preparing documents in Hindi and English.' : 'कार्यालय सहायक के पद के लिए वाणिज्य स्नातक। हिन्दी और अंग्रेज़ी में दस्तावेज़ तैयार करने का अनुभव।'],
    [en ? 'Education' : 'शिक्षा', en ? 'Bachelor of Commerce · 2025' : 'वाणिज्य स्नातक · 2025', en ? 'Coursework in accounting and business communication' : 'लेखांकन और व्यावसायिक संचार का अध्ययन'],
    [en ? 'Skills' : 'कौशल', en ? 'Spreadsheets · Data entry · Bilingual typing' : 'स्प्रेडशीट · डेटा एंट्री · द्विभाषी टाइपिंग'],
    [en ? 'Project' : 'परियोजना', en ? 'Created a spreadsheet to track monthly expenses and summarise totals.' : 'मासिक खर्च और कुल राशि दर्ज करने के लिए स्प्रेडशीट तैयार की।'],
  ];
  return <article className={'document-sheet ' + (biodata ? 'biodata-sheet' : 'resume-sheet')}>
    <p>{en ? 'Illustrative sample' : 'उदाहरण'}</p>
    <h3>{biodata ? (en ? 'Marriage biodata' : 'विवाह बायोडाटा') : (en ? 'Ananya Kumar' : 'अनन्या कुमार')}</h3>
    <div>{biodata ? (en ? 'Ananya Kumar' : 'अनन्या कुमार') : (en ? 'Office Assistant · Gopalganj, Bihar' : 'कार्यालय सहायक · गोपालगंज, बिहार')}</div>
    {sections.map(([heading, ...lines]) => <section key={heading}><h4>{heading}</h4>{lines.map(line => <p key={line}>{line}</p>)}</section>)}
  </article>;
}
