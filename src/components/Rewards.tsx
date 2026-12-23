import React from 'react';
import { business, referralCode, Wallet, Offer, money, date } from '../utils/business';
import { generateQrMatrix } from '../utils/rules';
export function Qr({ value, label }: { value: string; label: string }) {
  const matrix = React.useMemo(() => generateQrMatrix(value), [value]);
  return (
    <svg
      width="160"
      height="160"
      aria-label={label}
      role="img"
      viewBox={'-4 -4 ' + (matrix.length + 8) + ' ' + (matrix.length + 8)}
      style={{ background: 'white', maxWidth: '100%' }}
      shapeRendering="crispEdges"
    >
      {matrix.map((row, i) =>
        row.map((v, j) => v && <rect key={i + '-' + j} x={j} y={i} width={1} height={1} fill="black" />),
      )}
    </svg>
  );
}
function useBalance(code = '') {
  const [result, set] = React.useState<{ data?: Wallet; error?: string }>({});
  const [n, retry] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => {
    let ignore = false;
    set({});
    const t = setTimeout(
      () =>
        business<Wallet>('wallet', { code })
          .then((data) => {
            if (!ignore) set({ data });
          })
          .catch((e) => {
            if (!ignore) set({ error: e.message });
          }),
      150,
    );
    return () => {
      clearTimeout(t);
      ignore = true;
    };
  }, [n, code]);
  return { ...result, retry };
}
export function Rewards({ en }: { en: boolean }) {
  const { data: w, error, retry } = useBalance();
  const [copied, set] = React.useState('');
  if (!w)
    return (
      <div className="biz">
        {error
          ? en
            ? 'Rewards temporarily unavailable.'
            : 'रिवॉर्ड अभी उपलब्ध नहीं हैं।'
          : en
            ? 'Checking rewards…'
            : 'रिवॉर्ड देख रहे हैं…'}{' '}
        {error && (
          <button type="button" onClick={retry}>
            Retry
          </button>
        )}
      </div>
    );
  if (!w.config.enabled && !w.events.length) return <p role="status">{en ? 'Referrals are currently unavailable.' : 'रेफ़रल अभी उपलब्ध नहीं है।'}</p>;
  const url = location.origin + '/?ref=' + w.code;
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      set(en ? 'Copied' : 'कॉपी हुआ');
    } catch {
      set(value);
    }
  };
  return (
    <section className="biz panel">
      <div className="biz-row">
        <h2>{en ? 'Refer & earn' : 'दोस्त को बुलाएँ'}</h2>
        <button type="button" onClick={retry}>
          {en ? 'Refresh' : 'रीफ्रेश'}
        </button>
      </div>
      <div className="biz-grid">
        <div>
          <small>{en ? 'Service credit' : 'सेवा क्रेडिट'}</small>
          <h2>{money(w.balance)}</h2>
          <p>
            {w.events.filter((e) => e.state === 'Earned').length}{' '}
            {en ? 'successful referrals' : 'सफल रेफ़रल'} ·{' '}
            {w.events.filter((e) => e.state === 'Pending').length} {en ? 'pending' : 'लंबित'}
          </p>
          <p>{en?'Reserved':'आरक्षित'} · {money(w.events.filter(e=>e.state==='Reserved').reduce((n,e)=>n-e.amount,0))} · {en?'Expired':'समाप्त'} · {money(w.expired||0)}</p>
          {w.nextExpiry > 0 && (
            <p>
              {en ? 'Next expiry' : 'अगली समाप्ति'} · {date(w.nextExpiry)}
            </p>
          )}
          {w.debt > 0 && (
            <p>
              {en ? 'Reversed credit to offset' : 'वापस लिए गए क्रेडिट का समायोजन'} · {money(w.debt)}
            </p>
          )}
          {w.config.enabled ? (
            <>
              <p>
                {en
                  ? 'Share your link. Your friend saves ' +
                    money(w.config.discount) +
                    ' on a first centre fee of ' +
                    money(w.config.minimum) +
                    ' or more. Earn ' +
                    money(w.config.reward) +
                    ' after verified payment and completion.'
                  : 'लिंक भेजें। पहले ऑर्डर पर कम से कम ' +
                    money(w.config.minimum) +
                    ' केंद्र शुल्क होने पर दोस्त को ' +
                    money(w.config.discount) +
                    ' की छूट। भुगतान की पुष्टि और काम पूरा होने पर आपको ' +
                    money(w.config.reward) +
                    ' मिलेंगे।'}
              </p>
              <p>
                {en
                  ? 'Valid 90 days · up to 20% of centre fees · no cash withdrawal.'
                  : '90 दिन मान्य · केंद्र शुल्क का 20% तक · नकद निकासी नहीं।'}
              </p>
              <div className="biz-actions">
                <button type="button" onClick={() => copy(w.code)}>
                  {w.code} ⧉
                </button>
                <button type="button" onClick={() => copy(url)}>
                  {en ? 'Copy link' : 'लिंक कॉपी करें'}
                </button>
                <a
                  href={'https://wa.me/?text=' + encodeURIComponent('Aditya Online Centre · ' + url)}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp ↗
                </a>
              </div>
              <output>{copied}</output>
            </>
          ) : (
            <p>{en ? 'Program paused' : 'रेफ़रल अभी रुका है'}</p>
          )}
        </div>
        {w.config.enabled && <Qr value={url} label="Referral link" />}
      </div>
      <details>
        <summary>{en ? 'Reward history' : 'रिवॉर्ड इतिहास'}</summary>
        {w.events.map((e, i) => (
          <p key={i}>
            {date(e.at)} · {e.state} · {money(e.amount)}
          </p>
        ))}
      </details>
    </section>
  );
}

export function CheckoutOffer({
  price,
  first,
  en,
  onChange,
  disabled,
  onPending,
}: {
  onPending?: (pending: boolean) => void;
  price: number;
  first: boolean;
  en: boolean;
  onChange: (value: Offer | undefined) => void;
  disabled: boolean;
}) {
  const [code, set] = React.useState(() => (first ? referralCode() : ''));
  const [redeem, select] = React.useState(false);
  const validCode = /^AOC[A-F0-9]{10}$/.test(code);
  const { data: w, error, retry } = useBalance(validCode ? code : '');
  const balanceOff = w?.config.enabled ? Math.min(Math.floor(price / 5), w.balance) : 0;
  const invite = !!(first && validCode && w?.valid && w.config.enabled && price >= w.config.minimum);
  const off = invite ? w!.config.discount : redeem ? balanceOff : 0;
  React.useEffect(() => {
    onChange(off ? { price, off, code: invite ? code : undefined } : undefined);
    return () => onChange(undefined);
  }, [off, price, code, invite, onChange]);
  React.useEffect(() => {
    onPending?.(!!code && !w && !error);
    return () => onPending?.(false);
  }, [code, w, error, onPending]);
  if (!first && !balanceOff) return null;
  if (!w)
    return (
      <div className="biz">
        {error ? (
          code ? (
            <>
              <span>{error}</span>
              <button type="button" onClick={retry}>
                Retry
              </button>
            </>
          ) : null
        ) : en ? (
          'Checking offers…'
        ) : (
          'ऑफ़र देख रहे हैं…'
        )}
      </div>
    );
  if (!w.config.enabled) return null;
  return (
    <div className="biz panel">
      {first && (
        <label>
          {en ? 'Referral code (optional)' : 'रेफ़रल कोड (वैकल्पिक)'}
          <input
            disabled={disabled}
            value={code}
            maxLength={13}
            placeholder="AOC…"
            onChange={(e) => {
              set(e.target.value.toUpperCase().trim());
              select(false);
            }}
          />
        </label>
      )}
      {code && !invite && (
        <p>
          {!w.valid
            ? en
              ? 'Code not valid for this account'
              : 'इस खाते पर कोड मान्य नहीं है'
            : (en ? 'Minimum centre fee ' : 'न्यूनतम केंद्र शुल्क ') + money(w.config.minimum)}
        </p>
      )}
      {!invite && balanceOff > 0 && (
        <label>
          <input
            type="checkbox"
            disabled={disabled}
            checked={redeem}
            onChange={(e) => select(e.target.checked)}
          />{' '}
          {en ? 'Use wallet credit' : 'क्रेडिट इस्तेमाल करें'} {money(balanceOff)}
        </label>
      )}
      {off > 0 && (
        <strong>
          {en ? 'After discount' : 'छूट के बाद'} · {money(price - off)} (−{money(off)})
        </strong>
      )}
    </div>
  );
}
