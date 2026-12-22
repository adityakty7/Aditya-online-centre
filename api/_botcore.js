import { validName } from '../src/utils/waOrder.js';
import { randomInt } from 'node:crypto';
import { rates, label, needsQuote, publicService } from './_pricing.js';
// Aditya Online Centre — WhatsApp bot core for the Vercel webhook function.
// Customer-facing language: English. The live service catalog comes from the
// website's Firestore 'services' collection (loaded by the webhook); the
// CATALOG below is only an offline fallback. The menu is a WhatsApp interactive list
// (tap "Select Service" and choose); numbers/keywords still work as fallback.
// Orders are written to the website's Firestore 'orders' collection by the
// caller via the injected store. Refs use the website format AOC-YYYYMMDD-XXXX.
'use strict';

const CATALOG = {
 "services": [
  {
   "id": "srv-modern-resume",
   "category": "resume_biodata",
   "titleEn": "Professional Job Resume / CV (ATS-Ready)",
   "titleHi": "प्रोफेशनल जॉब रिज्यूमे / सीवी (ATS-रेडी)",
   "priceInr": 99,
   "estimatedTimeEn": "2 to 4 Hours",
   "estimatedTimeHi": "2 से 4 घंटे",
   "docs": [
    {
     "labelEn": "10th Marksheet / Matric Certificate",
     "labelHi": "10वीं (मैट्रिक) मार्कशीट",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "12th / Graduation / Technical Marksheet",
     "labelHi": "12वीं / स्नातक / कंप्यूटर डिप्लोमा मार्कशीट",
     "required": false,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Passport-size Photo",
     "labelHi": "पासपोर्ट साइज फोटो",
     "required": false,
     "maxSizeKb": 300
    }
   ]
  },
  {
   "id": "srv-marriage-biodata",
   "category": "resume_biodata",
   "titleEn": "Traditional & Modern Marriage Biodata",
   "titleHi": "पारंपरिक और आधुनिक विवाह बायोडाटा",
   "priceInr": 99,
   "estimatedTimeEn": "2 to 3 Hours",
   "estimatedTimeHi": "2 से 3 घंटे",
   "docs": [
    {
     "labelEn": "Handwritten Family & Personal Details Sheet",
     "labelHi": "हस्तलिखित पारिवारिक और व्यक्तिगत विवरण पेज",
     "required": false,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Passport-size Photo",
     "labelHi": "पासपोर्ट साइज फोटो",
     "required": false,
     "maxSizeKb": 300
    }
   ]
  },
  {
   "id": "srv-hindi-english-typing",
   "category": "letters_formatting",
   "titleEn": "Official Application Letter & Bilingual Typing",
   "titleHi": "आधिकारिक आवेदन पत्र और हिंदी/अंग्रेजी टाइपिंग",
   "priceInr": 49,
   "estimatedTimeEn": "1 to 3 Hours",
   "estimatedTimeHi": "1 से 3 घंटे",
   "docs": [
    {
     "labelEn": "Handwritten Draft / Supporting Notes",
     "labelHi": "हस्तलिखित आवेदन ड्राफ्ट / मैटर पेज",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Aadhaar Card / ID Reference",
     "labelHi": "आधार कार्ड / पहचान संदर्भ",
     "required": false,
     "maxSizeKb": 500
    }
   ]
  },
  {
   "id": "srv-pdf-resize-merge",
   "category": "pdf_tools",
   "titleEn": "PDF Merge, Compression & Photo/Signature Resize Pack",
   "titleHi": "PDF मर्ज, साइज कम करना और फोटो/हस्ताक्षर रीसाइज पैक",
   "priceInr": 40,
   "estimatedTimeEn": "1 to 2 Hours",
   "estimatedTimeHi": "1 से 2 घंटे",
   "docs": [
    {
     "labelEn": "Document / Marksheet Scan to Resize or Merge",
     "labelHi": "रीसाइज या मर्ज करने के लिए मुख्य दस्तावेज़",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Passport-size Photo (For Dimension Resize)",
     "labelHi": "पासपोर्ट साइज फोटो (माप सेट करने हेतु)",
     "required": false,
     "maxSizeKb": 300
    },
    {
     "labelEn": "Signature (Hindi / English)",
     "labelHi": "हस्ताक्षर (हिंदी / अंग्रेजी)",
     "required": false,
     "maxSizeKb": 200
    }
   ]
  },
  {
   "id": "srv-govt-job-form",
   "category": "govt_job_assistance",
   "titleEn": "Recruitment & Competitive Exam Online Form Assistance",
   "titleHi": "सरकारी नौकरी और प्रतियोगी परीक्षा ऑनलाइन फॉर्म सहायता",
   "priceInr": 149,
   "estimatedTimeEn": "3 to 6 Hours",
   "estimatedTimeHi": "3 से 6 घंटे",
   "docs": [
    {
     "labelEn": "Aadhaar Card",
     "labelHi": "आधार कार्ड",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "10th Marksheet / Matric Certificate",
     "labelHi": "10वीं (मैट्रिक) मार्कशीट",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Passport-size Photo",
     "labelHi": "पासपोर्ट साइज फोटो",
     "required": true,
     "maxSizeKb": 300
    },
    {
     "labelEn": "Signature (Hindi / English)",
     "labelHi": "हस्ताक्षर (हिंदी और अंग्रेजी)",
     "required": true,
     "maxSizeKb": 200
    },
    {
     "labelEn": "12th / Intermediate Marksheet",
     "labelHi": "12वीं (इंटरमीडिएट) मार्कशीट",
     "required": false,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Caste / EWS / OBC Certificate",
     "labelHi": "जाति / EWS / OBC प्रमाणपत्र",
     "required": false,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Residence / Domicile Certificate",
     "labelHi": "निवास प्रमाणपत्र (Domicile)",
     "required": false,
     "maxSizeKb": 500
    }
   ]
  },
  {
   "id": "srv-scholarship-admission",
   "category": "scholarship_admission",
   "titleEn": "Bihar Post-Matric Scholarship & College Admission Assistance",
   "titleHi": "बिहार पोस्ट-मैट्रिक छात्रवृत्ति और कॉलेज नामांकन सहायता",
   "priceInr": 90,
   "estimatedTimeEn": "4 to 8 Hours",
   "estimatedTimeHi": "4 से 8 घंटे",
   "docs": [
    {
     "labelEn": "Bonafide Certificate",
     "labelHi": "बोनाफाइड प्रमाणपत्र",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Admission / College Fee Receipt",
     "labelHi": "नामांकन / कॉलेज शुल्क रसीद",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Income Certificate",
     "labelHi": "आय प्रमाणपत्र",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Residence Certificate",
     "labelHi": "निवास प्रमाणपत्र",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Caste Certificate",
     "labelHi": "जाति प्रमाणपत्र",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Aadhaar Card",
     "labelHi": "आधार कार्ड",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Previous Exam Marksheet (10th / 12th)",
     "labelHi": "पिछली कक्षा की मार्कशीट (10वीं / 12वीं)",
     "required": false,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Bank Passbook",
     "labelHi": "बैंक पासबुक",
     "required": false,
     "maxSizeKb": 500
    }
   ]
  },
  {
   "id": "srv-citizen-form-support",
   "category": "other_online_forms",
   "titleEn": "Citizen Portal Form & Certificate Application Assistance",
   "titleHi": "आरटीपीएस (जाति/आय/निवास) व अन्य ऑनलाइन फॉर्म सहायता",
   "priceInr": 60,
   "estimatedTimeEn": "3 to 6 Hours",
   "estimatedTimeHi": "3 से 6 घंटे",
   "docs": [
    {
     "labelEn": "Aadhaar Card",
     "labelHi": "आधार कार्ड",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Self-Declaration Form (Shapath Patra)",
     "labelHi": "स्व-घोषणा पत्र (शपथ पत्र)",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Passport-size Photo",
     "labelHi": "पासपोर्ट साइज फोटो",
     "required": true,
     "maxSizeKb": 300
    },
    {
     "labelEn": "Supporting Family / Land / Address Proof",
     "labelHi": "सहायक पता / खतियान / राशन कार्ड प्रमाण",
     "required": false,
     "maxSizeKb": 500
    }
   ]
  },
  {
   "id": "srv-aadhaar-pan-update",
   "category": "other_online_forms",
   "titleEn": "Aadhaar Demographic & PAN Correction Form Assistance",
   "titleHi": "आधार पता एवं पैन कार्ड सुधार फॉर्म सहायता",
   "priceInr": 49,
   "estimatedTimeEn": "2 to 4 Hours",
   "estimatedTimeHi": "2 से 4 घंटे",
   "docs": [
    {
     "labelEn": "Aadhaar Card (Front & Back)",
     "labelHi": "आधार कार्ड (आगे और पीछे)",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Valid Address / DOB Proof (Residence Cert / Marksheet)",
     "labelHi": "वैध पता या जन्मतिथि प्रमाण (निवास प्रमाणपत्र / मार्कशीट)",
     "required": true,
     "maxSizeKb": 500
    },
    {
     "labelEn": "Existing PAN Card Copy",
     "labelHi": "मौजूदा पैन कार्ड की प्रति",
     "required": false,
     "maxSizeKb": 500
    }
   ]
  }
 ]
};

const OPERATOR_WA = '916206800799';

// Short names for WhatsApp list rows (row titles are limited to 24 characters).
const SHORT_NAMES = {
  'srv-modern-resume': 'Job Resume / CV',
  'srv-marriage-biodata': 'Marriage Biodata',
  'srv-hindi-english-typing': 'Typing & Letters',
  'srv-pdf-resize-merge': 'PDF Tools',
  'srv-govt-job-form': 'Govt Job Exam Form',
  'srv-scholarship-admission': 'Scholarship & Admission',
  'srv-citizen-form-support': 'Citizen Certificates',
  'srv-aadhaar-pan-update': 'Aadhaar & PAN Update',
};

function priceLabel(s) {
  if (rates[s.id]) return label(publicService(s), true);
  if (s.minPriceInr && s.maxPriceInr && s.minPriceInr !== s.maxPriceInr) {
    return `₹${s.minPriceInr}–₹${s.maxPriceInr}`;
  }
  return `₹${s.priceInr}`;
}

function serviceRow(s) {
  return {
    id: s.id,
    title: (SHORT_NAMES[s.id] || s.titleEn || 'Service').slice(0, 24),
    description: `${priceLabel(s)} • ${s.estimatedTimeEn || ''}`.slice(0, 72),
  };
}

function categoryLabel(catalog, key) {
  const meta = (catalog.categories || {})[key];
  if (meta && meta.labelEn) return meta.labelEn;
  return String(key || 'Other Services').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// WhatsApp list messages allow at most 10 rows total. With more than 10
// active services the menu becomes two steps: category first, then service.
function pageRows(items, page, prefix, back = false) {
  const size = back ? 8 : 9;
  const pages = Math.ceil(items.length / size);
  const current = Number.isSafeInteger(page) && page >= 0 && page < pages ? page : 0;
  const rows = items.slice(current * size, (current + 1) * size);
  if (pages > 1) rows.push({ id: prefix + ((current + 1) % pages), title: current + 1 === pages ? 'First page' : 'Next page', description: (current+1)+' / '+pages });
  if (back) rows.push({ id:'menu:categories', title:'All categories' });
  return rows;
}

function menuListMessage(catalog = CATALOG, page = 0) {
  const services = catalog.services || [];
  if (!services.length) return {kind:'text', text:'Services unavailable. Please try again later.'};
  const grouped = services.length > 10;
  const counts = new Map();
  for (const s of services) counts.set(s.category || 'other', (counts.get(s.category || 'other') || 0) + 1);
  const categories = [...counts].map(([key,n]) => ({
    id:'cat:'+key, title:categoryLabel(catalog,key).slice(0,24), description:n+(n===1?' service':' services')
  }));
  return {
    kind:'list', body:'🙏 Aditya Online Centre · सेवा चुनें / Choose a service. Type STATUS for your order.',
    buttonText: grouped ? 'Select Category' : 'Select Service',
    sectionTitle: grouped ? 'Service Categories' : 'Our Services',
    rows: grouped ? pageRows(categories,page,'categories:') : services.map(serviceRow)
  };
}

function categoryServicesMessage(catalog, key, page = 0) {
  const services = catalog.services.filter(s => (s.category || 'other') === key);
  if (!services.length) return menuListMessage(catalog);
  return {
    kind:'list', body:categoryLabel(catalog,key)+' · सेवा चुनें / Choose a service',
    buttonText:'Select Service', sectionTitle:categoryLabel(catalog,key).slice(0,24),
    rows:pageRows(services.map(serviceRow),page,'services:'+key+':',true)
  };
}

function menuTextFallback(catalog = CATALOG) {
  const lines = catalog.services.map((s, i) => `${i + 1}. ${s.titleEn} — ${priceLabel(s)}`);
  return `🙏 Welcome to *Aditya Online Centre*!\n\nWhich service do you need? Send the number:\n\n${lines.join('\n')}\n\nTo check your order, type *STATUS*.`;
}

function checklistMessage(service) {
  const req = service.docs.filter(d => d.required);
  const opt = service.docs.filter(d => !d.required);
  let t = `✅ *${service.titleEn}*\n💰 Price: ${priceLabel(service)} | ⏱ Time: ${service.estimatedTimeEn}\n\n`;
  if (req.length || opt.length) {
    t += `📋 *Documents needed — please send photos/PDFs here:*\n`;
    t += req.map((d, i) => `${i + 1}. ${d.labelEn}`).join('\n');
  } else {
    t += `📋 No documents are needed for this service.`;
  }
  if (opt.length) {
    t += `\n\n📎 *If you have them, also send (optional):*` + opt.map(d => `• ${d.labelEn}`).join('\n');
  }
  if (req.length || opt.length) t += '\nSend only files for this order. Done authorises private storage for processing until closure. Send in the order listed. JPEG/PNG up to 10 MB (signature 5 MB), PDF up to 15 MB. We reduce photos automatically. If a file cannot fit, send a clearer or smaller copy.';
  t += `\n\nWhen you have sent everything, tap *Done* below (or type DONE).`;
  return { kind: 'buttons', text: t, buttons: [{ id: 'done', title: '✅ Done' }, { id: 'status', title: '📦 My Status' }] };
}

function requiredCount(service) {
  return service.docs.filter(d => d.required).length;
}

function newRef(now = new Date()) {
  now = new Date(now.getTime() + 330 * 60000);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = randomInt(36 ** 4).toString(36).padStart(4,'0').toUpperCase();
  return `AOC-${y}${m}${d}-${suffix}`;
}

const STATUS_FRIENDLY = {
  'Submitted': 'Submitted ✅ (received)',
  'In Progress': 'In Process ⏳ (work is going on)',
  'Completed': 'Ready 🎉 (your document is ready)',
  'Delivered': 'Done ✅ (completed)',
  'Under Review': 'Under Review 👀',
  'Cancelled': 'Cancelled ❌',
};

function statusText(ref, order) {
  const st = STATUS_FRIENDLY[order.status] || order.status;
  return `📦 *Ref #${ref}*\nService: ${order.serviceTitleEn}\nStatus: ${st}`;
}

function pickService(session, service) {
  if (needsQuote(service.id) || publicService(service).priceInr !== service.priceInr) {
    session.stage = 'menu';
    session.serviceId = null;
    return { kind: 'text', text: rates[service.id]?.portal || ('Please confirm the full total for ' + service.titleEn + ' with Aditya before payment. Do not send personal documents here.') };
  }
  session.stage = 'collecting';
  session.serviceId = service.id;
  session.quotedPrice = service.priceInr;
  session.sourceNoticeShown = service.docs.length > 0;
  session.mediaIds = [];
  session.sources = [];
  session.docsReceived = 0;
  if(session.ref)session.lastRef=session.ref;
  session.ref = null;
  return checklistMessage(service);
}

// store: { getOrder(ref), createOrder(ref, data), setOrderStatus(ref, status) }
// session (mutated): { stage, serviceId, docsReceived, ref, name }
// input: { text } | { document: true } | { selectId } | { buttonId }
// returns { replies: [messageDescriptor], operatorNotices: [text] }
async function handleCustomer(store, session, input, customerWa, profileName, catalog = CATALOG) {
  const replies = [];
  const operatorNotices = [];
  const text = (input.text || '').trim();
  if (session.registered && !validName(session.profile?.name) &&
      !/^status$|^AOC-/i.test(text) && input.buttonId !== 'status' &&
      !['register_name','confirm_name'].includes(session.stage)) {
    session.stage = 'register_name';
    session.correcting = true;
    session.mediaIds = [];
    session.sources = [];
    session.docsReceived = 0;
    return { replies:[{kind:'text',text:'Please enter your full name before starting a new application. अपना पूरा नाम लिखें।'}], operatorNotices };
  }

  if (session.stage === 'register_start') {
    session.stage = 'register_name';
    replies.push({ kind: 'text', text: '🙏 Welcome to *Aditya Online Centre*!\n\nYou are messaging us for the first time, so let us note your details first.\n\nPlease tell me your *full name*.' });
    return { replies, operatorNotices };
  }
  if (['register_address','register_mobile'].includes(session.stage) && !validName(session.regName)) {
    session.stage = 'register_name';
    return {replies:[{kind:'text',text:'Please enter your full name.'}],operatorNotices};
  }
  if (session.stage === 'confirm_name' || session.stage === 'register_name' || session.stage === 'register_address' || session.stage === 'register_mobile') {
    return handleRegistration(store, session, input, customerWa, replies, operatorNotices, catalog);
  }

  if (input.buttonId === 'status' || /^status$/i.test(text) || /AOC-\d{8}-[A-Z0-9]{4}/i.test(text)) {
    const m = text.match(/AOC-\d{8}-[A-Z0-9]{4}/i);
    const ref = (m ? m[0] : session.ref || '').toUpperCase();
    if (ref) {
      const o = await store.getOrder(ref);
      if (o && o.customerWa === customerWa && o.customerId === 'whatsapp-' + customerWa) { replies.push({ kind: 'text', text: statusText(ref, o) }); return { replies, operatorNotices }; }
    }
    if (session.stage === 'collecting') {
      replies.push({ kind: 'text', text: 'Your order is not confirmed yet — please send your documents and tap Done first.' });
    } else {
      replies.push({ kind: 'text', text: 'No order found yet. Please select a service first, or send the correct Ref number.' });
      replies.push(menuListMessage(catalog));
    }
    return { replies, operatorNotices };
  }

  if (/^(menu|cancel|मेनू|रद्द)$/i.test(text)) {
    session.stage = 'menu';
    session.serviceId = null;
    session.mediaIds = [];
    session.sources = [];
    session.docsReceived = 0;
    return {replies:[menuListMessage(catalog)], operatorNotices};
  }
  if (input.selectId) {
    const page = /^services:(.+):(\d+)$/.exec(input.selectId);
    if (page) return { replies:[categoryServicesMessage(catalog,page[1],Number(page[2]))], operatorNotices };
    if (input.selectId.startsWith('categories:')) return { replies:[menuListMessage(catalog,Number(input.selectId.slice(11)))], operatorNotices };
    if (input.selectId === 'menu:categories') {
      replies.push(menuListMessage(catalog));
      return { replies, operatorNotices };
    }
    if (input.selectId.startsWith('cat:')) {
      replies.push(categoryServicesMessage(catalog, input.selectId.slice(4)));
      return { replies, operatorNotices };
    }
    const service = catalog.services.find(s => s.id === input.selectId);
    if (service) { replies.push(pickService(session, service)); return { replies, operatorNotices }; }
  }

  if (session.stage === 'collecting') {
    const service = catalog.services.find(s => s.id === session.serviceId);
    if (!service) { session.stage = 'menu'; replies.push(menuListMessage(catalog)); return { replies, operatorNotices }; }
    if (needsQuote(service.id) || publicService(service).priceInr !== service.priceInr) {
      replies.push(pickService(session, service));
      return {replies, operatorNotices};
    }
    if (session.quotedPrice !== service.priceInr) {
      replies.push({kind:'text',text:'Please review the current price and resend the required documents.'},pickService(session,service));
      return {replies,operatorNotices};
    }
    if(input.rejectedFile) return {replies:[{kind:'text',text:'File not counted. Send a clear, well-lit JPG/PNG or a smaller PDF. Keep all corners visible. फाइल नहीं जुड़ी। साफ़ फोटो या छोटी PDF भेजें।'}],operatorNotices};
    if (input.invalidMedia || input.document) {
      if (!service.docs.length) return {replies:[{kind:'text',text:'No documents needed. Please do not send personal files. Tap Done to submit.'}], operatorNotices};
      if (!session.sourceNoticeShown) return {replies:[{kind:'text',text:'Please review the updated file notice and resend your files.'},pickService(session,service)],operatorNotices};
      const ids = session.mediaIds || [];
      if (input.invalidMedia || !input.mediaId || ids.includes(input.mediaId) || ids.length >= 20) {
        replies.push({kind:'text',text:'Send a separate photo or PDF for each document, up to 20. Duplicate files are not counted.'});
        return {replies,operatorNotices};
      }
      if(input.source && (input.source.slot!==ids.length || input.source.serviceId!==service.id)){
        return {replies:[{kind:'text',text:'Please send this file again, one document at a time.'}],operatorNotices};
      }
      session.mediaIds = [...ids,input.mediaId];
      session.sources = [...(session.sources || []), input.source || null];
      session.docsReceived = session.mediaIds.length;
      const need = requiredCount(service);
      if (session.docsReceived < need) {
        replies.push({ kind: 'text', text: `✅ Document received (${session.docsReceived}/${need}). Please keep sending the rest — tap Done when finished.` });
      } else {
        replies.push({ kind: 'text', text: `✅ ${session.docsReceived} document${session.docsReceived===1?'':'s'} received. If that is all, tap Done or type *DONE*.` });
      }
      return { replies, operatorNotices };
    }
    if (input.buttonId === 'done' || /^done$/i.test(text)) {
      const need = requiredCount(service);
      if (session.docsReceived < need) {
        replies.push({kind:'text',text:'Documents received: '+session.docsReceived+'/'+need+'. Please send the remaining documents before Done.'});
        return { replies, operatorNotices };
      }
      const ref = newRef();
      session.ref = ref;
      session.stage = 'ordered';
      await store.createOrder(ref, {
        service, customerWa,
        customerName: (session.profile && session.profile.name) || session.name || 'WhatsApp Customer',
        customerPhone: session.profile ? session.profile.mobile : null,
        customerLocation: session.profile ? session.profile.address : null,
        docsReceived: session.docsReceived, docsRequired: need, sources: session.sources || [],
      });
      session.sources = [];
      session.mediaIds = [];
      replies.push({ kind: 'text', text: `*Centre order received*\n\nRef #${ref}\nService: ${service.titleEn}\n💰 Price: ₹${service.priceInr}\nPayment pending · Manual review required\n\nType STATUS here to track your order. Documents are subject to review. Thank you! 🙏` });
      operatorNotices.push(`🔔 *New WhatsApp order*\nRef: ${ref}\nService: ${service.titleEn} (₹${service.priceInr})\nCustomer: ${session.name || ''} (${customerWa})\nDocuments: ${session.docsReceived} received · minimum ${need} required${session.docsReceived >= need ? '' : ' ⚠️ incomplete'}`);
      return { replies, operatorNotices };
    }
    replies.push({ kind: 'text', text: 'Please keep sending your documents 📎 Tap Done when finished.' });
    return { replies, operatorNotices };
  }

  let idx = -1;
  if (/^\d+$/.test(text)) idx = parseInt(text, 10) - 1;
  if (idx < 0 || idx >= catalog.services.length) {
    const low = text.toLowerCase();
    if (low.length >= 4) {
      idx = catalog.services.findIndex(s => {
        const words = (s.titleEn.toLowerCase() + ' ' + s.id.replace(/^srv-/, '').replace(/-/g, ' ')).split(/[^a-z]+/);
        return words.some(w => w.length >= 4 && (w === low || w.startsWith(low) || low.startsWith(w)));
      });
    }
  }
  if (idx >= 0 && idx < catalog.services.length) {
    replies.push(pickService(session, catalog.services[idx]));
    return { replies, operatorNotices };
  }

  replies.push(menuListMessage(catalog));
  if (session.stage !== 'ordered') session.stage = 'menu';
  return { replies, operatorNotices };
}

async function handleRegistration(store, session, input, customerWa, replies, operatorNotices, catalog = CATALOG) {
  const text = (input.text || '').trim();
  if (session.stage === 'confirm_name') {
    if (input.buttonId === 'edit_name' || /^(no|edit|नहीं)$/i.test(text)) {
      session.stage = 'register_name';
      delete session.regName;
      return {replies:[{kind:'text',text:'Please type your full name again.'}],operatorNotices};
    }
    if (input.buttonId !== 'confirm_name' && !/^(yes|हाँ|हां)$/i.test(text)) {
      return {replies:[{kind:'text', text:'Confirm ' + session.regName + '? Reply YES or EDIT.'}],operatorNotices};
    }
    if (session.correcting && session.profile) {
      session.profile.name = session.name = session.regName;
      await store.saveProfile(customerWa,session.profile);
      delete session.regName;
      delete session.correcting;
      session.stage = 'menu';
      return {replies:[menuListMessage(catalog)],operatorNotices};
    }
    session.stage = 'register_address';
    return {replies:[{kind:'text',text:'Thanks, ' + session.regName + '! Please send your village / address.'}],operatorNotices};
  }
  if (input.document || input.selectId || input.buttonId) {
    replies.push({ kind: 'text', text: 'Please type the answer here first 🙏' });
    return { replies, operatorNotices };
  }
  if (session.stage === 'register_name') {
    if (!validName(text)) {
      replies.push({ kind: 'text', text: 'Please tell me your *full name*.' });
      return { replies, operatorNotices };
    }
    session.regName = text;
    session.stage = 'confirm_name';
    replies.push({kind:'buttons',text:'Is this your name? क्या यह आपका नाम है?\n' + text,
      buttons:[{id:'confirm_name',title:'Yes / हाँ'},{id:'edit_name',title:'Edit / बदलें'}]});
    return { replies, operatorNotices };
  }
  if (session.stage === 'register_address') {
    if (text.length < 3 || text.length > 120) {
      replies.push({ kind: 'text', text: 'Please send your *village / address*.' });
      return { replies, operatorNotices };
    }
    session.regAddress = text;
    session.stage = 'register_mobile';
    replies.push({ kind: 'text', text: 'Got it 👍\n\nNow please send your *mobile number* (10 digits) — we will contact you on this number about your order.' });
    return { replies, operatorNotices };
  }
  // register_mobile
  const digits = text.replace(/\D/g, '');
  if (!/^(?:91)?[6-9]\d{9}$/.test(digits)) {
    replies.push({ kind: 'text', text: 'That does not look right. Please send a valid *10-digit mobile number*.' });
    return { replies, operatorNotices };
  }
  const profile = { name: session.regName || 'Customer', address: session.regAddress || '', mobile: digits.slice(-10) };
  session.profile = profile;
  session.name = profile.name;
  session.registered = true;
  session.stage = 'menu';
  delete session.regName;
  delete session.regAddress;
  await store.saveProfile(customerWa, profile);
  operatorNotices.push('🆕 *New customer registered*\nName: ' + profile.name + '\nAddress: ' + profile.address + '\nMobile: ' + profile.mobile + '\nWhatsApp: ' + customerWa);
  replies.push({ kind: 'text', text: '✅ Thank you, ' + profile.name + '! Your details are saved.\n\nNow please choose your service 👇' });
  replies.push(menuListMessage(catalog));
  return { replies, operatorNotices };
}

// Operator commands: "<REF> PROCESS" / "<REF> READY" / "<REF> DONE"
async function handleOperator(store, text) {
  const m = (text || '').trim().match(/^(AOC-\d{8}-[A-Z0-9]{4})\s+(PROCESS|READY|DONE)$/i);
  if (!m) return { matched: false, ack: null, notify: null };
  const ref = m[1].toUpperCase();
  const o = await store.getOrder(ref);
  if (!o?.customerWa || o.customerId !== 'whatsapp-'+o.customerWa) return { matched: true, ack: `Ref ${ref} not found.`, notify: null };
  const cmd = m[2].toUpperCase();
  const newStatus = cmd === 'PROCESS' ? 'In Progress' : cmd === 'READY' ? 'Completed' : 'Delivered';
  if (['Cancelled','Delivered'].includes(o.status) || (o.status === 'Completed' && cmd !== 'DONE') ||
      (o.priceInr !== 0 && o.paymentStatus !== 'Verified') || (cmd === 'DONE' && o.status !== 'Completed')) {
    return {matched:true,ack:'Review payment and status in the admin panel first.',notify:null};
  }
  await store.setOrderStatus(ref, newStatus);
  const msg = cmd === 'PROCESS'
    ? `⏳ *Ref #${ref}* — your work is now in process.`
    : cmd === 'READY'
      ? `🎉 *Ref #${ref}* — your document is ready! It will reach you shortly.`
      : `✅ *Ref #${ref}* — your work is complete. Thank you! 🙏`;
  return { matched: true, ack: `✅ ${ref} → ${newStatus}`, notify: o.customerWa ? { to: o.customerWa, text: msg } : null };
}

export { pickService, priceLabel, serviceRow, CATALOG, OPERATOR_WA, menuListMessage, categoryServicesMessage, menuTextFallback, checklistMessage, handleCustomer, handleOperator, newRef };
