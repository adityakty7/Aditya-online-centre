import { BUSINESS_INFO, getActiveSocialLinks } from '../config/businessInfo';
import type { AppView, Language } from '../types';

interface Props {
  lang: Language;
  navigate: (view: AppView) => void;
  onStaff: () => void;
  admin: boolean;
}
export function PaperFooter({ lang, navigate, onStaff, admin }: Props) {
  const en = lang === 'en';
  return <footer className="paper-footer">
    <div className="paper-wrap">
      <div className="paper-footer-grid">
        <div><button className="paper-footer-brand" onClick={() => navigate('home')}>{en ? 'Aditya Online Centre' : 'आदित्य ऑनलाइन सेंटर'}</button><p>{en ? 'Independent document and online form assistance in Kateya, Gopalganj.' : 'कटेया, गोपालगंज में दस्तावेज़ और ऑनलाइन फ़ॉर्म के लिए स्वतंत्र सहायता केंद्र।'}</p></div>
        <nav aria-label={en ? 'Customer links' : 'ग्राहक लिंक'}><h2>{en ? 'Customer desk' : 'ग्राहक सहायता'}</h2>
          <button onClick={() => navigate('services')}>{en ? 'Browse services' : 'सेवाएँ देखें'}</button>
          <button onClick={() => navigate('track-order')}>{en ? 'Track order' : 'ऑर्डर ट्रैक करें'}</button>
          <button onClick={() => navigate('dashboard')}>{en ? 'Customer portal' : 'ग्राहक पोर्टल'}</button>
        </nav>
        <nav aria-label={en ? 'Contact links' : 'संपर्क लिंक'}><h2>{en ? 'Contact' : 'संपर्क'}</h2>
          <a href={BUSINESS_INFO.whatsappUrl}>WhatsApp · {BUSINESS_INFO.whatsappDisplay}</a>
          <a href={BUSINESS_INFO.mailtoUrl}>{BUSINESS_INFO.email}</a>
          <button onClick={() => navigate('contact')}>{en ? 'Contact the centre' : 'केंद्र से संपर्क करें'}</button>
          <div className="paper-social">{getActiveSocialLinks().map(s => <a key={s.key} href={s.url} target="_blank" rel="noreferrer">{en ? s.labelEn : s.labelHi}</a>)}</div>
        </nav>
      </div>
      <div className="paper-legal"><span>© {new Date().getFullYear()} Aditya Online Centre</span><button onClick={() => navigate('privacy')}>{en ? 'Privacy' : 'गोपनीयता'}</button><button onClick={() => navigate('terms')}>{en ? 'Terms' : 'शर्तें'}</button><a href="/sitemap.html" data-testid="footer-sitemap-link">{en ? 'Sitemap' : 'साइटमैप'}</a><button onClick={onStaff} data-testid="footer-staff-login-btn">{admin ? (en ? 'Admin panel' : 'एडमिन पैनल') : (en ? 'Staff login' : 'स्टाफ लॉगिन')}</button></div>
    </div>
  </footer>;
}
