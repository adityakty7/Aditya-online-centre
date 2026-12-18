import { routeUrl } from '../utils/routes';
import React from 'react';
import { ArrowUp, Pause, Play, Send, Sparkle } from 'lucide-react';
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
  const [paused, setPaused] = React.useState(false);
  const name = en ? 'ADITYA ONLINE CENTRE' : 'आदित्य ऑनलाइन सेंटर';
  return (
    <footer className="paper-footer">
      <div className="paper-wrap">
        <div className="footer-identity">
          <div className="name-window" aria-hidden="true">
            <div className="name-track" data-paused={paused}>
              {[0, 1, 2].map((i) => (
                <span key={i}>
                  {name}
                  <Sparkle fill="currentColor" />
                </span>
              ))}
            </div>
          </div>
          <div className="footer-tools">
            <a href={BUSINESS_INFO.whatsappUrl}>
              <Send size={18} />
              {en ? 'Chat on WhatsApp' : 'WhatsApp पर पूछें'}
            </a>
            <button
              className="pause-name"
              onClick={() => setPaused(!paused)}
              aria-label={
                en
                  ? paused
                    ? 'Play scrolling text'
                    : 'Pause scrolling text'
                  : paused
                    ? 'चलाएँ'
                    : 'स्क्रॉल रोकें'
              }
            >
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button
              className="footer-top"
              aria-label={en ? 'Back to top' : 'ऊपर जाएँ'}
              onClick={() => {
                document.querySelector<HTMLButtonElement>('.paper-wordmark')?.focus({ preventScroll: true });
                window.scrollTo({ top: 0 });
              }}
            >
              <ArrowUp />
            </button>
          </div>
        </div>
        <div className="paper-footer-grid">
          <div>
            <a
              className="paper-footer-brand"
              href={routeUrl('home', '', 'all', lang)}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigate('home');
                }
              }}
            >
              {en ? 'Aditya Online Centre' : 'आदित्य ऑनलाइन सेंटर'}
            </a>
            <p>
              {en
                ? 'Independent document and online form assistance in Kateya, Gopalganj.'
                : 'कटेया, गोपालगंज में दस्तावेज़ और ऑनलाइन फ़ॉर्म के लिए स्वतंत्र सहायता केंद्र।'}
            </p>
          </div>
          <nav aria-label={en ? 'Customer links' : 'ग्राहक लिंक'}>
            <h2>{en ? 'Customer desk' : 'ग्राहक सहायता'}</h2>
            <a
              href={routeUrl('services', '', 'all', lang)}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigate('services');
                }
              }}
            >
              {en ? 'Browse services' : 'सेवाएँ देखें'}
            </a>
            <button onClick={() => navigate('track-order')}>{en ? 'Track order' : 'ऑर्डर ट्रैक करें'}</button>
            <button onClick={() => navigate('dashboard')}>{en ? 'Customer portal' : 'ग्राहक पोर्टल'}</button>
          </nav>
          <nav aria-label={en ? 'Contact links' : 'संपर्क लिंक'}>
            <h2>{en ? 'Contact' : 'संपर्क'}</h2>
            <a href={BUSINESS_INFO.whatsappUrl}>WhatsApp · {BUSINESS_INFO.whatsappDisplay}</a>
            <a href={BUSINESS_INFO.mailtoUrl}>{BUSINESS_INFO.email}</a>
            <a
              href={routeUrl('contact', '', 'all', lang)}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigate('contact');
                }
              }}
            >
              {en ? 'Contact the centre' : 'केंद्र से संपर्क करें'}
            </a>
            <div className="paper-social">
              {getActiveSocialLinks().map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noreferrer">
                  {en ? s.labelEn : s.labelHi}
                </a>
              ))}
            </div>
          </nav>
        </div>
        <div className="paper-legal">
          <span>© {new Date().getFullYear()} Aditya Online Centre</span>
          <a
            href={routeUrl('privacy', '', 'all', lang)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigate('privacy');
              }
            }}
          >
            {en ? 'Privacy' : 'गोपनीयता'}
          </a>
          <a
            href={routeUrl('terms', '', 'all', lang)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigate('terms');
              }
            }}
          >
            {en ? 'Terms' : 'शर्तें'}
          </a>
          <a href="/sitemap" data-testid="footer-sitemap-link">
            {en ? 'Sitemap' : 'साइटमैप'}
          </a>
          <button onClick={onStaff} data-testid="footer-staff-login-btn">
            {admin ? (en ? 'Admin panel' : 'एडमिन पैनल') : en ? 'Staff login' : 'स्टाफ लॉगिन'}
          </button>
        </div>
      </div>
    </footer>
  );
}
