import React from 'react';
import { auth } from '../firebase';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';
type Ticket = {
  id: string;
  name: string;
  service: string;
  order: string;
  files: number;
  requested: number;
  open: boolean;
  chat: { by: string; body: string; at: number }[];
};
async function request(data: Record<string, string>) {
  const user = auth.currentUser;
  if (!user) throw Error('Sign in again');
  const res = await fetch('/api/saathi', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + (await user.getIdToken()),
    },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || auth.currentUser?.uid !== user.uid)
    throw Error(body.error || 'Check the WhatsApp inbox and try again.');
  return body;
}
export async function notifyOrder(o: { customerId: string; id: string }) {
  if (!o.customerId.startsWith('whatsapp-')) return;
  try {
    await request({ action: 'status', id: o.id });
  } catch (e) {
    alert('Saved. WhatsApp update not confirmed. ' + (e as Error).message);
  }
}
export function SaathiInbox({ en }: { en: boolean }) {
  const [items, set] = React.useState<Ticket[]>([]),
    [note, tell] = React.useState(''),
    [busy, wait] = React.useState(false),
    [next, page] = React.useState('');
  const [phone, enter] = React.useState('');
  async function act(action = 'list', id = '', text = '', after = '') {
    if (busy) return;
    wait(true);
    tell('');
    try {
      if (action !== 'list') await request({ action, id, text });
      const result = await request({ action: 'list', after });
      set(result.items);
      page(result.next || '');
      tell(result.items.length ? '' : en ? 'No open requests' : 'कोई अनुरोध नहीं');
    } catch (e) {
      tell((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <details
      className="my-4 rounded-2xl border border-slate-200 bg-white text-slate-900"
      onToggle={(e) => {
        if (e.currentTarget.open) void act();
        else set([]);
      }}
    >
      <summary className="cursor-pointer rounded-2xl bg-[#101b31] p-4 text-white font-bold">
        <MessageCircle className="inline mr-2 text-orange-400" size={20} /> AOC Saathi ·{' '}
        {en ? 'WhatsApp inbox' : 'व्हाट्सऐप सहायता'}
      </summary>
      <div className="p-4 space-y-3">
        <button disabled={busy} onClick={() => act()} className="font-bold text-sm">
          <RefreshCw className="inline mr-1" size={15} />
          {busy ? '…' : en ? 'Refresh' : 'ताज़ा करें'}
        </button>
        <span role="status" className="text-sm ml-3">
          {note}
        </span>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm('Pause Saathi for +' + phone + '?')) void act('pause', phone);
          }}
        >
          <input
            className="min-w-0 flex-1 rounded-lg border p-2"
            value={phone}
            onChange={(e) => enter(e.target.value.replace(/\D/g, '').slice(0, 15))}
            required
            pattern="[0-9]{7,15}"
            inputMode="tel"
            aria-label="WhatsApp number with country code"
            placeholder="91…"
          />
          <button className="text-sm font-bold" disabled={busy}>
            {en ? 'Pause bot' : 'बॉट रोकें'}
          </button>
        </form>
        {items.map((x) => (
          <article key={x.id} className="p-4 rounded-xl border space-y-3">
            <h3 className="font-bold">
              {x.name} · +{x.id}
            </h3>
            <p className="text-sm break-words">
              {x.order} {x.service.replace(/^srv-/, '').replaceAll('-', ' ')} · {x.files} files ·{' '}
              {new Date(x.requested).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </p>
            {x.chat.map((m, i) => (
              <p
                className={
                  'rounded-xl p-3 whitespace-pre-wrap break-words ' +
                  (m.by === 'Aditya' ? 'ml-5 bg-orange-50' : 'mr-5 bg-slate-100')
                }
                key={i}
              >
                <b>{m.by}</b> · {m.body}
              </p>
            ))}
            {x.open ? (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = String(new FormData(e.currentTarget).get('text') || '');
                  if (confirm('Reply to ' + x.name + ' (+' + x.id + ')?'))
                    void act('reply', x.id, text);
                }}
              >
                <input
                  className="min-w-0 flex-1 rounded-lg border px-3"
                  name="text"
                  maxLength={480}
                  aria-label="Reply"
                  placeholder={en ? 'Reply as Aditya' : 'जवाब लिखें'}
                  required
                />
                <button disabled={busy} aria-label="Send" className="bg-orange-500 rounded-lg p-3">
                  <Send size={18} />
                </button>
              </form>
            ) : (
              <p>24h window closed</p>
            )}
            <button
              className="text-sm underline"
              disabled={busy}
              onClick={() => {
                if (confirm('Clear conversation and resume bot?')) void act('resume', x.id);
              }}
            >
              {en ? 'Close & resume bot' : 'बातचीत समाप्त करें'}
            </button>
          </article>
        ))}
        {next && (
          <button disabled={busy} onClick={() => act('list', '', '', next)}>
            Next →
          </button>
        )}
      </div>
    </details>
  );
}
