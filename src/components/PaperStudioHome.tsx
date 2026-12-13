import React from 'react';
import { DocumentSample } from './DocumentSample';
import { BookUser, FileImage, Laptop, MapPin, X, Clock, MessageCircle } from 'lucide-react';
import { normalizeServiceId } from '../utils/rules';
import { BUSINESS_INFO } from '../config/businessInfo';
import type { AppView, DigitalService, Language } from '../types';

const artwork = '/assets/paper-studio/';
const categories = [
  { key: 'pdf_tools', icon: FileImage, en: 'PDF & Photo', hi: 'PDF और फ़ोटो', sub: 'PDF tools and photo sizing', subHi: 'PDF और फ़ोटो रीसाइज़' },
  { key: 'online_forms', icon: Laptop, en: 'Online Forms', hi: 'ऑनलाइन फ़ॉर्म', sub: 'Exams, scholarships, certificates', subHi: 'परीक्षा, छात्रवृत्ति और प्रमाणपत्र' },
  { key: 'resume_biodata', icon: BookUser, en: 'Resume & Biodata', hi: 'रिज़्यूमे और बायोडाटा', sub: 'CVs and marriage profiles', subHi: 'नौकरी और विवाह प्रोफ़ाइल' },
];
export const formCategories = [
  'govt_job_assistance', 'scholarship_admission', 'other_online_forms', 'bihar_certificates_ration',
  'voter_id', 'aadhaar', 'pan', 'passport_pcc', 'bihar_land_records', 'driving_licence_vehicle_rc',
  'digital_documents_epfo', 'pension_health_benefits', 'small_business_public_requests',
];
const samples = [
  { image: 'resume', en: 'Professional resume', hi: 'प्रोफ़ेशनल रिज़्यूमे', id: 'srv-modern-resume', category: 'resume_biodata' },
  { image: 'biodata', en: 'Marriage biodata', hi: 'विवाह बायोडाटा', id: 'srv-marriage-biodata', category: 'resume_biodata' },
  { image: 'forms', en: 'Application form', hi: 'आवेदन फ़ॉर्म', id: 'srv-govt-job-form', category: 'online_forms' },
  { image: 'photos', en: 'Passport photos', hi: 'पासपोर्ट फ़ोटो', id: 'srv-pdf-resize-merge', category: 'pdf_tools' },
];

interface Props {
  lang: Language;
  services: DigitalService[];
  browse: (category: string) => void;
  navigate: (view: AppView) => void;
  inspect: (service: DigitalService) => void;
  motionOff: boolean;
  children: React.ReactNode;
}
export function PaperStudioHome({ lang, services, browse, navigate, inspect, motionOff, children }: Props) {
  const en = lang === 'en';
  const [sample, setSample] = React.useState<(typeof samples)[number] | null>(null);
  const [zoomed, setZoomed] = React.useState(false);
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { if (sample) dialog.current?.showModal(); }, [sample]);
  return (
    <div className="paper-home" data-motion={motionOff ? 'off' : 'on'}>
      <section className="paper-hero">
        <div className="paper-wrap paper-hero-grid">
          <div className="paper-hero-copy">
            <p className="paper-location"><MapPin size={16} aria-hidden="true"/>{en ? 'Kateya, Gopalganj · Bihar' : 'कटेया, गोपालगंज · बिहार'}</p>
            <h1>{en ? 'Your documents,' : 'आपके दस्तावेज़,'}<br/><em>{en ? 'ready to go.' : 'बिल्कुल तैयार।'}</em></h1>
            <p className="paper-intro">{en ? 'Resumes, biodata and help with online forms, right here in Kateya.' : 'रिज़्यूमे, बायोडाटा और ऑनलाइन फ़ॉर्म भरने में मदद, यहीं कटेया में।'}</p>
            <div className="paper-actions"><button className="paper-btn primary" onClick={() => browse('all')}>{en ? 'Browse services' : 'सेवाएँ देखें'}</button><button className="paper-btn" onClick={() => navigate('track-order')}>{en ? 'Track order' : 'ऑर्डर ट्रैक करें'}</button></div>
          </div>
          <div className="paper-art"><picture><source media="(max-width: 680px)" srcSet={artwork + 'document-tray-small.webp'}/><img src={artwork + 'document-tray.webp'} width="1200" height="800" fetchPriority="high" alt={en ? 'A resume, floral biodata and photo floating above a terracotta document tray' : 'मिट्टी के रंग की ट्रे के ऊपर रिज़्यूमे, फूलों वाला बायोडाटा और फ़ोटो'}/></picture><div className="paper-layers" aria-hidden="true"><i className="paper-documents"/><i className="paper-portrait"/></div></div>
        </div>
      </section>
      <div className="paper-wrap">
        <nav className="paper-categories" aria-label={en ? 'Browse by service' : 'श्रेणी से सेवा चुनें'}>
          {categories.map(({key, icon: Icon, ...c}) => <button key={key} onClick={() => browse(key)}><span className="paper-icon"><Icon size={25} strokeWidth={1.5}/></span><span><strong>{en ? c.en : c.hi}</strong><small>{en ? c.sub : c.subHi}</small></span></button>)}
        </nav>
        <section id="work-samples" tabIndex={-1} className="paper-section">
          <div className="paper-section-heading"><h2>{en ? 'Work samples' : 'काम के नमूने'}</h2><span aria-hidden="true"/></div>
          <div className="paper-gallery">{samples.map(s => <button key={s.image} onClick={() => setSample(s)} aria-haspopup="dialog"><div><img loading="lazy" src={artwork + s.image + '.webp'} width="560" height="560" alt=""/></div><strong>{en ? s.en : s.hi}</strong></button>)}</div>
        </section>
        {children}
        <section className="paper-visit"><div><h2>{en ? 'Visit the centre' : 'केंद्र पर आएँ'}</h2><p><MapPin size={18}/>{en ? BUSINESS_INFO.addressEn : BUSINESS_INFO.addressHi}</p><p><Clock size={18}/>{en ? BUSINESS_INFO.workingDaysEn : BUSINESS_INFO.workingDaysHi}</p></div><div className="paper-actions"><a className="paper-btn primary" href={BUSINESS_INFO.googleMapsUrl} target="_blank" rel="noreferrer" data-testid="home-google-maps-btn">{en ? 'Get directions' : 'रास्ता देखें'}</a><a className="paper-btn" href={BUSINESS_INFO.whatsappUrl}><MessageCircle size={16}/>WhatsApp</a></div></section>
      </div>
      {sample && <dialog className="paper-sample-dialog" ref={dialog} aria-labelledby="sample-title" onClose={() => { setSample(null); setZoomed(false); }} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div><header className="sample-toolbar"><h2 id="sample-title">{en ? sample.en : sample.hi}</h2><button className="paper-btn" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>{zoomed ? (en ? 'Fit page' : 'पूरा पेज') : (en ? 'Zoom in' : 'ज़ूम करें')}</button><button className="paper-close" autoFocus aria-label={en ? 'Close sample' : 'नमूना बंद करें'} onClick={() => dialog.current?.close()}><X/></button></header>
        <div className="sample-viewport" tabIndex={0} aria-labelledby="sample-title">
          <div className="sample-page" data-zoomed={zoomed}>
            {sample.image === 'resume' || sample.image === 'biodata'
              ? <DocumentSample biodata={sample.image === 'biodata'} lang={lang}/>
              : <img src={artwork + sample.image + '.webp'} alt={en ? sample.en : sample.hi}/>}
          </div>
        </div>
        <div className="paper-sample-meta"><button className="paper-btn primary" onClick={() => { const match = services.find(s => normalizeServiceId(s.id) === sample.id); dialog.current?.close(); if (match) inspect(match); else browse(sample.category); }}>{en ? 'View service' : 'सेवा देखें'}</button></div></div>
      </dialog>}
    </div>
  );
}
