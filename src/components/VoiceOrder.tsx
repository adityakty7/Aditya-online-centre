import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, LockKeyhole, MessageCircle, Mic, Pencil, RotateCcw, Square, X } from 'lucide-react';
import type { DigitalService, DocumentLibraryItem, Language } from '../types';
import { withBiharServices } from '../data/biharServices';
import { enquiries, startingFee } from '../data/studioServices';
import { fieldKeys, orderDraft, voiceCopy } from '../data/voiceOrderCopy';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import type { Match } from '../utils/serviceFinder';
import { getServiceDocumentRequirements } from '../utils/rules';
import { mobileNumber, parseVoiceOrder, serviceId, type OrderFields } from '../utils/voiceOrderParser';

type Props = {
  services: DigitalService[];
  library: DocumentLibraryItem[];
  catalogReady: boolean;
  lang: Language;
  motionOff: boolean;
  close: () => void;
};
function titles(match: Match): [string, string] {
  return 'service' in match ? [match.service.titleEn, match.service.titleHi] : match.enquiry.title;
}

function highlighted(text: string, spans: { start: number; end: number }[]) {
  let pos = 0;
  const parts = spans.map(({ start, end }) => {
    if (start < pos) return null;
    const prefix = text.slice(pos, start);
    pos = end;
    return (
      <React.Fragment key={start}>
        {prefix}
        <mark>{text.slice(start, end)}</mark>
      </React.Fragment>
    );
  });
  return (
    <>
      {parts}
      {text.slice(pos)}
    </>
  );
}

export default function VoiceOrder({ services, library, catalogReady, lang, motionOff, close }: Props) {
  const t = voiceCopy[lang],
    en = lang === 'en';
  const dialog = useRef<HTMLDialogElement>(null);
  const slip = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [speech, setSpeech] = useState<'hi-IN' | 'en-IN'>('hi-IN');
  const [text, setText] = useState('');
  const [fields, setFields] = useState<OrderFields | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<DigitalService[]>([]);
  useEffect(() => {
    const modal = dialog.current!;
    const opener = document.activeElement as HTMLElement;
    modal.showModal();
    return () => {
      modal.close();
      opener?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (catalogReady) return;
    let ignore = false;
    import('../../scripts/public-catalogue.json')
      .then(({ default: rows }) => {
        if (!ignore)
          setSnapshot(withBiharServices(rows as unknown as DigitalService[]).filter((s) => s.isActive));
      })
      .catch(() => {
        /* The live catalogue can still arrive. */
      });
    return () => {
      ignore = true;
    };
  }, [catalogReady]);
  const rows = catalogReady ? services : snapshot;
  const parsed = useMemo(() => parseVoiceOrder(text, rows), [text, rows]);
  const all = useMemo<Match[]>(
    () => [...rows.map((service) => ({ service })), ...enquiries.map((enquiry) => ({ enquiry }))],
    [rows],
  );
  const selected = choice === null ? parsed.matchedService : all.find((m) => serviceId(m) === choice);
  const docs =
    selected && 'service' in selected ? getServiceDocumentRequirements(selected.service, library) : null;
  const requiredCount = docs?.filter((d) => d.required).length ?? null;
  const price = selected && 'service' in selected ? selected.service.priceInr : undefined;
  const from = selected && 'enquiry' in selected ? selected.enquiry.startingPrice : undefined;
  const fee = price != null ? '₹' + price.toLocaleString('en-IN') : from ? startingFee(from, en) : t.quote;
  const phone = mobileNumber(fields?.phone || '');
  const invalid = !!phone && !/^[6-9]\d{9}$/.test(phone);
  const draft =
    selected && fields && !invalid
      ? orderDraft(
          lang,
          { ...fields, phone },
          titles(selected),
          price != null
            ? fee
            : from
              ? startingFee(from, true) + ' / ' + startingFee(from, false)
              : 'Ask for a quote / शुल्क पूछें',
          requiredCount,
          text,
        )
      : null;

  function receive(value: string, final: boolean) {
    setText(value);
    setChoice(null);
    setFields(final ? parseVoiceOrder(value, rows).fields : null);
  }
  const mic = useVoiceRecognition(speech, receive);
  const listening = mic.state === 'listening' || mic.state === 'finishing';
  const unsupported = mic.state === 'unsupported';
  const ready = !!fields;
  useEffect(() => {
    if (ready) {
      slip.current?.focus({ preventScroll: true });
      if (window.matchMedia('(min-width:721px)').matches) {
        dialog.current?.querySelector('.vo-scroll')?.scrollTo(0, 0);
        return;
      }
      slip.current?.scrollIntoView({ block: 'nearest', behavior: motionOff ? 'instant' : 'smooth' });
    }
  }, [ready, motionOff]);
  function retry() {
    mic.cancel();
    receive('', false);
    dialog.current?.querySelector<HTMLDivElement>('.vo-scroll')?.scrollTo(0, 0);
    dialog.current?.querySelector<HTMLButtonElement>('.vo-mic')?.focus();
  }
  function edit() {
    setFields(null);
    requestAnimationFrame(() => input.current?.focus());
  }
  const suggested = new Set(parsed.matches.map(serviceId));
  const option = (m: Match) => (
    <option key={serviceId(m)} value={serviceId(m)}>
      {titles(m)[en ? 0 : 1]}
    </option>
  );
  const needsPack = ['download', 'pack', 'packFailed'].includes(mic.state);
  const loading = ['checking', 'installing', 'preparing', 'requesting', 'finishing'].includes(mic.state);
  const micLabel = listening ? t.stop : unsupported ? t.type : needsPack ? t.download : t.idle;
  const status =
    ready && !listening && ['idle', 'unsupported'].includes(mic.state)
      ? t.ready
      : t[mic.state].replace('{size}', speech === 'hi-IN' ? '47' : '40');

  return createPortal(
    <dialog
      ref={dialog}
      lang={lang}
      className="vo"
      aria-labelledby="vo-title"
      data-motion={motionOff ? 'off' : 'on'}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="vo-head">
        <h2 id="vo-title">{t.title}</h2>
        <div role="group" aria-label={t.language}>
          {(['hi-IN', 'en-IN'] as const).map((key) => (
            <button
              key={key}
              aria-pressed={speech === key}
              onClick={() => {
                if (speech !== key) {
                  mic.cancel();
                  setSpeech(key);
                }
              }}
            >
              {key === 'hi-IN' ? t.hindi : t.english}
            </button>
          ))}
        </div>
        <button className="vo-close" onClick={close} aria-label={t.close}>
          <X size={20} />
        </button>
      </div>
      <div className="vo-scroll">
        <div className="vo-layout" data-ready={ready && !listening}>
          <section className="vo-console" data-live={mic.state === 'listening'}>
            <div className="vo-orbit">
              <button
                className="vo-mic"
                aria-label={micLabel}
                title={micLabel}
                disabled={loading}
                aria-busy={loading}
                aria-describedby="vo-status"
                onClick={() => {
                  if (unsupported) return edit();
                  void mic.toggle();
                }}
              >
                {listening ? (
                  <Square fill="currentColor" />
                ) : mic.state === 'download' ? (
                  <Download size={32} />
                ) : (
                  <Mic size={39} strokeWidth={2.25} />
                )}
              </button>
            </div>
            <div className="vo-bars" ref={mic.bars} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <p className="vo-status" id="vo-status" role="status">
              {status}
            </p>
            <small>
              <LockKeyhole size={13} />
              {['listening', 'idle'].includes(mic.state) ? t.privacy : t.local}
            </small>
            {!ready && !listening && (
              <div className="vo-samples">
                <h3>{t.samples}</h3>
                {t.samplesText.map((example, i) => (
                  <button key={example} onClick={() => receive(example, true)}>
                    <b aria-hidden="true">0{i + 1}</b>
                    {example}
                  </button>
                ))}
              </div>
            )}
          </section>
          <div className="vo-work">
            <section className="vo-glass">
              <h3 id="vo-transcript">
                {t.transcript}
                {ready && !listening && (
                  <button onClick={edit} aria-label={t.edit}>
                    <Pencil size={16} />
                  </button>
                )}
              </h3>
              {listening || ready ? (
                <p className="vo-words">{highlighted(text, parsed.highlights)}</p>
              ) : (
                <textarea
                  ref={input}
                  aria-labelledby="vo-transcript"
                  rows={4}
                  maxLength={1000}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={t.placeholder}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              )}
              {!ready && !listening && (
                <>
                  <p>{t.warning}</p>
                  <button
                    className="vo-parse"
                    disabled={!text.trim()}
                    onClick={() => receive(text.trim(), true)}
                  >
                    {t.parse}
                    <Check size={18} />
                  </button>
                </>
              )}
            </section>
            {fields && !listening && (
              <section className="vo-slip" aria-label={t.slip} ref={slip} tabIndex={-1}>
                <div className="vo-stamp">ADITYA ONLINE CENTRE · KATEYA</div>
                <svg className="vo-clip" viewBox="0 0 36 73" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="vo-gold">
                      <stop stopColor="#865114" />
                      <stop offset=".35" stopColor="#ffedb0" />
                      <stop offset=".65" stopColor="#bf8125" />
                      <stop offset="1" stopColor="#704015" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M32 18V16a14 14 0 0 0-28 0v37a11 11 0 0 0 22 0V22a7 7 0 0 0-14 0v29"
                    stroke="url(#vo-gold)"
                    strokeLinecap="round"
                    strokeWidth="4"
                  />
                </svg>
                <h3>{t.slip}</h3>
                {selected && (
                  <div className="vo-badge">
                    <span>{titles(selected)[en ? 0 : 1]}</span>
                    <strong aria-label={t.fee + ' ' + fee}>{fee}</strong>
                  </div>
                )}
                <label className="vo-service">
                  {t.service}
                  <select
                    value={selected ? serviceId(selected) : ''}
                    onChange={(e) => setChoice(e.target.value)}
                  >
                    <option value="" disabled>
                      {t.choose}
                    </option>
                    {!!suggested.size && (
                      <optgroup label={t.suggested}>{parsed.matches.map(option)}</optgroup>
                    )}
                    <optgroup label={t.all}>
                      {all.filter((m) => !suggested.has(serviceId(m))).map(option)}
                    </optgroup>
                  </select>
                </label>
                {selected &&
                  (docs?.length ? (
                    <details>
                      <summary>
                        {t.docs} · {requiredCount}
                        {requiredCount !== docs.length &&
                          ` · ${t.optional} · ${docs.length - (requiredCount ?? 0)}`}
                      </summary>
                      <ul>
                        {docs.map((doc, i) => (
                          <li key={i}>
                            {en ? doc.labelEn : doc.labelHi}
                            {!doc.required && ` (${t.optional})`}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <p>
                      {t.docs} · {docs?.length ?? t.confirm}
                    </p>
                  ))}
                {fieldKeys.map((key) => (
                  <label className="vo-field" key={key}>
                    <span>{t[key]}</span>
                    <input
                      autoComplete="off"
                      spellCheck={false}
                      type={key === 'phone' ? 'tel' : 'text'}
                      value={fields[key]}
                      aria-invalid={key === 'phone' && invalid}
                      aria-describedby={key === 'phone' && invalid ? 'vo-invalid' : undefined}
                      placeholder={
                        key === 'villageAddress' ? t.addressHint : key === 'phone' ? t.phoneHint : t.optional
                      }
                      onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
                    />
                    <Pencil size={14} aria-hidden="true" />
                  </label>
                ))}
                {invalid && (
                  <p id="vo-invalid" role="alert">
                    {t.invalid}
                  </p>
                )}
                {draft && (
                  <details className="vo-preview">
                    <summary>{t.preview}</summary>
                    <p>{draft.text}</p>
                  </details>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
      {ready && !listening && (
        <div className="vo-foot">
          <p>{t.review}</p>
          <button onClick={retry}>
            <RotateCcw size={16} />
            {t.retry}
          </button>
          <button
            disabled={!draft}
            className="vo-send"
            onClick={() => {
              if (draft) window.open(draft.url, '_blank', 'noopener,noreferrer');
            }}
          >
            <MessageCircle size={19} />
            {t.send}
          </button>
        </div>
      )}
    </dialog>,
    document.body,
  );
}
