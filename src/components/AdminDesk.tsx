import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  Clock3,
  MessageSquare,
  Search,
  Wallet,
  Plus,
  ChevronRight,
  CreditCard,
  Send,
  RotateCw,
  CloudDownload,
} from 'lucide-react';
import { business, ist, money, type Bill, type Payment } from '../utils/business';
import type { AdminSection, ServiceOrder, OrderFile, ExamRadarItem, ContactMessage } from '../types';

type CaseInfo = {
  id: string;
  revision: number;
  priority?: string;
  note?: string;
  due?: string;
  documents?: Record<string, { result: string; reason: string }>;
  refund?: string;
  reference?: string;
  reason?: string;
};
type Event = { id: string; at: number; action: string; uid: string };
type Operations = { cases: CaseInfo[]; recent: Event[] };
type Totals = {
  bills: Bill[];
  ledger?: (Payment & { id: string })[];
  expenses: { amount: number; at: number; voided?: boolean }[];
};
export const closed = (o: ServiceOrder) => ['Cancelled', 'Delivered'].includes(o.status);
export const reviewable = (o: ServiceOrder) =>
  !closed(o) &&
  o.status !== 'Completed' &&
  o.paymentStatus === 'Pending Verification' &&
  !!o.paymentUtr &&
  o.priceInr > 0;
export const pending = (o: ServiceOrder) =>
  !closed(o) &&
  o.status !== 'Completed' &&
  o.priceInr > 0 &&
  ['Unpaid', 'Rejected'].includes(o.paymentStatus);
export function useOperations(owner: boolean, section: AdminSection) {
  const [version, reload] = useState(0);
  const [ops, set] = useState<Operations>();
  const [cash, save] = useState<Totals>();
  const [problem, error] = useState('');
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const today = ist(now);
  useEffect(() => {
    let alive = true;
    if (!owner) {
      set(undefined);
      save(undefined);
      return;
    }
    error('');
    const ms = Date.parse(today + 'T00:00:00+05:30');
    const month = today.slice(0, 7),
      prev = ist(ms - 6 * 86400000).slice(0, 7);
    const get = (month: string) => business<Totals>('desk', { month });
    business<Operations>('operations')
      .then((v) => {
        if (alive) set(v);
      })
      .catch((e) => {
        if (alive) {
          set(undefined);
          error(e.message);
        }
      });
    Promise.all([get(month), ...(month === prev ? [] : [get(prev)])])
      .then(([a, b]) => {
        if (!alive) return;
        const bills = Array.from(
          new Map([...(b?.bills || []), ...a.bills].map((x) => [x.id, x])).values(),
        );
        save({
          bills,
          ledger: [...(a.ledger || []), ...(b?.ledger || [])],
          expenses: [...a.expenses, ...(b?.expenses || [])],
        });
      })
      .catch((e) => {
        if (alive) {
          save(undefined);
          error(e.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [version, owner, today, section === 'dashboard']);
  const cases = new Map((ops?.cases || []).map((x) => [x.id, x]));
  return {
    cases,
    ready: !!ops,
    cash,
    recent: ops?.recent || [],
    problem,
    refresh: () => {
      tick(Date.now());
      reload((x) => x + 1);
    },
    today,
  };
}
type Desk = ReturnType<typeof useOperations>;
export type Queue = 'urgent' | 'due' | 'late' | 'reply' | 'open' | '';
export function matchesQueue(queue: Queue, o: ServiceOrder, desk: Desk) {
  const c = desk.cases.get(o.id);
  if (!queue) return true;
  if (closed(o)) return false;
  if (queue === 'urgent') return !!c?.priority && c.priority !== 'Normal';
  if (queue === 'reply') return !!o.customerInfoReply;
  if (queue === 'due') return c?.due === desk.today;
  if (queue === 'late') return !!c?.due && c.due < desk.today;
  return true;
}
export function Overview({
  en,
  owner,
  orders,
  messages,
  desk,
  go,
  search,
  notices,
  backup,
}: {
  en: boolean;
  owner: boolean;
  orders: ServiceOrder[];
  messages: ContactMessage[];
  desk: Desk;
  go: (s: AdminSection, tab?: number) => void;
  search: (q: string, queue?: Queue, id?: string) => void;
  notices: ExamRadarItem[];
  backup?: () => void;
}) {
  const { cash, today, cases } = desk;
  const [term, change] = useState('');
  const receipts = [
    ...(cash?.ledger || []),
    ...(cash?.bills || []).flatMap((b) => [
      ...b.payments,
      ...(b.voidedAt ? [{ amount: -b.paid, at: b.voidedAt, method: 'Refund' }] : []),
    ]),
  ];
  const sum = (a: { amount: number }[]) => a.reduce((s, x) => s + x.amount, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.parse(today) + (i - 6) * 86400000);
    const day = ist(+date);
    return {
      day,
      label: date.toLocaleDateString(en ? 'en-GB' : 'hi-IN', {
        weekday: 'short',
        timeZone: 'Asia/Kolkata',
      }),
      value: sum(receipts.filter((p) => ist(p.at) === day)),
    };
  });
  const largest = Math.max(1, ...days.map((d) => Math.abs(d.value)));
  const active = orders.filter((o) => !closed(o));
  const openDue =
    active.filter((o) => o.paymentStatus !== 'Verified').reduce((s, o) => s + o.priceInr, 0) +
    (cash?.bills || []).reduce((s, b) => s + (b.voided ? 0 : b.total - b.paid), 0);
  const demand = new Map<string, number>();
  orders
    .filter(
      (o) =>
        o.status !== 'Cancelled' &&
        Number.isFinite(Date.parse(o.createdAt)) &&
        ist(Date.parse(o.createdAt)) >= days[0].day &&
        ist(Date.parse(o.createdAt)) <= today,
    )
    .forEach((o) => {
      const name = (en ? o.serviceTitleEn : o.serviceTitleHi) || o.serviceTitleEn;
      demand.set(name, (demand.get(name) || 0) + 1);
    });
  const top = [...demand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const inbox = messages.filter((m) => m.status === 'New').length;
  const count = (q: Queue) => active.filter((o) => matchesQueue(q, o, desk)).length;
  const items: [typeof Wallet, string, number | string, () => void][] = [
    [
      CreditCard,
      en ? 'Verify payments' : 'भुगतान जाँचें',
      orders.filter(reviewable).length,
      () => go('payments', 1),
    ],
    [
      CalendarDays,
      en ? 'Due today' : 'आज की डिलीवरी',
      desk.ready ? count('due') : '—',
      () => search('', 'due'),
    ],
    [
      Clock3,
      en ? 'Overdue' : 'देर से चल रहे',
      desk.ready ? count('late') : '—',
      () => search('', 'late'),
    ],
    [
      MessageSquare,
      en ? 'Customer replies' : 'ग्राहक के जवाब',
      count('reply'),
      () => search('', 'reply'),
    ],
    [Send, en ? 'New enquiries' : 'नए संदेश', inbox, () => go('messages', 1)],
  ];
  const dates = notices
    .filter(
      (n) =>
        n.isActive !== false &&
        !n.isRolling &&
        n.lastDate &&
        n.lastDate <= ist(Date.parse(today) + 7 * 86400000),
    )
    .sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  const dateLabel = new Date(today).toLocaleDateString(en ? 'en-GB' : 'hi-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Kolkata',
  });
  const separate = orders
    .filter((o) => o.paymentStatus === 'Verified' && o.status !== 'Cancelled')
    .reduce((s, o) => s + o.priceInr, 0);
  return (
    <div className="desk-home">
      <header className="desk-title">
        <div>
          <small>{dateLabel} · IST</small>
          <h1>{en ? 'Today at the centre' : 'आज का काम'}</h1>
        </div>
        {owner && (
          <button className="desk-primary" onClick={() => go('business', 1)}>
            <Plus size={18} />
            {en ? 'New bill' : 'नया बिल'}
          </button>
        )}
      </header>
      <form
        className="desk-lookup"
        onSubmit={(e) => {
          e.preventDefault();
          search(term);
        }}
      >
        <Search size={18} />
        <input
          type="search"
          aria-label="Search orders"
          value={term}
          onChange={(e) => change(e.target.value)}
          placeholder={en ? 'Order ID, phone or UTR' : 'ऑर्डर, फ़ोन या UTR'}
        />
        <button aria-label="Search">
          <ArrowRight size={18} />
        </button>
      </form>
      {desk.problem && owner && (
        <p role="alert">
          {en ? 'Cloud data incomplete' : 'क्लाउड डेटा अधूरा है'} · {desk.problem}{' '}
          <button onClick={desk.refresh}>↻ Retry</button>
        </p>
      )}
      <div className="desk-grid">
        <article className="desk-money">
          <div className="desk-head">
            <span>
              <Wallet size={18} />
              {owner
                ? en
                  ? 'Net collections today'
                  : 'आज की शुद्ध वसूली'
                : en
                  ? 'Verified orders · all time'
                  : 'कुल सत्यापित ऑर्डर'}
            </span>
            <button onClick={desk.refresh} aria-label="Refresh">
              <RotateCw size={16} />
            </button>
          </div>
          <strong>{owner ? (cash ? money(days[6].value) : '—') : money(separate)}</strong>
          <p>
            {owner
              ? en
                ? 'Recorded receipts less refunds'
                : 'दर्ज भुगतान में से रिफ़ंड घटाकर'
              : en
                ? 'Online orders'
                : 'ऑनलाइन ऑर्डर'}
          </p>
          {owner && (
            <div className="desk-bars" aria-label="Seven days of net collections">
              {days.map(({ day, label, value }) => (
                <div key={day} title={day + ' · ' + money(value)}>
                  <small>{cash ? money(value) : '—'}</small>
                  <i
                    style={{
                      height: (Math.abs(value) / largest) * 64 + 3,
                      background: value < 0 ? '#fda4af' : undefined,
                    }}
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          )}
          <div className="desk-totals">
            <button onClick={() => search('', 'open')}>
              {en ? 'Open orders' : 'खुले ऑर्डर'}
              <b>
                {active.length} <ArrowUpRight size={15} />
              </b>
            </button>
            {owner && (
              <button onClick={() => go('business', 2)}>
                {en ? 'Outstanding' : 'बकाया'}
                <b>
                  {cash ? money(openDue) : '—'} <ArrowUpRight size={15} />
                </b>
              </button>
            )}
            <button onClick={() => search('', 'urgent')}>
              {en ? 'Urgent' : 'ज़रूरी'}
              <b>
                {desk.ready ? count('urgent') : '—'} <ArrowUpRight size={15} />
              </b>
            </button>
          </div>
        </article>
        <article className="desk-card desk-tasks">
          <h2>{en ? 'Needs attention' : 'ज़रूरी काम'}</h2>
          {items
            .filter((_, i) => owner || ![1, 2].includes(i))
            .map(([Icon, name, n, open]) => (
              <button key={name} onClick={open}>
                <i>
                  <Icon size={18} />
                </i>
                <span>{name}</span>
                <b>{n}</b>
                <ChevronRight size={16} />
              </button>
            ))}
        </article>
        <article className="desk-card desk-recent">
          <div className="desk-head">
            <h2>{en ? 'Latest orders' : 'हाल के ऑर्डर'}</h2>
            <button onClick={() => search('')}>
              {en ? 'View all' : 'सभी'} <ArrowRight size={14} />
            </button>
          </div>
          {orders.slice(0, 5).map((o) => (
            <button key={o.id} onClick={() => search('', '', o.id)}>
              <i>{o.customerName.slice(0, 1).toUpperCase()}</i>
              <span>
                {o.customerName}
                <small>
                  {(en ? o.serviceTitleEn : o.serviceTitleHi) || o.serviceTitleEn} · {o.orderNumber}
                </small>
              </span>
              <span>
                {money(o.priceInr)}
                <small>{o.status}</small>
              </span>
            </button>
          ))}
          {!orders.length && <p>{en ? 'New orders will appear here.' : 'नए ऑर्डर यहाँ दिखेंगे।'}</p>}
        </article>
        <article className="desk-card">
          <h2>{en ? 'Top services' : 'लोकप्रिय सेवाएँ'}</h2>
          <p>{en ? 'Orders in the last 7 days' : 'पिछले 7 दिन के ऑर्डर'}</p>
          {top.map(([name, n]) => (
            <div className="desk-rank" key={name}>
              <div>
                {name}
                <b>{n}</b>
              </div>
              <i style={{ width: (n / top[0][1]) * 100 + '%' }} />
            </div>
          ))}
          {!top.length && <p>—</p>}
          <button className="desk-link" onClick={() => go('services')}>
            {en ? 'Manage services' : 'सेवाएँ देखें'} <ArrowUpRight size={16} />
          </button>
        </article>
      </div>
      <div className="desk-grid">
        <article className="desk-card">
          <div className="desk-head">
            <h2>{en ? 'Exam deadlines' : 'अंतिम तारीख'}</h2>
            <button onClick={() => go('exam_radar')}>Exam Radar ↗</button>
          </div>
          {dates.slice(0, 5).map((n) => (
            <p key={n.id}>
              <b>
                {n.lastDate < today
                  ? 'Expired'
                  : n.lastDate === today
                    ? 'Today'
                    : n.lastDate === ist(Date.parse(today) + 86400000)
                      ? 'Tomorrow'
                      : n.lastDate}
              </b>{' '}
              · {en ? n.titleEn : n.titleHi}
            </p>
          ))}
          {!dates.length && <p>{en ? 'No deadlines this week.' : 'इस सप्ताह कोई अंतिम तारीख नहीं।'}</p>}
        </article>
        {owner && (
          <article className="desk-card">
            <h2>{en ? 'Activity log' : 'गतिविधि'}</h2>
            {desk.recent.slice(0, 5).map((x, i) => (
              <p key={i}>
                {new Date(x.at).toLocaleString('en-IN', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                  timeZone: 'Asia/Kolkata',
                })}{' '}
                · {x.action} · {x.id}
              </p>
            ))}
            <button className="desk-link" onClick={backup}>
              <CloudDownload size={16} />
              {en ? 'Source code archive' : 'सोर्स कोड डाउनलोड'}
            </button>
          </article>
        )}
      </div>
    </div>
  );
}

export function CasePanel({
  desk,
  order,
  files,
  en,
}: {
  desk: Desk;
  order: ServiceOrder;
  files: OrderFile[];
  en: boolean;
}) {
  const info = desk.cases.get(order.id);
  const [busy, set] = useState(false),
    [msg, say] = useState('');
  async function change(action: string, data: object) {
    set(true);
    try {
      await business(action, { ...data, id: order.id, revision: info?.revision || 0 });
      desk.refresh();
      say(en ? 'Saved' : 'सेव हुआ');
    } catch (e) {
      say((e as Error).message);
    } finally {
      set(false);
    }
  }
  if (!desk.ready) return <p>{en ? 'Private work details unavailable' : 'निजी जानकारी उपलब्ध नहीं'}</p>;
  const next = !info?.refund
    ? 'Requested'
    : info.refund === 'Requested'
      ? 'Approved'
      : info.refund === 'Approved'
        ? 'Paid'
        : '';
  return (
    <div className="case-panel">
      <details>
        <summary>
          {en ? 'Work details' : 'काम की जानकारी'} · {info?.priority || 'Normal'} {info?.due}
        </summary>
        <form
          key={info?.revision}
          onSubmit={(e) => {
            e.preventDefault();
            change('case', Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <label>
            Priority
            <select name="priority" defaultValue={info?.priority}>
              {['Normal', 'Urgent', 'Emergency'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input type="date" name="due" defaultValue={info?.due} />
          </label>
          <label>
            {en ? 'Private owner note' : 'निजी नोट'}
            <input name="note" maxLength={600} defaultValue={info?.note} />
          </label>
          <button disabled={busy}>{en ? 'Save details' : 'सेव करें'}</button>
        </form>
      </details>
      {files
        .filter((f) => f.fileCategory === 'customer_document')
        .map((f) => (
          <details key={f.fileId}>
            <summary>
              {f.fileName} · {info?.documents?.[f.fileId]?.result || 'Review'}
            </summary>
            <p>{info?.documents?.[f.fileId]?.reason}</p>
            {!closed(order) && (
              <>
                <button
                  disabled={busy}
                  onClick={() => change('document', { file: f.fileId, result: 'Approved' })}
                >
                  ✓ Approve
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    const reason = prompt('Tell customer what to replace in ' + f.fileName);
                    if (reason?.trim())
                      change('document', { file: f.fileId, result: 'Replace', reason });
                  }}
                >
                  Request replacement
                </button>
              </>
            )}
          </details>
        ))}
      {order.paymentStatus === 'Verified' && order.priceInr > 0 && (
        <details>
          <summary>Refund · {info?.refund || 'None'}</summary>
          <p>
            {info?.reason} {info?.reference}
          </p>
          {next && (
            <button
              disabled={busy}
              onClick={() => {
                const reason = next === 'Requested' ? prompt('Reason for full refund') : '';
                const reference =
                  next === 'Paid'
                    ? prompt(
                        'Only after returning the money outside this site. Enter transfer / cash receipt reference.',
                      )
                    : '';
                if ((next === 'Requested' && !reason) || (next === 'Paid' && !reference)) return;
                if (
                  confirm(
                    [
                      order.orderNumber,
                      order.customerName,
                      money(order.priceInr),
                      'Refund → ' + next,
                      next === 'Paid' ? 'This cancels the order. No bank transfer is made.' : '',
                    ].join('\n'),
                  )
                )
                  change('refund', { price: order.priceInr, step: next, reason, reference });
              }}
            >
              Record refund · {next}
            </button>
          )}
        </details>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}
