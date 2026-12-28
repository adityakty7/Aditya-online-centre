import { ServicePolicy } from './ServicePolicy';
import React from 'react';
import {
  AppView,
  CenterSettings,
  Language,
} from '../types';
import {
  BRAND_IDENTITY,
  BUSINESS_INFO,
  getActiveSocialLinks,
  SocialLinkItem,
} from '../config/businessInfo';
import {
  sanitizeString,
  validateContactMessageInput,
} from '../utils/rules';
import {
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Calendar,
  Globe,
  Shield,
  FileText,
  Smartphone,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Send,
  ArrowLeft,
  Ticket,
  Clock,
  Download,
  Printer,
} from 'lucide-react';

export interface ContactSubmissionPayload {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  orderId: string;
  preferredLanguage: Language;
}

interface InfoPagesViewProps {
  mode: 'contact' | 'privacy' | 'terms';
  lang: Language;
  settings: CenterSettings;
  onNavigate: (view: AppView) => void;
  onSubmitContactMessage: (payload: ContactSubmissionPayload) => Promise<string>;
}

function renderSocialIcon(key: SocialLinkItem['key']) {
  if (key === 'facebook') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="w-4 h-4 fill-current shrink-0"
      >
        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
      </svg>
    );
  }
  if (key === 'instagram') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="w-4 h-4 fill-current shrink-0"
      >
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
      </svg>
    );
  }
  return <Globe className="w-4 h-4 shrink-0" />;
}

export const InfoPagesView: React.FC<InfoPagesViewProps> = ({
  mode,
  lang,
  onNavigate,
  onSubmitContactMessage,
}) => {
  const [contactName, setContactName] = React.useState('');
  const [contactPhone, setContactPhone] = React.useState('');
  const [contactEmail, setContactEmail] = React.useState('');
  const [contactSubject, setContactSubject] = React.useState('');
  const [contactMessage, setContactMessage] = React.useState('');
  const [contactOrderId, setContactOrderId] = React.useState('');
  const [preferredLanguage, setPreferredLanguage] =
    React.useState<Language>(lang);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  function showFormError(message: string) {
    setFormError(message);
    requestAnimationFrame(() => {
      errorRef.current?.focus({ preventScroll: true });
      errorRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }
  const [savedMessageId, setSavedMessageId] = React.useState<string | null>(
    null
  );


  React.useEffect(() => {
    setPreferredLanguage(lang);
  }, [lang]);

  const activeSocialLinks = React.useMemo(() => getActiveSocialLinks(), []);

  if (mode === 'privacy') {
    return (
      <div className="bg-[#F7F3EA] min-h-screen">
        <section className="editorial-dark-grid text-[#F7F3EA] border-b border-[#272732] py-10 sm:py-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#FF5C35]">
              <Shield className="w-4 h-4 text-[#FFB547]" />
              <span>
                {lang === 'en'
                  ? 'Your information'
                  : 'ग्राहक डेटा और दस्तावेज़ सुरक्षा'}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F7F3EA] tracking-tight">
              {lang === 'en'
                ? 'Privacy Policy — Aditya Online Centre'
                : 'गोपनीयता नीति — आदित्य ऑनलाइन सेंटर'}
            </h1>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
          <div className="border-t-2 border-b border-[#101014] divide-y divide-[#DCD4C6] text-sm text-[#4A463E] leading-relaxed">
            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 font-mono-tabular text-xs font-bold uppercase text-[#C83713]">
                {lang === 'en' ? 'Information collected' : 'आपकी जानकारी'}
              </div>
              <div className="sm:col-span-9 text-[#101014]">
                {lang === 'en'
                  ? '1. Purpose of Data Collection: Aditya Online Centre (Kateya, Gopalganj, Bihar, India) collects only the information and supporting documents strictly required to prepare your requested resume, biodata, PDF formatting, or online form application.'
                  : '1. डेटा संग्रह का उद्देश्य: आदित्य ऑनलाइन सेंटर (कटेया, गोपालगंज, बिहार, भारत) केवल वही जानकारी और दस्तावेज़ एकत्र करता है जो आपके द्वारा मांगे गए रिज्यूमे, बायोडाटा, PDF या ऑनलाइन फॉर्म को तैयार करने के लिए आवश्यक हैं।'}
                <p className="mt-3">{lang==='en'
                  ? 'We may send the order ID and tracking link to your verified Google email through Gmail. This confirmation contains no attached documents.'
                  : 'हम Gmail के ज़रिए आपके सत्यापित Google ईमेल पर ऑर्डर आईडी और ट्रैकिंग लिंक भेज सकते हैं। इसमें दस्तावेज़ नहीं जोड़े जाते।'}</p>
                <p className="mt-3">{lang==='en'
                  ? 'If you request WhatsApp confirmation, we share your phone number and order ID with WhatsApp (Meta) to send that message. No documents are attached.'
                  : 'आपके अनुरोध पर पुष्टि भेजने के लिए आपका मोबाइल नंबर और ऑर्डर आईडी WhatsApp (Meta) को दिए जाते हैं। इस संदेश में दस्तावेज़ नहीं भेजे जाते।'}</p>
              </div>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 font-mono-tabular text-xs font-bold uppercase text-[#C83713]">
                {lang === 'en' ? 'Document storage' : 'दस्तावेज़ों का संग्रह'}
              </div>
              <div className="sm:col-span-9 text-[#101014]">
                {lang === 'en'
                  ? 'Signed-in customers can view their own orders and files. Authorized centre staff can access these files to complete the service. When you ask the centre to submit an application, the relevant official portal may receive the documents it requires.'
                  : 'लॉगिन किए हुए ग्राहक अपने ऑर्डर और फ़ाइलें देख सकते हैं। सेवा पूरी करने के लिए अधिकृत कर्मचारी भी फ़ाइलें देख सकते हैं। यदि आप आवेदन जमा करने को कहते हैं, तो ज़रूरी दस्तावेज़ संबंधित आधिकारिक पोर्टल पर भेजे जा सकते हैं।'}
              </div>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 font-mono-tabular text-xs font-bold uppercase text-[#C83713]">
                {lang === 'en' ? 'Passwords and OTPs' : 'पासवर्ड और ओटीपी'}
              </div>
              <div className="sm:col-span-9 text-[#101014]">
                {lang === 'en'
                  ? '3. Zero Credential Storage: We NEVER ask for, collect, or store banking passwords, UPI PINs, or sensitive one-time passwords (OTPs) inside application records.'
                  : '3. पासवर्ड या पिन कभी नहीं मांगा जाता: हम कभी भी आपका बैंक पासवर्ड, UPI पिन या संवेदनशील OTP संग्रहीत नहीं करते हैं।'}
              </div>
            </div>
            <div className="grid gap-4 py-6 sm:grid-cols-12">
              <h2 className="font-mono-tabular text-xs font-bold uppercase text-[#C83713] sm:col-span-3">
                {lang === 'en' ? 'Invoices and referrals' : 'बिल और रेफ़रल'}
              </h2>
              <p className="text-[#101014] sm:col-span-9">{lang === 'en'
                ? 'We keep billing and payment records for accounts. Anyone with a bill verification link can check the bill number, date, total, paid amount and cancellation status. Share it carefully. Referral codes stay in this browser tab for checkout. We use account and phone identifiers to prevent duplicate rewards. The inviter sees reward activity without your name, phone or documents.'
                : 'खाते के लिए बिल और भुगतान का रिकॉर्ड रखा जाता है। बिल जाँच लिंक वाला कोई भी व्यक्ति बिल नंबर, तारीख, कुल राशि, जमा राशि और बिल रद्द होने की स्थिति देख सकता है। लिंक सावधानी से साझा करें। रेफ़रल कोड इस टैब में रहता है। दोहरे रिवॉर्ड रोकने के लिए खाते और फ़ोन की पहचान का इस्तेमाल होता है। बुलाने वाले को रिवॉर्ड दिखता है, आपका नाम, फ़ोन या दस्तावेज़ नहीं।'}</p>
            </div>
            <div className="grid gap-4 py-6 sm:grid-cols-12">
              <h2 className="font-mono-tabular text-xs font-bold uppercase text-[#C83713] sm:col-span-3">
                {lang === 'en' ? 'File retention and deletion' : 'फ़ाइलें रखना और हटाना'}
              </h2>
              <div className="space-y-3 text-[#101014] sm:col-span-9">
                <p>{lang === 'en'
                  ? 'We use your files through application completion, including any requested correction. Without separate permission, staff should remove them after completion. There is no automatic deletion schedule. With your permission we can keep supporting documents for future orders until you withdraw it in order tracking. Payment proofs and voice notes are excluded from reuse. Contact us to request manual deletion.'
                  : 'आवेदन या सुधार पूरा होने तक फ़ाइलें इस्तेमाल होंगी। अलग अनुमति न हो तो काम पूरा होने पर कर्मचारी इन्हें हटाएँगे। अपने आप हटाने की व्यवस्था नहीं है। आपकी अनुमति पर सहायक दस्तावेज़ आगे के ऑर्डर के लिए रख सकते हैं। ट्रैकिंग में अनुमति वापस ले सकते हैं। भुगतान प्रमाण और आवाज़ का दोबारा उपयोग नहीं होता। फ़ाइल हटवाने के लिए संपर्क करें।'}</p>
                <p>{lang==='en'
                  ? 'For disaster recovery we may store encrypted copies in private Google Drive. Daily copies, including any backed-up order files, are scheduled for removal after 7 days. Weekly records without those files may remain for 28 days. Deletion from live records does not instantly remove earlier copies.'
                  : 'डेटा वापस पाने के लिए निजी Google Drive में एन्क्रिप्टेड कॉपी रखी जा सकती है। रोज़ की कॉपी और ऑर्डर फ़ाइलों की कॉपी 7 दिन बाद हटाने का शेड्यूल है। फ़ाइलों के बिना साप्ताहिक रिकॉर्ड 28 दिन तक रह सकते हैं। लाइव डेटा हटाने से पुरानी कॉपी तुरंत नहीं हटती।'}</p>
                <a
                  href={`${BUSINESS_INFO.mailtoUrl}?subject=${encodeURIComponent('Order document deletion request')}`}
                  className="inline-flex min-h-[44px] items-center gap-2 font-bold text-[#9F2D17] underline underline-offset-4"
                >
                  <Mail className="size-4" />
                  {lang === 'en' ? 'Request document deletion' : 'दस्तावेज़ हटाने का अनुरोध करें'}
                </a>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[44px] px-5 py-2.5 bg-[#101014] hover:bg-[#FF5C35] text-white text-xs font-mono-tabular uppercase tracking-wider font-bold transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {lang === 'en' ? 'Return to Home' : 'होम पेज पर वापस जाएं'}
            </span>
          </button>
        </section>
      </div>
    );
  }

  if (mode === 'terms') {
    return (
      <div className="bg-[#F7F3EA] min-h-screen">
        <section className="editorial-dark-grid text-[#F7F3EA] border-b border-[#272732] py-10 sm:py-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#FF5C35]">
              <FileText className="w-4 h-4 text-[#FFB547]" />
              <span>
                {lang === 'en'
                  ? 'Aditya Online Centre'
                  : 'सेवा की शर्तें और नियम'}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F7F3EA] tracking-tight">
              {lang === 'en'
                ? 'Terms of Service'
                : 'सेवा की शर्तें'}
            </h1>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
          <div className="border-t-2 border-b border-[#101014] divide-y divide-[#DCD4C6] text-sm leading-relaxed">
            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 font-mono-tabular text-xs font-bold uppercase text-[#C83713]">
                {lang === 'en' ? 'Service scope' : 'सेवा का दायरा'}
              </div>
              <div className="sm:col-span-9 text-[#101014]">
                {lang === 'en'
                  ? '1. Independent Cyber Cafe Assistance: Aditya Online Centre is an independent private digital services centre in Kateya, Gopalganj, Bihar, India. We provide typing, document formatting, and online form-filling assistance. We are not affiliated with any government department and do not issue official government certificates.'
                  : '1. स्वतंत्र डिजिटल सेवा केंद्र: आदित्य ऑनलाइन सेंटर कटेया, गोपालगंज, बिहार, भारत में एक स्वतंत्र निजी डिजिटल सेवा केंद्र है। हम टाइपिंग, दस्तावेज़ सुधार और फॉर्म भरने में सहायता प्रदान करते हैं। हम किसी सरकारी विभाग से संबद्ध नहीं हैं।'}
              </div>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 font-mono-tabular text-xs font-bold uppercase text-[#C83713]">
                {lang === 'en' ? 'UPI payments' : 'UPI भुगतान'}
              </div>
              <div className="sm:col-span-9 text-[#101014]">
                {lang === 'en'
                  ? '2. Manual UPI Payment Verification: Submitting a UTR number or payment screenshot marks an order as "Pending Verification". Work proceeds and deliverables are finalized once the centre administrator verifies the actual credit in the business bank account.'
                  : '2. मैनुअल UPI भुगतान सत्यापन: UTR नंबर या रसीद अपलोड करने पर भुगतान "सत्यापन लंबित" रहता है। बैंक खाते में वास्तविक राशि की पुष्टि के बाद ही भुगतान सत्यापित माना जाता है।'}
              </div>
            </div>

            <div className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 font-mono-tabular text-xs font-bold uppercase text-[#C83713]">
                {lang === 'en' ? 'Cancellation' : 'रद्द करना'}
              </div>
              <div className="sm:col-span-9 text-[#101014]">
                {lang === 'en'
                  ? '3. Order Cancellation: Customers may cancel an order while its status is Submitted, Under Review, or Awaiting Payment before document preparation starts.'
                  : '3. ऑर्डर रद्दीकरण: कार्य शुरू होने से पहले (Submitted, Under Review या Awaiting Payment स्थिति में) ग्राहक अपना ऑर्डर रद्द कर सकते हैं।'}
              </div>
            </div>
          </div>

          <p className="my-5">{lang === 'en'
            ? 'Referral codes apply to the first order only. See My account for the current minimum and reward. Credits are earned after verified payment and completion, last 90 days, and cover up to 20% of a centre fee. No cash value. Cancellation reverses the associated reward. Credits already used may be offset against later earnings. Government fees are excluded.'
            : 'रेफ़रल कोड सिर्फ पहले ऑर्डर पर लागू है। मौजूदा न्यूनतम शुल्क और रिवॉर्ड मेरा खाता में देखें। भुगतान सत्यापन और काम पूरा होने पर मिले क्रेडिट 90 दिन के लिए मान्य हैं। केंद्र शुल्क के 20% तक इनका उपयोग कर सकते हैं। नकद निकासी नहीं है। ऑर्डर रद्द होने पर रिवॉर्ड वापस लिया जाएगा। पहले इस्तेमाल हो चुके क्रेडिट का समायोजन अगले रिवॉर्ड से हो सकता है। सरकारी शुल्क पर छूट नहीं है।'}</p>
          <ServicePolicy en={lang==="en"}/>

          {/* Web Hosting Information */}
          <div className="bg-[#101014] text-[#F7F3EA] p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-base font-bold text-[#FFB547] font-display">
              <h2>
                {lang === 'en'
                  ? 'Platform Security & Hosting'
                  : 'प्लेटफ़ॉर्म सुरक्षा और होस्टिंग'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#D8D3C8] leading-relaxed">
              {lang === 'en'
                ? 'All customer orders, uploaded documents, and payment verification statuses are protected by Firebase Authentication and Firestore Security Rules.'
                : 'सभी ग्राहक ऑर्डर, अपलोड किए गए दस्तावेज़ और भुगतान सत्यापन स्थिति Firebase Authentication और Firestore सुरक्षा नियमों द्वारा सुरक्षित हैं।'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[44px] px-5 py-2.5 bg-[#101014] hover:bg-[#FF5C35] text-white text-xs font-mono-tabular uppercase tracking-wider font-bold transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {lang === 'en' ? 'Return to Home' : 'होम पेज पर वापस जाएं'}
            </span>
          </button>
        </section>
      </div>
    );
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateContactMessageInput({
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
      subject: contactSubject,
      message: contactMessage,
      orderId: contactOrderId,
      preferredLanguage,
    });

    if (!validation.valid) {
      showFormError(
        (lang === 'en' ? validation.errorEn : validation.errorHi) ||
          'Invalid input.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const msgId = await onSubmitContactMessage({
        name: sanitizeString(contactName, 100),
        phone: sanitizeString(contactPhone, 20),
        email: sanitizeString(contactEmail, 150),
        subject: sanitizeString(contactSubject, 150),
        message: sanitizeString(contactMessage, 1500),
        orderId: sanitizeString(contactOrderId, 40),
        preferredLanguage,
      });
      setSavedMessageId(msgId);
    } catch (err) {
      showFormError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Could not save your message to the database. Please try again.'
          : 'आपका संदेश डेटाबेस में सहेजा नहीं जा सका। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F7F3EA] min-h-screen">
      <header className="paper-wrap desk-contact">
        <div>
          <span className="desk-kicker">{lang === 'en' ? 'Kateya · Gopalganj' : 'कटेया · गोपालगंज'}</span>
          <h1 id="contact-page-heading">{lang === 'en' ? 'How can we help?' : 'हम आपकी क्या मदद करें?'}</h1>
          <p>{lang === 'en' ? 'Ask about a service, the documents you need or an existing order. Include your order ID if you have one.'
            : 'सेवा, ज़रूरी दस्तावेज़ या ऑर्डर के बारे में पूछें। अगर आपके पास ऑर्डर आईडी है तो उसे भी लिखें।'}</p>
        </div>
        <div className="desk-envelope" aria-hidden="true"><span/><i/></div>
      </header>

      <section
        aria-labelledby="contact-page-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 5 Columns: Verified Business Ledger & Direct Actions */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between border-b-2 border-[#101014] pb-3">
                <h2 className="font-display text-lg font-extrabold text-[#101014]">
                  {lang === 'en'
                    ? 'Get in touch'
                    : 'सीधा संपर्क माध्यम'}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  rel="noopener noreferrer"
                  aria-label={
                    lang === 'en'
                      ? `Chat on WhatsApp with ${BUSINESS_INFO.businessName} at ${BUSINESS_INFO.whatsappNumber}`
                      : `${BUSINESS_INFO.businessNameHi} से व्हाट्सएप (${BUSINESS_INFO.whatsappNumber}) पर चैट करें`
                  }
                  className="min-h-[48px] px-4 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'en'
                      ? 'Chat on WhatsApp'
                      : 'व्हाट्सएप पर चैट करें'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                </a>

                <a
                  href={BUSINESS_INFO.mailtoUrl}
                  aria-label={
                    lang === 'en'
                      ? `Send an email to ${BUSINESS_INFO.email}`
                      : `${BUSINESS_INFO.email} पर ईमेल भेजें`
                  }
                  className="min-h-[48px] px-4 py-3 bg-[#101014] hover:bg-[#FF5C35] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#FFB547] shrink-0" />
                  <span>{lang === 'en' ? 'Send Email' : 'ईमेल भेजें'}</span>
                </a>
              </div>

              {/* Direct Google Maps Direction Link Button */}
              <a
                href={BUSINESS_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="google-maps-direction-btn"
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-gradient-to-r from-[#FF5C35] to-[#E54922] hover:from-[#FF6B47] hover:to-[#FF5C35] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-[0_8px_24px_-6px_rgba(255,92,53,0.45)] transition-all"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'en'
                    ? 'Get Directions on Google Maps (Kateya Ward 08)'
                    : 'गूगल मैप्स (Google Maps) पर रास्ता देखें'}
                </span>
                <ExternalLink className="w-3.5 h-3.5 opacity-90 shrink-0" />
              </a>
            </div>

            {/* Verified Business Information Ledger */}
            <div className="divide-y divide-[#DCD4C6] border-t-2 border-b border-[#101014] text-sm">
              <div className="py-4 flex items-start gap-3">
                <Globe className="w-4 h-4 text-[#FF5C35] shrink-0 mt-1" />
                <dl>
                  <dt className="font-mono-tabular text-xs font-bold uppercase text-[#5C5852]">
                    {lang === 'en'
                      ? 'Business Name & Service Area'
                      : 'संस्था का नाम और सेवा क्षेत्र'}
                  </dt>
                  <dd className="text-[#101014] font-semibold mt-0.5">
                    {lang === 'en'
                      ? BUSINESS_INFO.businessName
                      : BUSINESS_INFO.businessNameHi}{' '}
                    —{' '}
                    <span className="font-normal text-[#4A463E]">
                      {lang === 'en'
                        ? BUSINESS_INFO.serviceAreaEn
                        : BUSINESS_INFO.serviceAreaHi}
                    </span>
                  </dd>
                </dl>
              </div>

              <div className="py-4 flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#FF5C35] shrink-0 mt-1" />
                <dl>
                  <dt className="font-mono-tabular text-xs font-bold uppercase text-[#5C5852]">
                    {lang === 'en' ? 'Business Address' : 'केंद्र का पता'}
                  </dt>
                  <dd className="text-[#101014] font-semibold mt-0.5">
                    {lang === 'en'
                      ? BUSINESS_INFO.addressEn
                      : BUSINESS_INFO.addressHi}
                  </dd>
                </dl>
              </div>

              <div className="py-4 flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-[#FF5C35] shrink-0 mt-1" />
                <dl>
                  <dt className="font-mono-tabular text-xs font-bold uppercase text-[#5C5852]">
                    {lang === 'en' ? 'WhatsApp Contact' : 'व्हाट्सएप नंबर'}
                  </dt>
                  <dd className="font-mono-tabular mt-0.5">
                    <a
                      href={BUSINESS_INFO.whatsappUrl}
                      rel="noopener noreferrer"
                      className="text-[#C83713] hover:underline font-bold"
                    >
                      {BUSINESS_INFO.whatsappNumber}
                    </a>
                  </dd>
                </dl>
              </div>

              {BUSINESS_INFO.phone.trim().length > 0 && (
                <div className="py-4 flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#FF5C35] shrink-0 mt-1" />
                  <dl>
                    <dt className="font-mono-tabular text-xs font-bold uppercase text-[#5C5852]">
                      {lang === 'en' ? 'Phone Number' : 'फ़ोन नंबर'}
                    </dt>
                    <dd className="font-mono-tabular text-[#101014] font-semibold mt-0.5">
                      <a href={`tel:+91${BUSINESS_INFO.phone}`} className="hover:underline">
                        +91 {BUSINESS_INFO.phone}
                      </a>
                    </dd>
                  </dl>
                </div>
              )}

              <div className="py-4 flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#FF5C35] shrink-0 mt-1" />
                <dl>
                  <dt className="font-mono-tabular text-xs font-bold uppercase text-[#5C5852]">
                    {lang === 'en' ? 'Business Email' : 'आधिकारिक ईमेल'}
                  </dt>
                  <dd className="font-mono-tabular break-all mt-0.5">
                    <a
                      href={BUSINESS_INFO.mailtoUrl}
                      className="text-[#C83713] hover:underline font-bold"
                    >
                      {BUSINESS_INFO.email}
                    </a>
                  </dd>
                </dl>
              </div>

              <div className="py-4 flex items-start gap-3">
                <Calendar className="w-4 h-4 text-[#FF5C35] shrink-0 mt-1" />
                <dl>
                  <dt className="font-mono-tabular text-xs font-bold uppercase text-[#5C5852]">
                    {lang === 'en'
                      ? 'Working Days & Hours'
                      : 'कार्य दिवस एवं समय'}
                  </dt>
                  <dd className="text-[#101014] font-semibold mt-0.5">
                    {lang === 'en'
                      ? BUSINESS_INFO.workingDaysEn
                      : BUSINESS_INFO.workingDaysHi}
                    <br/>{lang==="en"?"First reply in 30–60 minutes during working hours":"काम के समय में पहला जवाब 30–60 मिनट में"}
                  </dd>
                </dl>
              </div>
            </div>

            {activeSocialLinks.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#5C5852]">
                  {lang === 'en'
                    ? 'Connect on Social Media'
                    : 'सोशल मीडिया पर जुड़ें'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeSocialLinks.map((social) => (
                    <a
                      key={social.key}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] px-3.5 py-2 bg-[#FFFDF9] hover:bg-[#101014] hover:text-white border border-[#101014] text-xs font-semibold text-[#101014] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="flex items-center gap-2 truncate">
                        {renderSocialIcon(social.key)}
                        <span className="truncate">
                          {lang === 'en' ? social.labelEn : social.labelHi}
                        </span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right 7 Columns: Validated Firebase Contact Form */}
          <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#101014] p-6 sm:p-8 space-y-6">
            <div className="border-b-2 border-[#101014] pb-3">
              <h2 className="font-display text-xl font-extrabold text-[#101014]">
                {lang === 'en'
                  ? 'Send a message'
                  : 'संपर्क और पूछताछ संदेश भेजें'}
              </h2>
              <p className="text-xs text-[#5C5852] mt-1">
                {lang === 'en'
                  ? 'Messages are securely stored in our database and can only be read by authorized centre administrators.'
                  : 'आपका संदेश सुरक्षित डेटाबेस में सहेजा जाता है और केवल अधिकृत व्यवस्थापक (Admin) द्वारा पढ़ा जा सकता है।'}
              </p>
            </div>

            {savedMessageId ? (
              <div
                role="status"
                aria-live="polite"
                className="p-6 bg-emerald-50 border-l-4 border-emerald-700 text-sm text-emerald-950 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold">
                      {lang === 'en'
                        ? 'Message Saved Successfully!'
                        : 'आपका संदेश सफलतापूर्वक सहेज लिया गया है!'}
                    </h3>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      {lang === 'en'
                        ? 'Thank you for contacting Aditya Online Centre. Your inquiry has been recorded in our system for admin review.'
                        : 'आदित्य ऑनलाइन सेंटर से संपर्क करने के लिए धन्यवाद। आपका संदेश हमारे सिस्टम में दर्ज कर लिया गया है।'}
                    </p>
                    <div className="pt-1 text-xs font-mono-tabular text-emerald-800">
                      {lang === 'en' ? 'Reference ID: ' : 'संदर्भ आईडी: '}
                      <strong>{savedMessageId}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSavedMessageId(null);
                      setContactSubject('');
                      setContactMessage('');
                      setContactOrderId('');
                    }}
                    className="min-h-[42px] px-4 py-2 bg-[#FFFDF9] border border-emerald-700 text-emerald-950 text-xs font-bold hover:bg-emerald-100 transition-colors"
                  >
                    {lang === 'en'
                      ? 'Send Another Message'
                      : 'एक और संदेश भेजें'}
                  </button>
                  <a
                    href={BUSINESS_INFO.whatsappUrl}
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 py-2 bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {lang === 'en'
                        ? 'Also Message on WhatsApp'
                        : 'व्हाट्सएप पर भी संपर्क करें'}
                    </span>
                  </a>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleFormSubmit}
                noValidate
                className="space-y-5"
              >
                {formError && (
                  <div
                    ref={errorRef}
                    tabIndex={-1}
                    role="alert"
                    className="p-3.5 bg-red-50 border-l-4 border-red-600 text-xs text-red-900 flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                    >
                      {lang === 'en' ? 'Full Name *' : 'पूरा नाम *'}
                    </label>
                    <input
                      id="contact-name" autoComplete="name"
                      type="text"
                      required
                      maxLength={100}
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'e.g., Ramesh Kumar'
                          : 'जैसे: रमेश कुमार'
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                    >
                      {lang === 'en'
                        ? 'Phone / WhatsApp Number *'
                        : 'फ़ोन / व्हाट्सएप नंबर *'}
                    </label>
                    <input
                      id="contact-phone" autoComplete="tel"
                      type="tel"
                      required
                      maxLength={20}
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder={lang === 'en' ? 'e.g., 9876543210' : 'जैसे 9876543210'}
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm font-mono-tabular text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                    >
                      {lang === 'en'
                        ? 'Email Address (Optional)'
                        : 'ईमेल पता (वैकल्पिक)'}
                    </label>
                    <input
                      id="contact-email" autoComplete="email"
                      type="email"
                      maxLength={150}
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="customer@example.com"
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-order-id"
                      className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                    >
                      {lang === 'en'
                        ? 'Order ID (Optional)'
                        : 'ऑर्डर आईडी (वैकल्पिक)'}
                    </label>
                    <input
                      id="contact-order-id"
                      type="text"
                      maxLength={40}
                      value={contactOrderId}
                      onChange={(e) => setContactOrderId(e.target.value)}
                      placeholder="e.g., AOC-20261018-D101"
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm font-mono-tabular text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-8">
                    <label
                      htmlFor="contact-subject"
                      className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                    >
                      {lang === 'en' ? 'Subject *' : 'विषय (Subject) *'}
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      maxLength={150}
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'e.g., Question about Resume / Scholarship Form'
                          : 'जैसे: रिज्यूमे या छात्रवृत्ति फॉर्म के बारे में'
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor="contact-pref-lang"
                      className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                    >
                      {lang === 'en'
                        ? 'Preferred Language *'
                        : 'पसंदीदा भाषा *'}
                    </label>
                    <select
                      id="contact-pref-lang"
                      value={preferredLanguage}
                      onChange={(e) =>
                        setPreferredLanguage(
                          e.target.value === 'hi' ? 'hi' : 'en'
                        )
                      }
                      className="w-full min-h-[44px] px-3 py-2 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                    >
                      <option value="en">English (अंग्रेजी)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-msg"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en' ? 'Your Message *' : 'आपका संदेश *'}
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    required
                    maxLength={1500}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Describe the service or assistance you need...'
                        : 'आपको किस सेवा या फॉर्म में सहायता चाहिए, यहाँ लिखें...'
                    }
                    className="w-full px-3.5 py-2.5 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] px-5 py-3 bg-[#FF5C35] hover:bg-[#E54922] disabled:bg-slate-400 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? lang === 'en'
                        ? 'Saving Message...'
                        : 'संदेश सहेजा जा रहा है...'
                      : lang === 'en'
                      ? 'Submit Message'
                      : 'संदेश भेजें'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>

      </section>
    </div>
  );
};
