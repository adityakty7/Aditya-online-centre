import React from 'react';
import type { CenterSettings, ServiceOrder } from '../types';
import {
  business,
  ist,
  money,
  date,
  download,
  onlineBill,
  type Item,
  type Bill,
  type Program,
  type Credit,
} from '../utils/business';
import { BillActions, OrderBill } from './OrderBill';

type Expense = { id: string; name: string; amount: number; at: number; voided?: boolean };
type Ledger = { id: string; amount: number; at: number; method: string };
type Desk = { ledger?: Ledger[]; expenses: Expense[]; bills: Bill[] };
type Entry = Credit & {
  id: string;
  kind: string;
  net: number;
  off: number;
  code?: string;
  blocked?: boolean;
  beneficiary: string;
};
type Report = { config: Program; entries: Entry[] };
const blank = (): Item => ({ name: '', rate: 0, qty: 1, government: false });
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
function Amount({
  value,
  label,
  change,
  min = 0,
  max = 10000000,
}: {
  value: number;
  label: string;
  change: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        required
        min={min}
        max={max}
        step={1}
        inputMode="numeric"
        value={Number.isFinite(value) ? value : ''}
        onFocus={(e) => e.target.select()}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </label>
  );
}
function Method({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  return (
    <label>
      Mode
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {['Cash', 'UPI', 'Other'].map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
function saveRows(bills: Bill[], expenses: Expense[], month: string) {
  const data = [
    ['Date (IST)', 'ID', 'Name', 'Source', 'Net (INR)', 'Government', 'Verified', 'Due', 'Status'],
    ...bills.map((b) => [
      ist(b.created),
      b.id,
      b.customer,
      b.online ? 'Online' : 'Counter',
      b.total,
      sum(b.items.filter((i) => i.government).map((i) => i.rate * i.qty)),
      b.paid,
      b.voided ? 0 : b.total - b.paid,
      b.voided ? 'Cancelled' : 'Issued',
    ]),
    ...expenses.map((x) => [
      ist(x.at),
      x.id,
      x.name,
      'Expense',
      x.amount,
      '',
      '',
      '',
      x.voided ? 'Void' : 'Expense',
    ]),
  ];
  exportCsv(data, 'Khata-' + month);
}
function exportCsv(data: (number | string)[][], name: string) {
  const csv = data
    .map((row) =>
      row
        .map(
          (cell) =>
            '"' +
            String(cell)
              .replace(/^\s*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
  download(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), name + '.csv');
}
function Referrals({ en }: { en: boolean }) {
  const [report, update] = React.useState<Report>();
  const [busy, wait] = React.useState(false);
  const [error, warn] = React.useState('');
  async function run(action = 'report', params = {}) {
    wait(true);
    warn('');
    try {
      if (action !== 'report') await business(action, params);
      update(await business<Report>('report'));
      if (action === 'program') warn(en ? 'Settings saved' : 'सेटिंग सेव हुई');
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  React.useEffect(() => {
    run();
  }, []);
  const referrals = report?.entries.filter((e) => e.kind === 'invite') || [];
  const success = referrals.filter((e) => e.state === 'Earned');
  const ranks = new Map<string, number>();
  for (const e of success) ranks.set(e.code!, 1 + (ranks.get(e.code!) || 0));
  const c = report?.config;
  return (
    <section className="panel">
      <div className="biz-row">
        <h2>{en ? 'Referral management' : 'रेफ़रल प्रबंधन'}</h2>
        <button disabled={busy} onClick={() => run()}>
          Refresh
        </button>
      </div>
      {error && <p role="status">{error}</p>}
      {report && c && (
        <>
          <div className="biz-stats">
            {[
              [en ? 'Referred orders' : 'रेफ़रल ऑर्डर', referrals.length],
              [en ? 'Completed' : 'सफल', success.length],
              [en ? 'Verified fees' : 'सत्यापित शुल्क', money(sum(success.map((e) => e.net)))],
              [en ? 'Credits earned' : 'कमाए क्रेडिट', money(sum(success.map((e) => e.amount)))],
              [
                en ? 'Credits used' : 'इस्तेमाल किए',
                money(sum(report.entries.filter((e) => e.state === 'Used').map((e) => e.off))),
              ],
              [en ? 'Review' : 'जाँच', referrals.filter((e) => e.state === 'Review').length],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run('program', c);
            }}
          >
            <label>
              <input
                type="checkbox"
                checked={c.enabled}
                onChange={(e) => update({ ...report, config: { ...c, enabled: e.target.checked } })}
              />{' '}
              {en ? 'Allow new referrals and redemptions' : 'नए रेफ़रल और क्रेडिट उपयोग चालू'}
            </label>
            <div className="biz-grid">
              {(['minimum', 'reward', 'discount'] as const).map((key, i) => (
                <Amount
                  key={key}
                  label={
                    (en
                      ? ['Minimum fee', 'Credit earned', 'First discount']
                      : ['न्यूनतम शुल्क', 'रिवॉर्ड', 'पहली छूट'])[i] + ' ₹'
                  }
                  min={i ? 1 : 5}
                  max={i ? c.minimum - (i === 2 ? 1 : 0) : 100000}
                  value={c[key]}
                  change={(v) => update({ ...report, config: { ...c, [key]: v } })}
                />
              ))}
            </div>
            <p>90 days · 20% redemption limit · centre fees only</p>
            <button disabled={busy} className="primary">
              {en ? 'Save settings' : 'सेव करें'}
            </button>
          </form>
          <h3>{en ? 'Top referral codes' : 'टॉप रेफ़रल कोड'}</h3>
          {[...ranks]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([code, n]) => (
              <p key={code}>
                {code} · {n}
              </p>
            ))}
          <h3>{en ? 'Reward activity' : 'रिवॉर्ड इतिहास'}</h3>
          {[...report.entries]
            .sort((a, b) => b.at - a.at)
            .map((e) => (
              <div className="biz-row" key={e.id}>
                <span>
                  {date(e.at)} · {e.code || 'Wallet'} · {e.id} · {money(e.amount)} · {e.state}
                </span>
                {e.kind === 'invite' && e.state !== 'Reversed' && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm(e.blocked ? 'Release this reward?' : 'Hold this reward for review?'))
                        run('review', { id: e.id, blocked: !e.blocked });
                    }}
                  >
                    {e.blocked ? 'Release' : 'Hold'}
                  </button>
                )}
              </div>
            ))}
        </>
      )}
    </section>
  );
}

export function BusinessDesk({
  en,
  orders,
  settings,
  initialTab = 0,
}: {
  initialTab?: number;
  en: boolean;
  orders: ServiceOrder[];
  settings: CenterSettings;
}) {
  const today = ist(Date.now()),
    current = today.slice(0, 7);
  const [month, monthSet] = React.useState(current);
  const [tab, go] = React.useState(initialTab);
  const [data, set] = React.useState<Desk>();
  const [single, preview] = React.useState<Bill>();
  // Standalone printouts have their own number space and never enter the cloud ledger.
  const printOnce = () => {
    if (
      !confirm(
        en
          ? 'Make a one-off bill? Download it now. It will not appear in the khata or have a verification QR.'
          : 'एक बार का बिल बनाएं? इसे अभी डाउनलोड करें। यह खाते में सेव नहीं होगा और जाँच QR नहीं मिलेगा।',
      )
    )
      return;
    const now = Date.now();
    preview({
      id: 'LOCAL-' + ist(now).replaceAll('-', '') + '-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      customer: customer.trim(),
      phone,
      items,
      paid,
      created: now,
      total,
      discount,
      voided: false,
      payments: paid ? [{ at: now, amount: paid, method }] : [],
    });
  };
  const [selected, show] = React.useState('');
  const [query, search] = React.useState('');
  const [busy, wait] = React.useState(false);
  const [error, warn] = React.useState('');
  const standalone = !data && Boolean(error);
  const [customer, who] = React.useState('');
  const [phone, contact] = React.useState('');
  const [items, edit] = React.useState<Item[]>([blank()]);
  const [discount, reduce] = React.useState(0);
  const [paid, pay] = React.useState(0);
  const [method, via] = React.useState('Cash');
  const [cost, spend] = React.useState(0);
  const [reason, describe] = React.useState('');
  const [age, ages] = React.useState(0);
  const [day, choose] = React.useState('');
  const pending = React.useRef({ key: '', request: '' });
  const loading = React.useRef(0);
  const lock = React.useRef(false);
  const gross = sum(items.map((i) => i.qty * i.rate));
  const govt = sum(items.filter((i) => i.government).map((i) => i.qty * i.rate));
  const total = gross - discount;
  const change = (i: number, p: Partial<Item>) =>
    edit(items.map((v, k) => (i === k ? { ...v, ...p } : v)));
  const reset = (b?: Bill) => {
    who(b?.customer || '');
    contact(b?.phone || '');
    edit(b?.items || [blank()]);
    reduce(b?.discount || 0);
    pay(0);
    via('Cash');
  };
  async function load(m = month) {
    const serial = ++loading.current;
    try {
      const result = await business<Desk>('desk', { month: m });
      if (serial === loading.current) set(result);
    } catch (e) {
      if (serial === loading.current) {
        set(undefined);
        warn((e as Error).message);
      }
    }
  }
  React.useEffect(() => {
    set(undefined);
    warn('');
    load();
  }, [month]);
  async function commit(action: string, values: object) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn('');
    const key = JSON.stringify([action, values]);
    if (pending.current.key !== key) pending.current = { key, request: crypto.randomUUID() };
    try {
      const result = await business<{ id: string }>(action, {
        ...values,
        request: pending.current.request,
      });
      pending.current.key = '';
      pay(0);
      if (action === 'issue') {
        reset();
        search('');
        choose('');
        go(0);
        show(result.id);
        monthSet(current);
      }
      if (action === 'expense') {
        spend(0);
        describe('');
        choose('');
        monthSet(current);
      }
      await load(action === 'expense' || action === 'issue' ? current : month);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  const range = day || month;
  const matches = (ms: number) => ist(ms).startsWith(range);
  const counter = data?.bills || [];
  const all = [...counter, ...orders.map((o) => onlineBill(o, en))].sort(
    (a, b) => b.created - a.created,
  );
  const period = all.filter((b) => matches(b.created));
  const valid = period.filter((b) => !b.voided);
  const selectedBill = all.find((b) => b.id === selected);
  const order = orders.find((o) => o.id === selected);
  const costs = data?.expenses.filter((e) => matches(e.at)) || [];
  const expense = sum(costs.filter((e) => !e.voided).map((e) => e.amount));
  const fees = sum(valid.map((b) => b.total));
  const government = sum(
    valid.flatMap((b) => b.items.filter((i) => i.government).map((i) => i.rate * i.qty)),
  );
  const due = all.filter((b) => !b.voided && b.total > b.paid);
  const visible = (
    tab === 2
      ? due.filter((b) => Date.parse(today) - Date.parse(ist(b.created)) >= age * 86400000)
      : period
  ).filter((b) =>
    (b.customer + ' ' + b.phone + ' ' + b.id).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const receipts = counter
    .flatMap((b) => b.payments.map((p) => ({ ...p, id: b.id })))
    .filter((p) => matches(p.at));
  const online = (data?.ledger || []).filter((p) => matches(p.at));
  const movements = [
    ...online.map((p) => ({ ...p, source: 'Online' })),
    ...receipts.map((p) => ({ ...p, source: 'Counter' })),
    ...counter
      .filter((b) => b.voidedAt && matches(b.voidedAt) && b.paid)
      .map((b) => ({
        amount: -b.paid,
        at: b.voidedAt!,
        id: b.id,
        method: 'Refund',
        source: 'Counter',
      })),
    ...costs
      .filter((e) => !e.voided)
      .map((e) => ({ id: e.id, at: e.at, amount: -e.amount, method: e.name, source: 'Expense' })),
  ].sort((a, b) => b.at - a.at);
  const exportTransactions = () =>
    exportCsv(
      [
        ['Date (IST)', 'Time (IST)', 'Order / Bill', 'Source', 'Mode / Reason', 'Amount (INR)'],
        ...movements.map((m) => [
          ist(m.at),
          new Date(m.at + 19800000).toISOString().slice(11, 19),
          m.id,
          m.source,
          m.method,
          m.amount,
        ]),
      ],
      'Payments-' + range,
    );

  const refund = sum(counter.filter((b) => b.voidedAt && matches(b.voidedAt)).map((b) => b.paid));
  const metrics = [
    [en ? 'Billed' : 'बिल', fees],
    [en ? 'Government' : 'सरकारी', government],
    [en ? 'Expenses' : 'खर्च', expense],
    [en ? 'Billed less govt. & expenses' : 'सरकारी शुल्क और खर्च के बाद', fees - government - expense],
    [
      en ? 'Verified by order date' : 'ऑर्डर तिथि से सत्यापित',
      sum(valid.filter((b) => b.online).map((b) => b.paid)),
    ],
    ...['Cash', 'UPI', 'Other'].map((m) => [
      m + ' · ' + (en ? 'counter' : 'काउंटर'),
      sum(receipts.filter((p) => p.method === m).map((p) => p.amount)),
    ]),
    [en ? 'Counter refunds' : 'काउंटर रिफंड', refund],
    [
      en ? 'Online receipts' : 'ऑनलाइन प्राप्त',
      sum(online.filter((p) => p.amount > 0).map((p) => p.amount)),
    ],
    [
      en ? 'Online refunds' : 'ऑनलाइन रिफंड',
      -sum(online.filter((p) => p.amount < 0).map((p) => p.amount)),
    ],
    [en ? 'After refunds & costs' : 'खर्च व रिफंड के बाद', sum(movements.map((p) => p.amount))],
    [en ? 'All outstanding' : 'कुल बकाया', sum(due.map((b) => b.total - b.paid))],
  ] as [string, number][];
  return (
    <section className="biz">
      <h2>{en ? 'Billing & digital khata' : 'बिल और डिजिटल खाता'}</h2>
      <div className="biz-actions">
        {(en
          ? ['Invoices', '+ New invoice', 'Dues', 'Khata', 'Referrals']
          : ['बिल', '+ नया बिल', 'उधार', 'खाता', 'रेफ़रल']
        ).map((t, i) => (
          <button
            key={i}
            disabled={busy}
            className={tab === i ? 'primary' : ''}
            onClick={() => {
              preview(undefined);
              go(i);
              show('');
              pay(0);
              search('');
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 2 && (
        <label>
          Days outstanding
          <select value={age} onChange={(e) => ages(Number(e.target.value))}>
            {[0, 7, 30, 60].map((n) => (
              <option key={n} value={n}>
                {n ? n + '+' : 'All'}
              </option>
            ))}
          </select>
        </label>
      )}
      {tab === 4 ? (
        <Referrals en={en} />
      ) : (
        <>
          {tab !== 1 && tab !== 2 && (
            <div className="biz-actions">
              <label>
                {en ? 'Month' : 'महीना'}
                <input
                  type="month"
                  value={month}
                  disabled={busy}
                  onChange={(e) => {
                    if (e.target.value) {
                      monthSet(e.target.value);
                      choose('');
                      show('');
                    }
                  }}
                />
              </label>
              <label>
                {en ? 'Day (optional)' : 'दिन (वैकल्पिक)'}
                <input
                  type="date"
                  value={day}
                  disabled={busy}
                  onChange={(e) => {
                    choose(e.target.value);
                    if (e.target.value) monthSet(e.target.value.slice(0, 7));
                    show('');
                  }}
                />
              </label>
              <button
                onClick={() => {
                  monthSet(current);
                  choose(today);
                  show('');
                }}
                disabled={busy}
              >
                {en ? 'Today' : 'आज'}
              </button>
              <button
                disabled={busy || (!data && !standalone)}
                onClick={() => saveRows(period, costs, range)}
              >
                ↓ Bills CSV
              </button>
              {data && <button onClick={exportTransactions}>↓ Payments CSV</button>}
              {data && tab === 3 && <button onClick={() => window.print()}>Print / PDF</button>}
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {standalone && (
            <p>
              {en
                ? 'Only online orders are shown. One-off counter PDFs are available without cloud saving or a verification QR.'
                : 'सिर्फ ऑनलाइन ऑर्डर दिख रहे हैं। काउंटर पर एक बार का PDF बना सकते हैं। यह क्लाउड में सेव नहीं होगा और बिल जाँच QR नहीं मिलेगा।'}
            </p>
          )}
          {!data && (
            <div>
              {!error && (en ? 'Checking account…' : 'खाता जाँच रहे हैं…')}{' '}
              <button
                onClick={() => {
                  warn('');
                  load();
                }}
              >
                Retry
              </button>
            </div>
          )}
          {tab === 3 && (data || standalone) && (
            <>
              <div className="biz-stats">
                {metrics
                  .filter((_, i) => data || [0, 4, metrics.length - 1].includes(i))
                  .map(([k, v]) => (
                    <div key={k}>
                      {k}
                      <strong>{money(v)}</strong>
                    </div>
                  ))}
              </div>
              <p>
                {en
                  ? 'Bills include dues. Collections use the recorded payment date in IST. Earlier online payments without a receipt date appear only in order totals.'
                  : 'बिल में उधार शामिल है। वसूली भुगतान दर्ज होने की तिथि से है। पुराने बिना तारीख के भुगतान सिर्फ़ ऑर्डर में हैं।'}
              </p>
              {data && (
                <details className="desk-history">
                  <summary>Transactions · {movements.length}</summary>
                  {movements.map((m, i) => (
                    <p key={i}>
                      {ist(m.at)} · {m.id} · {m.source} · {m.method} · {money(m.amount)}
                    </p>
                  ))}
                </details>
              )}
              {data && (
                <form
                  className="panel"
                  onSubmit={(e) => {
                    e.preventDefault();
                    commit('expense', { name: reason, amount: cost });
                  }}
                >
                  <h3>{en ? 'Record today’s expense' : 'आज का खर्च'}</h3>
                  <div className="biz-actions">
                    <label>
                      {en ? 'Description' : 'विवरण'}
                      <input
                        required
                        maxLength={80}
                        value={reason}
                        onChange={(e) => describe(e.target.value)}
                      />
                    </label>
                    <Amount label="₹" min={1} value={cost} change={spend} />
                    <button className="primary" disabled={busy}>
                      {en ? 'Add expense' : 'खर्च जोड़ें'}
                    </button>
                  </div>
                </form>
              )}
              {costs.map((e) => (
                <div className="biz-row" key={e.id}>
                  <span>
                    {date(e.at)} · {e.name} · {money(e.amount)}
                  </span>
                  {e.voided ? (
                    'Voided'
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() =>
                        confirm('Void this expense?') && commit('voidExpense', { id: e.id })
                      }
                    >
                      Void
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {tab === 1 && single && (
            <div className="panel">
              <p>{en ? 'One-off PDF · Not saved to khata' : 'केवल PDF · खाते में सेव नहीं हुआ'}</p>
              <BillActions bill={single} en={en} settings={settings} />
              <button
                onClick={() => {
                  preview(undefined);
                  reset();
                }}
              >
                {en ? 'New bill' : 'नया बिल'}
              </button>
            </div>
          )}
          {tab === 1 && !single && (
            <form
              className="panel"
              onSubmit={(e) => {
                e.preventDefault();
                if (standalone && total > 0) {
                  printOnce();
                  return;
                }
                if (data && total > 0)
                  commit('issue', { customer, phone, discount, paid, items, method });
              }}
            >
              <div className="biz-grid">
                <label>
                  {en ? 'Customer name' : 'ग्राहक का नाम'}
                  <input
                    required
                    value={customer}
                    maxLength={80}
                    onChange={(e) => who(e.target.value)}
                  />
                </label>
                <label>
                  {en ? 'Mobile (optional)' : 'मोबाइल (वैकल्पिक)'}
                  <input
                    type="tel"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    value={phone}
                    onChange={(e) => contact(e.target.value)}
                  />
                </label>
              </div>
              <datalist id="services-counter">
                {[
                  'Photocopy',
                  'Lamination',
                  'Printout',
                  'Form filling',
                  'Passport photo',
                  'Government fee',
                ].map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </datalist>
              {items.map((item, i) => (
                <div key={i} className="biz-item">
                  <label>
                    {en ? 'Item' : 'सेवा'} {i + 1}
                    <input
                      list="services-counter"
                      required
                      maxLength={80}
                      value={item.name}
                      onChange={(e) =>
                        change(i, {
                          name: e.target.value,
                          ...(e.target.value === 'Government fee' ? { government: true } : {}),
                        })
                      }
                    />
                  </label>
                  <Amount
                    label={en ? 'Qty' : 'संख्या'}
                    min={1}
                    max={10000}
                    value={item.qty}
                    change={(qty) => change(i, { qty })}
                  />
                  <Amount
                    label={en ? 'Rate ₹' : 'दर ₹'}
                    max={1000000}
                    value={item.rate}
                    change={(rate) => change(i, { rate })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={item.government}
                      onChange={(e) => change(i, { government: e.target.checked })}
                    />{' '}
                    {en ? 'Govt. fee' : 'सरकारी शुल्क'}
                  </label>
                  <button
                    type="button"
                    disabled={items.length === 1}
                    aria-label="Remove item"
                    onClick={() => edit(items.filter((_, n) => n !== i))}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                disabled={items.length >= 25}
                onClick={() => edit([...items, blank()])}
              >
                {en ? '+ Add item' : '+ सेवा जोड़ें'}
              </button>
              <div className="biz-grid">
                <Amount
                  label={en ? 'Discount ₹' : 'छूट ₹'}
                  max={gross - govt}
                  value={discount}
                  change={reduce}
                />
                <Amount label={en ? 'Collected ₹' : 'मिले ₹'} max={total} value={paid} change={pay} />
                <Method value={method} onChange={via} />
              </div>
              <div className="biz-row">
                <h3>
                  {en ? 'Total' : 'कुल'} {money(total || 0)} · {en ? 'Due' : 'बकाया'}{' '}
                  {money(total - paid || 0)}
                </h3>
                <button type="button" onClick={() => pay(total)}>
                  {en ? 'Paid in full' : 'पूरा मिला'}
                </button>
              </div>
              <div className="biz-actions">
                <button disabled={(!data && !standalone) || busy || !(total > 0)} className="primary">
                  {standalone
                    ? en
                      ? 'Create PDF only'
                      : 'सिर्फ PDF बनाएँ'
                    : en
                      ? 'Generate invoice'
                      : 'बिल बनाएँ'}
                </button>
                <button type="button" disabled={busy} onClick={() => reset()}>
                  {en ? 'Clear' : 'साफ़ करें'}
                </button>
              </div>
            </form>
          )}
          {(tab === 0 || tab === 2) && (
            <>
              <label>
                {en ? 'Search by number, name or mobile' : 'बिल नंबर, नाम या मोबाइल से खोजें'}
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    show('');
                  }}
                />
              </label>
              {selectedBill && (
                <div className="panel" key={selectedBill.id}>
                  <div className="biz-row">
                    <strong>
                      {selectedBill.customer} · {selectedBill.id}
                    </strong>
                    <button onClick={() => show('')}>×</button>
                  </div>
                  {order ? (
                    <OrderBill order={order} en={en} />
                  ) : (
                    <>
                      <BillActions bill={selectedBill} en={en} settings={settings} />
                      {!selectedBill.voided && selectedBill.paid < selectedBill.total && (
                        <form
                          className="biz-actions"
                          onSubmit={(e) => {
                            e.preventDefault();
                            commit('collect', {
                              id: selected,
                              amount: paid,
                              expected: selectedBill.paid,
                              method,
                            });
                          }}
                        >
                          <Amount
                            label={en ? 'Collect ₹' : 'जमा ₹'}
                            value={paid}
                            min={1}
                            max={selectedBill.total - selectedBill.paid}
                            change={pay}
                          />
                          <Method value={method} onChange={via} />
                          <button disabled={busy}>{en ? 'Record payment' : 'भुगतान दर्ज करें'}</button>
                        </form>
                      )}
                      <div className="biz-actions">
                        <button
                          disabled={busy}
                          onClick={() => {
                            reset(selectedBill);
                            go(1);
                            show('');
                          }}
                        >
                          {en ? 'Duplicate as new' : 'कॉपी से नया बनाएँ'}
                        </button>
                        {!selectedBill.voided && (
                          <button
                            disabled={busy}
                            onClick={() => {
                              if (
                                confirm(
                                  selectedBill.paid
                                    ? 'Confirm you already refunded ' +
                                        money(selectedBill.paid) +
                                        ' outside this app. Cancel this invoice?'
                                    : 'Cancel this invoice?',
                                )
                              )
                                commit('void', {
                                  id: selected,
                                  expected: selectedBill.paid,
                                  refunded: true,
                                });
                            }}
                          >
                            {en ? 'Cancel invoice' : 'बिल रद्द करें'}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
              {visible.map((b) => (
                <button
                  type="button"
                  className="biz-row bill-row"
                  key={b.id}
                  disabled={busy}
                  onClick={() => {
                    show(b.id);
                    pay(0);
                    via('Cash');
                    document
                      .querySelector('.biz input[type=search]')
                      ?.scrollIntoView({ block: 'start' });
                  }}
                >
                  <span>
                    {b.customer}
                    <small>
                      {date(b.created)} · {b.id}
                    </small>
                  </span>
                  <span>
                    {money(b.total)}
                    <small>
                      {b.voided
                        ? 'Cancelled'
                        : b.total > b.paid
                          ? (en ? 'Due ' : 'बकाया ') + money(b.total - b.paid)
                          : 'Paid'}
                    </small>
                  </span>
                </button>
              ))}
              {!visible.length && data && <p>{en ? 'No matching invoices' : 'कोई बिल नहीं मिला'}</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}
