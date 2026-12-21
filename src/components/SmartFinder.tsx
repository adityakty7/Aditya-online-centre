import { label as totalLabel, rates } from '../../api/_pricing.js';
import React from 'react';
import { withBiharServices } from '../data/biharServices';
import {
  ArrowRight,
  ArrowLeft,
  Compass,
  Search,
  X,
  FileCheck2,
  ChevronRight,
  Clock3,
  GraduationCap,
  Fingerprint,
  Image as Photo,
  CreditCard,
  Files,
  Vote,
  FileUser,
  MonitorSmartphone,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { DigitalService, DocumentLibraryItem, Language } from '../types';
import { findServices, privateQuery, taskFor, type Match } from '../utils/serviceFinder';
import { choices, filesFor } from '../utils/orderOptions';
import { cleanDocumentLabel, getServiceDocumentRequirements, buildServiceWhatsAppUrl } from '../utils/rules';
import { routeUrl } from '../utils/routes';
import { catalogIcon } from './CatalogIcon';
import { artworkForService } from '../utils/catalogArtwork';
import { startingFee } from '../data/studioServices';

const ideas = [
  ['Aadhaar', 'आधार', 'aadhaar', Fingerprint],
  ['PAN card', 'पैन कार्ड', 'pan', CreditCard],
  ['Scholarship', 'छात्रवृत्ति', 'scholarship', GraduationCap],
  ['Certificates', 'प्रमाणपत्र', 'certificate', Files],
  ['Voter ID', 'वोटर आईडी', 'voter', Vote],
  ['Job résumé', 'नौकरी का रिज़्यूमे', 'resume', FileUser],
  ['PDF / Photo', 'PDF / फ़ोटो', 'pdf', Photo],
  ['Website', 'वेबसाइट', 'website', MonitorSmartphone],
] as const;

export function FinderButton({ en, open }: { en: boolean; open: () => void }) {
  return (
    <button type="button" className="sf-launch" aria-haspopup="dialog" onClick={open}>
      <Compass size={18} />
      {en ? 'Smart Service Finder' : 'स्मार्ट सेवा खोजें'}
      <ArrowRight size={16} />
    </button>
  );
}

interface Props {
  lang: Language;
  initial: string;
  services: DigitalService[];
  catalogReady: boolean;
  checkoutReady: boolean;
  quickOrders: ReadonlySet<string>;
  library: DocumentLibraryItem[];
  close: () => void;
  browse: () => void;
  contact: () => void;
  inspect: (s: DigitalService) => void;
  start: (s: DigitalService, task?: string) => void;
}
function key(m: Match) {
  return 'service' in m ? m.service.id + ':' + (m.task || '') : m.enquiry.id;
}

export function SmartFinder({
  lang,
  initial,
  services,
  catalogReady,
  checkoutReady,
  quickOrders,
  library,
  close,
  browse,
  contact,
  inspect,
  start,
}: Props) {
  const en = lang === 'en',
    i = en ? 0 : 1;
  const dialog = React.useRef<HTMLDialogElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const [draft, setDraft] = React.useState(privateQuery(initial) ? '' : initial);
  const [query, setQuery] = React.useState(privateQuery(initial) ? '' : initial.trim());
  const [warning, setWarning] = React.useState(privateQuery(initial));
  const [selected, setSelected] = React.useState('');
  const [task, setTask] = React.useState('');
  const [snapshot, setSnapshot] = React.useState<DigitalService[]>();
  React.useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  // Only load the public build snapshot if the catalogue is still connecting.
  React.useEffect(() => {
    if (catalogReady) return;
    let ignore = false;
    import('../../scripts/public-catalogue.json')
      .then(({ default: data }) => {
        if (!ignore) setSnapshot(withBiharServices(data as unknown as DigitalService[]));
      })
      .catch(() => {
        if (!ignore) setSnapshot([]);
      });
    return () => {
      ignore = true;
    };
  }, [catalogReady]);
  const list = catalogReady ? services : snapshot || [];
  const matches = React.useMemo(() => findServices(query, list), [query, list]);
  const pick = selected
    ? matches.find((m) => key(m) === selected)
    : matches.length === 1
      ? matches[0]
      : undefined;
  const service = pick && 'service' in pick ? pick.service : null;
  const enquiry = pick && 'enquiry' in pick ? pick.enquiry : null;
  const currentTask = service
    ? taskFor(service, task || (pick && 'service' in pick ? pick.task : undefined))
    : '';
  const docs = service ? filesFor(currentTask, getServiceDocumentRequirements(service, library)) : [];
  const options = service ? choices[service.id] || [] : [];
  function search(value: string) {
    const sensitive = privateQuery(value);
    setWarning(sensitive);
    setSelected('');
    setTask('');
    setQuery(sensitive ? '' : value.trim());
    setDraft(sensitive ? '' : value);
    if (sensitive || !value.trim()) input.current?.focus();
    else panel.current?.focus({ preventScroll: true });
  }
  React.useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [selected, query]);
  const title = service ? (en ? service.titleEn : service.titleHi) : enquiry?.title[i];
  function leave(next: () => void) {
    close();
    next();
  }
  return (
    <dialog
      ref={dialog}
      className="sf-dialog"
      aria-labelledby="sf-heading"
      lang={lang}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sf-body" data-result={!!pick}>
        <header>
          <span>
            <Compass size={21} />
            {en ? 'Smart Service Finder' : 'स्मार्ट सेवा खोजें'}
          </span>
          <button autoFocus aria-label={en ? 'Close finder' : 'बंद करें'} onClick={close}>
            <X size={20} />
          </button>
        </header>
        <div
          className="sf-scroll"
          ref={panel}
          tabIndex={-1}
          role="region"
          aria-label={en ? 'Service finder results' : 'सेवा खोज परिणाम'}
        >
          <h2 id="sf-heading">{en ? 'What do you need help with?' : 'आपको क्या काम करवाना है?'}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(draft);
            }}
          >
            <input
              ref={input}
              type="search"
              maxLength={120}
              autoComplete="off"
              aria-labelledby="sf-heading"
              aria-describedby="sf-hint"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setWarning(false);
                setQuery('');
                setSelected('');
                setTask('');
              }}
              placeholder={en ? 'Mujhe scholarship bharna hai…' : 'मुझे आय प्रमाणपत्र चाहिए…'}
            />
            <button aria-label={en ? 'Find service' : 'सेवा खोजें'}>
              <Search size={20} />
            </button>
          </form>
          <p id="sf-hint">
            <ShieldCheck size={15} />
            {en
              ? 'Try Hindi, English or Hinglish. Leave out personal details.'
              : 'हिंदी, अंग्रेज़ी या हिंग्लिश में लिखें। निजी जानकारी न दें।'}
          </p>
          {warning && (
            <p role="alert">
              {en
                ? 'Please enter only the service you need. Leave out numbers, email and OTPs.'
                : 'सिर्फ़ काम का नाम लिखें। नंबर, ईमेल या OTP न दें।'}
            </p>
          )}
          {query && (
            <button
              className="sf-back"
              onClick={() => {
                if (selected) {
                  setSelected('');
                  setTask('');
                } else search('');
              }}
            >
              <ArrowLeft size={15} />
              {selected ? (en ? 'All matches' : 'सभी विकल्प') : en ? 'Start again' : 'फिर से खोजें'}
            </button>
          )}
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {title || (query ? matches.length + (en ? ' matches' : ' विकल्प') : '')}
          </div>
          {!query ? (
            <>
              <h3>{en ? 'Or pick a topic' : 'या कोई विषय चुनें'}</h3>
              <div className="sf-topics">
                {ideas.map(([a, b, q, Icon]) => (
                  <button
                    key={q}
                    onClick={() => {
                      search(q);
                      setDraft(en ? a : b);
                    }}
                  >
                    <Icon size={20} />
                    {en ? a : b}
                  </button>
                ))}
              </div>
            </>
          ) : !catalogReady && !snapshot ? (
            <p role="status">{en ? 'Checking services…' : 'सेवाएँ देख रहे हैं…'}</p>
          ) : selected && !pick ? (
            <p>
              {en
                ? 'This option has changed. Check the matches again.'
                : 'यह विकल्प बदल गया है। विकल्प फिर देखें।'}
            </p>
          ) : !catalogReady && snapshot?.length === 0 ? (
            <p role="status">
              {en
                ? 'Could not load the catalogue. Check your connection and try again.'
                : 'सेवा सूची नहीं खुली। कनेक्शन जाँचें और फिर कोशिश करें।'}
            </p>
          ) : !matches.length ? (
            <div className="sf-empty">
              <h3>{en ? 'No clear match' : 'सही सेवा नहीं मिली'}</h3>
              <p>
                {en
                  ? 'Try a service name such as “income certificate”, or ask the centre before paying.'
                  : '“आय प्रमाणपत्र” जैसा नाम लिखें या भुगतान से पहले केंद्र से पूछें।'}
              </p>
              <button onClick={() => leave(contact)}>
                {en ? 'Contact the centre' : 'केंद्र से संपर्क करें'}
                <MessageCircle size={17} />
              </button>
            </div>
          ) : !pick ? (
            <>
              <h3>{en ? 'Which option fits?' : 'कौन सा काम है?'}</h3>
              <div className="sf-options">
                {matches.map((m) => {
                  const s = 'service' in m ? m.service : null;
                  const label =
                    'service' in m
                      ? choices[m.service.id]?.find((t) => t[0] === m.task)?.[en ? 1 : 2] ||
                        (en ? m.service.titleEn : m.service.titleHi)
                      : m.enquiry.title[i];
                  return (
                    <button
                      key={key(m)}
                      onClick={() => {
                        setSelected(key(m));
                        panel.current?.focus();
                      }}
                    >
                      {s && (catalogIcon(s.id, 36) ?? <img alt="" src={artworkForService(s).icon} width="36" height="36" />)}
                      <span>
                        {label}
                        {s && 'service' in m && m.task && <small>{en ? s.titleEn : s.titleHi}</small>}
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
          {service && (
            <article className="sf-match">
              <div className="sf-title">
                {catalogIcon(service.id, 52) ?? <img alt="" width="52" height="52" src={artworkForService(service).icon} />}
                <h3>{title}</h3>
              </div>
              {options.length > 0 && (
                <label>
                  {en ? 'Request type' : 'काम का प्रकार'}
                  <select value={currentTask} onChange={(e) => setTask(e.target.value)}>
                    {options.map((o) => (
                      <option key={o[0]} value={o[0]}>
                        {o[en ? 1 : 2]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="sf-terms">
                <strong>{totalLabel(service,en)}</strong>
                <span>
                  <Clock3 size={16} />
                  {en ? service.estimatedTimeEn : service.estimatedTimeHi}
                </span>
              </div>
              <p>
                {en
                  ? 'Confirm the total for your application before paying.'
                  : 'भुगतान से पहले अपने आवेदन का कुल शुल्क तय करें।'}
              </p>
              <h4>{en ? 'Who this is for' : 'किसके लिए है'}</h4>
              <p>{en ? service.descEn : service.descHi}</p>
              {service.category === 'scholarship_admission' &&
                !/eligibility|पात्रता/i.test(en ? service.descEn : service.descHi) && (
                  <p>
                    {en
                      ? 'Confirm eligibility and the deadline for your scheme before applying.'
                      : 'आवेदन से पहले अपनी योजना की पात्रता और अंतिम तिथि जाँचें।'}
                  </p>
                )}
              <h4>
                <FileCheck2 size={17} />
                {en ? 'Documents' : 'दस्तावेज़'}
              </h4>
              {docs.length ? (
                <ul>
                  {docs.map((d) => (
                    <li key={d.docId}>
                      {cleanDocumentLabel(en ? d.labelEn : d.labelHi || d.labelEn)}{' '}
                      <b>{d.required ? (en ? 'Required' : 'ज़रूरी') : en ? 'Optional' : 'वैकल्पिक'}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  {en ? 'No uploads listed for this request.' : 'इस काम के लिए कोई अपलोड सूचीबद्ध नहीं है।'}
                </p>
              )}
              {!catalogReady && (
                <p role="status">
                  {en
                    ? 'Saved catalogue. Confirm current fees and availability on the service page.'
                    : 'सहेजी गई सूची। सेवा के पेज पर मौजूदा शुल्क और उपलब्धता जाँचें।'}
                </p>
              )}
            </article>
          )}
          {enquiry && (
            <article className="sf-match">
              <h3>{title}</h3>
              <strong>
                {enquiry.startingPrice
                  ? startingFee(enquiry.startingPrice, en)
                  : en
                    ? 'Enquiry only'
                    : 'केवल पूछताछ'}
              </strong>
              <p>{enquiry.description[i]}</p>
              <a className="sf-cta" href={buildServiceWhatsAppUrl(enquiry.title[i])}>
                {en ? 'Enquire on WhatsApp' : 'WhatsApp पर पूछें'}
                <MessageCircle size={17} />
              </a>
            </article>
          )}
          {!pick && (
            <button className="sf-all" onClick={() => leave(browse)}>
              {en ? 'Browse all services' : 'सभी सेवाएँ देखें'}
              <ArrowRight size={16} />
            </button>
          )}
        </div>
        {service && (
          <footer>
            <a
              href={routeUrl('service-detail', service.id, 'all', lang)}
              onClick={(e) => {
                if (catalogReady && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  leave(() => inspect(service));
                }
              }}
            >
              {en ? 'Full details' : 'पूरा विवरण'}
            </a>
            {catalogReady && (
              <button className="sf-cta" onClick={() => leave(() => start(service, currentTask))}>
                {rates[service.id]?.portal ? (en?'Official portal':'आधिकारिक पोर्टल') : quickOrders.has(service.id) ? 'WhatsApp' : checkoutReady ? (en ? 'Apply now' : 'आवेदन करें') : en ? 'Request service' : 'संपर्क करें'}
                <ArrowRight size={17} />
              </button>
            )}
          </footer>
        )}
      </div>
    </dialog>
  );
}
