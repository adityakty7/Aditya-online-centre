import { routeUrl } from '../utils/routes';
import { type LightingSetting, LightPicker } from './StudioLooks';
import type { MotionSetting } from './Motion';
import React from 'react';
import { AppView, Language, VisualTheme } from '../types';
import { BRAND_IDENTITY } from '../config/businessInfo';
import { Menu, X, UserRound, Type } from 'lucide-react';

interface NavbarProps {
  motion: MotionSetting;
  light: LightingSetting;
  currentView: AppView;
  onNavigate: (view: AppView, options?: { scrollToTop: boolean }) => void;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  theme?: VisualTheme;
  onToggleTheme?: () => void;
  userEmail: string | null;
  userName: string | null;
  isLiveAdmin: boolean;
  sandboxRole: 'none' | 'customer' | 'admin';
  onSetSandboxRole: (role: 'none' | 'customer' | 'admin') => void;
  onOpenAuthModal: () => void;
  onOpenBackupModal?: () => void;
}

function focusHomeSection(id: string) {
  const section = document.getElementById(id);
  section?.focus({ preventScroll: true });
  section?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

export function Navbar({
  light, motion, currentView, onNavigate, lang, onToggleLang, userEmail, userName,
  isLiveAdmin, sandboxRole, onOpenAuthModal,
}: NavbarProps) {
  const [open, setOpen] = React.useState(false);
  const [large, setLarge] = React.useState(() => {
    try { return localStorage.getItem('aoc_a11y_large_text') === '1'; }
    catch { return false; }
  });
  const homeAnchor = React.useRef('');
  const dialog = React.useRef<HTMLDialogElement>(null);
  const en = lang === 'en';
  React.useEffect(() => {
    document.documentElement.classList.toggle('a11y-large-text', large);
    try { localStorage.setItem('aoc_a11y_large_text', large ? '1' : '0'); } catch { /* Storage is optional. */ }
  }, [large]);
  React.useLayoutEffect(() => {
    setOpen(false);
    if (currentView !== 'home' || !homeAnchor.current) return;
    // Let the new view mount and the mobile dialog restore focus first.
    const frame = requestAnimationFrame(() => {
      focusHomeSection(homeAnchor.current);
      homeAnchor.current = '';
    });
    return () => cancelAnimationFrame(frame);
  }, [currentView]);
  React.useLayoutEffect(() => {
    const el=dialog.current;
    if (open) el?.showModal();
    else el?.close();
  },[open]);

  React.useEffect(() => {
    if (currentView !== 'home' && currentView !== 'services') return;
    function shortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return;
      const search = document.querySelector<HTMLInputElement>('main input[type="search"]');
      if (!search) return;
      event.preventDefault();
      setOpen(false);
      search.scrollIntoView({ block: 'center' });
      search.focus({ preventScroll: true });
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [currentView]);

  const items: [AppView | 'samples' | 'tools', string][] = [
    ['home', en ? 'Home' : 'होम'], ['services', en ? 'Services' : 'सेवाएँ'],
    ['samples', en ? 'Work samples' : 'काम के नमूने'], ['track-order', en ? 'Track order' : 'ऑर्डर ट्रैक करें'],
    ['tools', en ? 'Free tools' : 'मुफ़्त टूल'],
    ['contact', en ? 'Contact' : 'संपर्क'],
  ];
  function go(view: AppView | 'samples' | 'tools') {
    dialog.current?.close();
    setOpen(false);
    if (view === 'samples' || view === 'tools') {
      const id = view === 'samples' ? 'work-samples' : 'free-tools';
      if (currentView === 'home') focusHomeSection(id);
      else { homeAnchor.current = id; onNavigate('home', { scrollToTop: false }); }
    } else onNavigate(view);
  }
  const navigation = items.map(([view, label]) => (
    view === 'home' || view === 'services' || view === 'contact'
      ? <a key={view} href={routeUrl(view,'','all',lang)}
          onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go(view)}}}
          aria-current={view===currentView || (view==='services'&&currentView==='service-detail')?'page':undefined}>{label}</a>
      : <button key={view} onClick={() => go(view)} aria-current={view === currentView ? 'page' : undefined}>{label}</button>
  ));
  return (
    <header className="paper-header">
      <div className="paper-wrap paper-header-row">
        <button className="paper-wordmark" data-testid="navbar-brand-home-btn" onClick={() => go('home')}>
          {currentView==='home' ? (
            <svg className="aoc-emblem" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
              <path fill="currentColor" fillRule="evenodd" d="M6 35 16.5 7H25.5L36 35H28.4L26.4 29H15.6L13.6 35Z M17.5 23H24.5L21 12.5Z"/>
            </svg>
          ) : <img src={BRAND_IDENTITY.logoUrl} width="42" height="42" alt="" />}
          <span>{en ? 'Aditya Online Centre' : BRAND_IDENTITY.displayNameHi}</span>
        </button>
        <nav className="paper-primary" aria-label={en ? 'Main navigation' : 'मुख्य मेन्यू'}>{navigation}</nav>
        <div className="paper-header-actions">
          <button className="paper-language" onClick={() => onToggleLang(en ? 'hi' : 'en')} aria-label={en ? 'हिन्दी में देखें' : 'View in English'}>{en ? 'हिन्दी' : 'English'}</button>
          <button className="paper-account" onClick={onOpenAuthModal} aria-label={en ? 'Account' : 'खाता'}><UserRound size={18}/><span>{userName || (userEmail ? (en ? 'Account' : 'खाता') : (en ? 'Sign in' : 'लॉगिन'))}</span></button>
          <button className="paper-menu-trigger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="paper-menu" aria-label={en ? 'Navigation and settings' : 'मेन्यू और सेटिंग्स'}>{open ? <X size={20}/> : <Menu size={20}/>}</button>
        </div>
      </div>
      <dialog ref={dialog} id="paper-menu" className="studio-menu" onClose={() => setOpen(false)}
        aria-label={en ? 'Menu' : 'मेन्यू'}>
      {open && <div className="paper-wrap">
        <div className="menu-title"><span>Aditya Online Centre</span>
          <button autoFocus onClick={() => setOpen(false)} aria-label={en ? 'Close menu' : 'मेन्यू बंद करें'}><X/></button>
        </div>
        <nav aria-label={en ? 'More navigation' : 'अन्य विकल्प'} className="paper-menu">
        <div className="paper-menu-main">{navigation}</div>
        <div className="menu-secondary">
        <LightPicker en={en} light={light}/>
        <button onClick={() => { setOpen(false); onOpenAuthModal(); }}>{en ? 'My account' : 'मेरा खाता'}</button>
        <button onClick={() => go('dashboard')}>{en ? 'Customer portal' : 'ग्राहक पोर्टल'}</button>
        {(isLiveAdmin || sandboxRole === 'admin') && <button onClick={() => go('admin')}>{en ? 'Admin panel' : 'एडमिन पैनल'}</button>}
        <button onClick={() => setLarge(!large)} aria-pressed={large} data-testid="accessibility-font-toggle"><Type size={17}/>{en ? 'Large text' : 'बड़े अक्षर'}</button>
        <button aria-pressed={!motion.off} disabled={motion.reduce} onClick={motion.toggle}>
          {en ? 'Motion' : 'एनीमेशन'} · {motion.off ? (en ? 'Off' : 'बंद') : (en ? 'On' : 'चालू')}
          {motion.reduce && (en ? ' (device setting)' : ' (फ़ोन सेटिंग)')}
        </button>
        <button onClick={() => onToggleLang(en ? 'hi' : 'en')}>{en ? 'हिन्दी' : 'English'}</button>
        </div>
        </nav>
      </div>}
      </dialog>
    </header>
  );
}
