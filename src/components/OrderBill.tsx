import React from 'react';
import { createPortal } from 'react-dom';
import type { ServiceOrder, CenterSettings } from '../types';
import { BUSINESS_INFO as centre } from '../config/businessInfo';
import { buildDynamicUpiUri, generateQrMatrix } from '../utils/rules';
import { business, date, money, onlineBill, download, type Bill } from '../utils/business';

const verifyLink = (b: Bill) => (b.token ? location.origin + '/#bill=' + b.token : '');
function title(b: Bill, en: boolean) {
  if (b.voided) return en ? 'Cancelled' : 'रद्द';
  return b.paid === b.total && b.total > 0
    ? en
      ? 'Payment receipt'
      : 'भुगतान रसीद'
    : en
      ? 'Service invoice'
      : 'सेवा बिल';
}
async function receipt(b: Bill, en: boolean, width: string, upi: string) {
  const thermal = width !== 'A4';
  const size = width === '58' ? 380 : thermal ? 510 : 800;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const pad = thermal ? 16 : 44,
    edge = size - pad;
  const font = '"Plus Jakarta Sans","Noto Sans Devanagari",sans-serif';
  await Promise.all([
    document.fonts.load('700 20px ' + font, 'भुगतान Receipt'),
    document.fonts.load('400 17px ' + font, 'सेंटर Order'),
  ]);
  function paint() {
    let y = pad + 16;
    const line = (left: string, right = '', bold = false, max = thermal ? 18 : 21) => {
      ctx.font = (bold ? '700 ' : '400 ') + (bold ? max : thermal ? 16 : 17) + 'px ' + font;
      ctx.fillStyle = '#101014';
      ctx.textAlign = 'right';
      ctx.fillText(right, edge, y);
      const space = edge - pad - ctx.measureText(right).width - 12;
      ctx.textAlign = 'left';
      let str = '';
      const words =
        typeof Intl.Segmenter === 'function'
          ? [...new Intl.Segmenter(en ? 'en' : 'hi').segment(left)].map((x) => x.segment)
          : Array.from(left);
      for (const char of words) {
        if (ctx.measureText(str + char).width > space && str) {
          ctx.fillText(str, pad, y);
          y += 26;
          str = '';
        }
        str += char;
      }
      ctx.fillText(str, pad, y);
      y += bold ? 32 : 26;
    };
    const rule = () => {
      ctx.fillStyle = '#b1b1b1';
      ctx.fillRect(pad, y - 10, edge - pad, 1);
      y += 17;
    };
    ctx.fillStyle = thermal ? '#101014' : '#ef4925';
    ctx.fillRect(pad, 8, edge - pad, 6);
    line(en ? centre.businessName : centre.businessNameHi, '', true, thermal ? 22 : 30);
    line(en ? centre.addressEn : centre.addressHi);
    line(centre.phone);
    rule();
    line(title(b, en), date(b.created), true);
    line(b.id);
    line(b.customer, b.phone ? '•••• ' + b.phone.slice(-4) : '');
    rule();
    for (const i of b.items) {
      line((i.government ? (en ? 'Govt. · ' : 'सरकारी · ') : '') + i.name, money(i.rate * i.qty));
      if (i.qty !== 1) line(i.qty + ' × ' + money(i.rate));
    }
    if (b.discount)
      line(
        b.kind === 'use'
          ? en
            ? 'Wallet credit'
            : 'वॉलेट क्रेडिट'
          : b.kind === 'invite'
            ? en
              ? 'Referral discount'
              : 'रेफ़रल छूट'
            : en
              ? 'Discount'
              : 'छूट',
        '−' + money(b.discount),
      );
    rule();
    line(en ? 'Total' : 'कुल', money(b.total), true);
    if (!b.voided) {
      for (const p of b.payments)
        line(
          b.online ? (en ? 'Verified' : 'सत्यापित') : date(p.at) + ' · ' + p.method,
          money(p.amount),
        );
      line(en ? 'Balance due' : 'बकाया', money(b.total - b.paid), true);
      if (!b.paid && b.total) line(en ? 'Payment not verified.' : 'भुगतान की पुष्टि बाकी है।');
    } else line(en ? 'Void · do not pay' : 'रद्द · भुगतान न करें');
    if (b.online) line(en ? 'Use the balance due for this order.' : 'इस ऑर्डर की बकाया राशि ही दें।');
    const codes = [
      { url: verifyLink(b), caption: en ? 'Check invoice' : 'बिल जाँचें' },
      { url: upi, caption: en ? 'Pay by UPI' : 'UPI भुगतान' },
    ].filter((c) => c.url);
    if (codes.length) {
      y += 8;
      codes.forEach(({ url, caption }, i) => {
        const matrix = generateQrMatrix(url),
          unit = Math.floor(((thermal ? 158 : 190) / (matrix.length + 8)) * 2) / 2;
        const x = pad + ((edge - pad) * (i + 0.5)) / codes.length;
        ctx.fillStyle = '#000';
        matrix.forEach((row, r) =>
          row.forEach((v, c) => {
            if (v)
              ctx.fillRect(
                Math.round(x - (matrix.length * unit) / 2) + c * unit,
                y + r * unit,
                unit,
                unit,
              );
          }),
        );
        ctx.font = '700 16px ' + font;
        ctx.textAlign = 'center';
        ctx.fillText(caption, x, y + (thermal ? 168 : 200));
      });
      y += thermal ? 198 : 235;
    }
    return Math.ceil(y + pad);
  }
  const height = paint();
  canvas.width = size * 2;
  canvas.height = height * 2;
  ctx.scale(2, 2);
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, size, height);
  paint();
  return canvas;
}

export function BillActions({
  bill: b,
  en,
  settings,
}: {
  bill: Bill;
  en: boolean;
  settings?: CenterSettings;
}) {
  const [width, choose] = React.useState('A4');
  const [image, set] = React.useState<HTMLCanvasElement>();
  const [error, warn] = React.useState('');
  const [printing, print] = React.useState(false);
  const due = b.total - b.paid;
  const upi =
    !b.voided && due > 0 && settings?.isUpiConfigured
      ? buildDynamicUpiUri({
          upiId: settings.upiId,
          payeeName: settings.payeeName,
          amountInr: due,
          orderNumber: b.id,
        })
      : '';
  const signature = JSON.stringify([b, en, width, upi]);
  React.useEffect(() => {
    let ignore = false;
    set(undefined);
    receipt(b, en, width, upi)
      .then((c) => {
        if (!ignore) set(c);
      })
      .catch(() => warn('Check invoice and retry.'));
    return () => {
      ignore = true;
    };
  }, [signature]);
  React.useEffect(() => {
    if (!printing) return;
    const reset = () => print(false);
    window.addEventListener('afterprint', reset);
    const timer = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', reset);
    };
  }, [printing]);
  const name = b.id + '.pdf';
  const text = encodeURIComponent(
    centre.businessName +
      ' · ' +
      title(b, en) +
      ' ' +
      b.id +
      ' · ' +
      money(b.total) +
      ' ' +
      verifyLink(b),
  );
  async function save(share: boolean) {
    if (!image) return;
    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      const png = await pdf.embedPng(image.toDataURL());
      const w = width === 'A4' ? 595.28 : (Number(width) * 72) / 25.4;
      const h = width === 'A4' ? 841.89 : (w * png.height) / png.width;
      const scale = Math.min(w / png.width, h / png.height);
      pdf.addPage([w, h]).drawImage(png, {
        x: (w - png.width * scale) / 2,
        y: h - png.height * scale,
        width: png.width * scale,
        height: png.height * scale,
      });
      const file = new File([new Uint8Array(await pdf.save())], name, { type: 'application/pdf' });
      if (share && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file], title: name });
      else {
        download(file, name);
        if (share)
          warn(
            en ? 'PDF saved. Attach it in WhatsApp or email.' : 'PDF सेव हुई। WhatsApp या ईमेल में भेजें।',
          );
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') warn('Use Print / Save as PDF');
    }
  }
  const src = React.useMemo(() => image?.toDataURL(), [image]);
  return (
    <div className="biz invoice">
      <div className="biz-row">
        <h3>
          {title(b, en)} · {money(b.total)}
        </h3>
        <select aria-label="Print size" value={width} onChange={(e) => choose(e.target.value)}>
          <option>A4</option>
          <option value="80">80 mm</option>
          <option value="58">58 mm</option>
        </select>
      </div>
      <div className="biz-actions">
        <button type="button" className="primary" disabled={!image} onClick={() => save(false)}>
          ↓ {en ? 'Download PDF' : 'PDF डाउनलोड'}
        </button>
        <button type="button" disabled={!image} onClick={() => print(true)}>
          {en ? 'Print' : 'प्रिंट'}
        </button>
        <button type="button" disabled={!image} onClick={() => save(true)}>
          {en ? 'Share PDF' : 'PDF शेयर'}
        </button>
        <a href={'https://wa.me/?text=' + text} target="_blank" rel="noreferrer">
          WhatsApp ↗
        </a>
        <a href={'mailto:?subject=' + encodeURIComponent(b.id) + '&body=' + text}>Email</a>
        {upi && <a href={upi}>UPI · {money(due)}</a>}
      </div>
      {error && <p role="status">{error}</p>}
      {src && (
        <details open={!b.online}>
          <summary>{en ? 'Preview invoice' : 'बिल देखें'}</summary>
          <img className="biz-preview" alt={title(b, en) + ' ' + b.id} src={src} />
        </details>
      )}
      {printing &&
        src &&
        createPortal(
          <div className="print-order" style={{ padding: 0 }}>
            <style>{'@page{margin:0;' + (width === 'A4' ? 'size:A4' : '') + '}'}</style>
            <img
              src={src}
              alt={b.id}
              style={{
                width: width === 'A4' ? '210mm' : width + 'mm',
                maxWidth: '100%',
                maxHeight: width === 'A4' ? '296mm' : 'none',
                objectFit: 'contain',
                objectPosition: 'top',
              }}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}

export function OrderBill({ order, en }: { order: ServiceOrder; en: boolean }) {
  const [details, set] = React.useState<Parameters<typeof onlineBill>[2] & { id: string }>();
  const [error, warn] = React.useState('');
  const [n, retry] = React.useReducer((v) => v + 1, 0);
  React.useEffect(() => {
    let stop = false;
    set(undefined);
    warn('');
    business<NonNullable<typeof details>>('invoice', { id: order.id })
      .then((data) => {
        if (!stop) set({ ...data, id: order.id });
      })
      .catch(() => {
        if (!stop)
          warn(
            en
              ? 'Verification QR unavailable. Showing the recorded order total.'
              : 'QR उपलब्ध नहीं है। ऑर्डर का दर्ज कुल शुल्क दिखाया गया है।',
          );
      });
    return () => {
      stop = true;
    };
  }, [order.id, order.status, order.paymentStatus, order.priceInr, n, en]);
  return (
    <section className="biz panel">
      {error && (
        <p>
          {error}{' '}
          <button type="button" onClick={retry}>
            Retry
          </button>
        </p>
      )}
      {!error && details?.id !== order.id ? (
        <p>{en ? 'Preparing invoice…' : 'बिल तैयार हो रहा है…'}</p>
      ) : (
        <BillActions
          key={order.id}
          bill={onlineBill(order, en, details?.id === order.id ? details : undefined)}
          en={en}
        />
      )}
    </section>
  );
}

export function VerifyInvoice({token}:{token:string}) {
  return <InvoiceSession key={token} token={token}/>;
}
function InvoiceSession({ token }: { token: string }) {
  const [result, set] = React.useState<{
    id: string;
    total: number;
    paid: number;
    date: string;
    voided: boolean;
    wa?: boolean;
    created?: number;
    checking?: boolean;
    retry?: boolean;
    settings?: Pick<CenterSettings, 'upiId' | 'payeeName' | 'isUpiConfigured'>;
  }>();
  const [utr, setUtr] = React.useState('');
  const [copied, copy] = React.useState(false);
  const [failed, fail] = React.useState(false);
  const [checkingLive,checkLive]=React.useState(true);
  const config = result?.settings;
  const payable = !!(
    result &&
    result.wa && !checkingLive && !failed &&
    !result.voided &&
    !result.paid &&
    !result.checking &&
    config?.isUpiConfigured &&
    result.total > 0
  );
  const link =
    payable && config && result
      ? buildDynamicUpiUri({
          upiId: config.upiId,
          payeeName: config.payeeName,
          amountInr: result.total,
          orderNumber: result.id,
        })
      : '';
  const message = 'UTR ' + result?.id + ' ' + utr;
  const [locked, lock] = React.useState(false);
  React.useEffect(() => {
    let active=true, sequence=0;
    async function refresh(){
      const request=++sequence;
      checkLive(true);
      try {
        const data=await business<NonNullable<typeof result>>('verify',{token});
        if(active && request===sequence){ set(data); fail(false); }
      } catch {
        if(active && request===sequence){fail(true); set(undefined);lock(true);}
      } finally {
        if(active && request===sequence)checkLive(false);
      }
    }
    const visible=()=>{if(document.visibilityState==='visible')void refresh()};
    void refresh();
    document.addEventListener('visibilitychange',visible);
    return ()=>{active=false;document.removeEventListener('visibilitychange',visible)};
  }, [token]);
  if(checkingLive) return <main className="biz panel verify-bill"><p role="status">Checking invoice… · बिल जाँच रहे हैं…</p></main>;
  if(failed) return <main className="biz panel verify-bill"><p role="alert">Cannot verify bill. Do not pay again. · बिल की पुष्टि नहीं हुई। दोबारा भुगतान न करें।</p><button onClick={()=>location.reload()}>Retry · फिर कोशिश करें</button></main>;
  if (result?.wa) {
    const paid = result.total > 0 && result.total === result.paid;
    const status = result.voided
      ? 'Cancelled · भुगतान न करें'
      : paid
        ? 'Payment verified · भुगतान मिला'
        : result.checking
          ? 'Checking payment · दोबारा भुगतान न करें'
          : result.retry
            ? 'Payment not verified · पहले मदद लें'
            : 'Payment pending · भुगतान बाकी';
    return (
      <main className="biz panel verify-bill wa-bill">
        <header>
          <span>ADITYA ONLINE CENTRE</span>
          <h1>{money(result.total)}</h1>
          <strong>{status}</strong>
          <p>
            {result.id} · {result.date}
          </p>
        </header>
        {link && config ? (
          <section>
            <p>
              {config.payeeName} · {config.upiId}
            </p>
            <p>अगर पैसे कट गए हैं तो दोबारा भुगतान न करें। बैंक रेफरेंस भेजें।</p>
            {!locked && !result.retry && (
              <a className="pay-now" onClick={() => lock(true)} href={link}>
                Pay {money(result.total)} using UPI ↗
              </a>
            )}
            {(locked || result.retry) && (
              <details>
                <summary>Payment failed? • Retry</summary>
                <p>पहले बैंक में जाँचें कि पैसे नहीं कटे हैं।</p>
                <a className="pay-now" href={link}>
                  Retry {money(result.total)}
                </a>
              </details>
            )}
            <label>
              Already paid? • 12 अंकों का UPI बैंक रेफरेंस
              <input
                value={utr}
                maxLength={12}
                autoComplete="off"
                inputMode="numeric"
                onChange={(e) => {
                  setUtr(e.target.value.replace(/[^0-9]/g, ''));
                  copy(false);
                }}
                placeholder="UTR / RRN"
              />
            </label>
            <p>नीचे का मैसेज कॉपी करके उसी WhatsApp चैट में भेजें। OTP या PIN कभी न भेजें।</p>
            {utr.length === 12 && (
              <>
                <code>{message}</code>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(message);
                      copy(true);
                    } catch {
                      copy(false);
                    }
                  }}
                >
                  {copied ? 'Copied • WhatsApp में भेजें' : 'Copy for WhatsApp'}
                </button>
              </>
            )}
          </section>
        ) : (
          !paid &&
          !result.voided &&
          !result.checking && <p>UPI unavailable • WhatsApp पर Help लिखें।</p>
        )}
        <button type="button" onClick={() => location.reload()}>
          Refresh status
        </button>
        <BillActions
          en
          bill={{
            id: result.id,
            created: result.created!,
            customer: 'WhatsApp order',
            phone: '',
            items: [
              { name: 'Digital service assistance', qty: 1, rate: result.total, government: false },
            ],
            discount: 0,
            paid: result.paid,
            total: result.total,
            voided: result.voided,
            payments: [],
            online: true,
            token,
          }}
        />
        <a href="/">Aditya Online Centre →</a>
      </main>
    );
  }
  return (
    <main className="biz panel verify-bill">
      <h1>Aditya Online Centre</h1>
      {result ? (
        <>
          <h2>{result.voided ? 'Cancelled · रद्द' : 'Invoice found · बिल मिला'}</h2>
          <p>
            {result.id} · {result.date}
          </p>
          <h3>Total · कुल {money(result.total)}</h3>
          {!result.voided && <p>Verified payments · सत्यापित भुगतान {money(result.paid)}</p>}
        </>
      ) : (
        <p>{failed ? 'Could not verify this invoice. सेंटर से संपर्क करें।' : 'Checking invoice…'}</p>
      )}
      <a href="/">Home →</a>
    </main>
  );
}
