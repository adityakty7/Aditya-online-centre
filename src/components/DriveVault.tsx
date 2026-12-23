/// <reference types="vite/client" />
import React from 'react';
import { reauthenticateWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import checker from '../../backup/verify.html?raw';
import script from '../../backup/Code.gs?raw';
import manifest from '../../backup/appsscript.json?raw';

type State = {
  paired: boolean;
  files: boolean;
  started: number;
  failed: number;
  last?: { time: number; records: number; files: number; recordsHash: string; filesHash?: string };
};
const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const base64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function request(action: string, data = {}): Promise<State> {
  const owner = auth.currentUser;
  if (!owner) throw Error();
  if (action !== 'status') await reauthenticateWithPopup(owner, googleProvider);
  const token = await owner.getIdToken(action !== 'status');
  const response = await fetch('/api/vault', {
    method: 'POST',
    cache: 'no-store',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  });
  if (!response.ok || owner !== auth.currentUser) throw Error();
  return response.json();
}
function save(file: string, content: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([content], {
      type: file.endsWith('.html')
        ? 'text/html'
        : file.endsWith('.json')
          ? 'application/json'
          : 'text/plain',
    }),
  );
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function DriveVault({ en }: { en: boolean }) {
  const [state, update] = React.useState<State>();
  const [busy, setBusy] = React.useState(false),
    [msg, show] = React.useState('');
  const [files, include] = React.useState(false),
    [code, setCode] = React.useState('');
  const [setup, setSetup] = React.useState<{
    key: string;
    checksum: string;
    pair: string;
    hash: string;
  }>();
  const [verified, verify] = React.useState(false);
  const t = (a: string, b: string) => (en ? a : b);
  async function run(job: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    show('');
    try {
      await job();
    } catch {
      show(
        t(
          'Could not complete this step. Check your account, file and connection.',
          'काम पूरा नहीं हुआ। खाता, फ़ाइल और इंटरनेट जाँचें।',
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function prepare() {
    const keys = await crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 3072,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['encrypt', 'decrypt'],
    );
    const key = base64(await crypto.subtle.exportKey('spki', keys.publicKey));
    const file = JSON.stringify({
      version: 1,
      privateKey: base64(await crypto.subtle.exportKey('pkcs8', keys.privateKey)),
    });
    const pair = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const hash = async (s: string) =>
      hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
    setSetup({ key, checksum: await hash(file), pair, hash: await hash(pair) });
    verify(false);
    save('AOC-recovery-' + new Date().toISOString().slice(0, 10) + '.json', file);
  }
  const last = state?.last;
  return (
    <section className="case-panel space-y-2" style={{ overflowWrap: 'anywhere' }}>
      <h3 className="font-bold text-base">{t('Encrypted Drive backup', 'सुरक्षित Drive बैकअप')}</h3>
      <p>
        {t(
          'Daily at 2–3 AM IST after Google setup. Seven days of records and up to four weekly copies. Reads use your Firestore quota.',
          'Google सेटअप के बाद रोज़ रात 2–3 बजे। सात दिन के रिकॉर्ड और चार साप्ताहिक कॉपी तक। Firestore का रीड कोटा लगेगा।',
        )}
      </p>
      <button type="button" onClick={() => save('AOC-verify.html', checker)}>
        {t('Download offline checker', 'ऑफ़लाइन जाँच डाउनलोड करें')}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => run(async () => update(await request('status')))}
      >
        {t('Check backup / set up', 'बैकअप जाँचें / सेटअप करें')}
      </button>
      {state && (
        <>
          <p role="status">
            {!state.paired
              ? t('Not paired', 'कनेक्ट नहीं है')
              : state.failed
                ? t('Last run failed', 'पिछला प्रयास विफल')
                : state.started > (last?.time || 0)
                  ? t('Started, completion unconfirmed', 'शुरू हुआ, पूरा होने की पुष्टि बाकी')
                  : !last
                    ? t('Paired. Waiting for first Drive copy.', 'कनेक्ट है। पहली Drive कॉपी बाकी है।')
                    : Date.now() - last.time > 36 * 3600000
                      ? t('Backup overdue', 'बैकअप देर से है')
                      : t('Drive checksum confirmed by script', 'स्क्रिप्ट से Drive की जाँच हुई')}
          </p>
          {last && (
            <details>
              <summary>
                {new Date(last.time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST ·{' '}
                {last.records} {t('records', 'रिकॉर्ड')} · {last.files} {t('files', 'फ़ाइलें')}
              </summary>
              <p>
                {t(
                  'Recovery check still required. Compare final hashes offline.',
                  'रिकवरी जाँच बाकी है। अंतिम हैश ऑफ़लाइन मिलाएँ।',
                )}
              </p>
              <code>{last.recordsHash}</code>
              <br />
              <code>{last.filesHash}</code>
            </details>
          )}
          {!state.paired ? (
            <>
              <p>
                {t(
                  'Keep the recovery file offline, separate from Drive. Never share it. Without it the data cannot be restored.',
                  'रिकवरी फ़ाइल Drive से अलग ऑफ़लाइन संभालकर रखें। किसी को न भेजें। इसके बिना डेटा वापस नहीं मिलेगा।',
                )}
              </p>
              <button type="button" disabled={busy} onClick={() => run(prepare)}>
                {t('1. Download new recovery key', '1. नई रिकवरी कुंजी डाउनलोड करें')}
              </button>
              {setup && (
                <>
                  <label>
                    {t(
                      '2. Select the downloaded key to check it on this device only.',
                      '2. इसी डिवाइस पर जाँच के लिए डाउनलोड की गई फ़ाइल चुनें।',
                    )}
                    <input
                      type="file"
                      accept=".json"
                      key={setup.hash}
                      disabled={busy}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        verify(false);
                        if (f)
                          void run(async () => {
                            if (
                              f.size > 8192 ||
                              hex(await crypto.subtle.digest('SHA-256', await f.arrayBuffer())) !==
                                setup.checksum
                            )
                              throw Error();
                            verify(true);
                          });
                      }}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      style={{ width: 'auto' }}
                      checked={files}
                      onChange={(e) => include(e.target.checked)}
                    />
                    {t(
                      'Also back up private order files and receipts separately for 7 days. Check customer permissions first.',
                      'अनुमति जाँचकर निजी ऑर्डर फ़ाइलों और रसीदों की अलग 7 दिन की कॉपी भी बनाएँ।',
                    )}
                  </label>
                  <button
                    type="button"
                    disabled={!verified || busy}
                    onClick={() =>
                      run(async () => {
                        const result = await request('pair', {
                          key: setup.key,
                          hash: setup.hash,
                          files,
                        });
                        update(result);
                        setCode(script.replace('__PAIR__', setup.pair));
                        setSetup(undefined);
                      })
                    }
                  >
                    {t('3. Confirm with Google and pair', '3. Google से पुष्टि और कनेक्ट करें')}
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <p>
                {t(
                  'The script can only pull encrypted copies. Never share the script. Run install from the owner account.',
                  'निजी स्क्रिप्ट केवल एन्क्रिप्टेड कॉपी ले सकती है। शेयर न करें। मालिक के खाते से install चलाएँ।',
                )}
              </p>
              <p>
                {state.files
                  ? t('Order file backup selected', 'ऑर्डर फ़ाइल बैकअप चुना है')
                  : t('Order files excluded', 'ऑर्डर फ़ाइलें शामिल नहीं हैं')}
              </p>
              {code && (
                <>
                  <p>
                    {t(
                      'Keep this page open. Save your private script now. Never share it or the recovery file.',
                      'पेज खुला रखें। अपनी निजी स्क्रिप्ट अभी सहेजें। स्क्रिप्ट या रिकवरी फ़ाइल न भेजें।',
                    )}
                  </p>
                  {[
                    [manifest, 'appsscript.json'],
                    [code, 'Code.gs'],
                  ].map(([content, name]) => (
                    <div key={name}>
                      <button
                        type="button"
                        onClick={() =>
                          run(async () => {
                            await navigator.clipboard.writeText(content);
                            show(name + ' ✓');
                          })
                        }
                      >
                        {t('Copy', 'कॉपी करें')} {name}
                      </button>
                      <button type="button" onClick={() => save(name + '.txt', content)}>
                        {t('Download', 'डाउनलोड')} {name}
                      </button>
                    </div>
                  ))}
                  <p>
                    {t(
                      'In a private Apps Script project enable the manifest in Settings. Replace both files, save and run install once. Allow the requested access.',
                      'निजी Apps Script प्रोजेक्ट की Settings में manifest दिखाएँ। दोनों फ़ाइलें बदलकर सहेजें और install एक बार चलाएँ। Google अनुमति दें।',
                    )}
                  </p>
                </>
              )}
              <a
                className="underline"
                href={
                  code
                    ? 'https://script.google.com/home/projects/create'
                    : 'https://script.google.com/home'
                }
                target="_blank"
                rel="noreferrer"
              >
                {t(
                  'Open Apps Script · run backupNow manually',
                  'Apps Script खोलें · अभी बैकअप के लिए backupNow चलाएँ',
                )}
              </a>
              <p>
                {t(
                  'If you lost the script, stop the old timer and pair again. Keep all older recovery keys.',
                  'स्क्रिप्ट खो जाए तो पुराना टाइमर हटाकर फिर कनेक्ट करें। पुरानी कुंजियाँ सहेजकर रखें।',
                )}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        'Stop new exports? Existing files remain. Also run removeTimer in Apps Script.',
                        'नया बैकअप रोकें? पुरानी फ़ाइलें रहेंगी। Apps Script में removeTimer भी चलाएँ।',
                      ),
                    )
                  )
                    void run(async () => {
                      update(await request('disable'));
                      setCode('');
                      verify(false);
                    });
                }}
              >
                {t('Disconnect', 'कनेक्शन हटाएँ')}
              </button>
            </>
          )}
        </>
      )}
      {busy && <p role="status">{t('Working…', 'कृपया प्रतीक्षा करें…')}</p>}
      {msg && <p role="status">{msg}</p>}
    </section>
  );
}
