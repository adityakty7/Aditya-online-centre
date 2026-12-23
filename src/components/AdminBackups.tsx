import { DriveVault } from './DriveVault';
import React from 'react';
import { business } from '../utils/business';
import { auth, googleProvider } from '../firebase';
import { reauthenticateWithPopup } from 'firebase/auth';
export function AdminBackups({ en }: { en: boolean }) {
  const [busy, set] = React.useState(false),
    [message, show] = React.useState(''),
    [allow, enable] = React.useState(false);
  async function load(create: boolean) {
    if (
      create &&
      !confirm(
        en
          ? 'Enable daily Firestore backups for 7 days? Google Cloud storage charges may apply. Deleted records may remain in the backup until expiry.'
          : '7 दिन के लिए रोज़ बैकअप रखें? Google Cloud का शुल्क लग सकता है। हटाए गए रिकॉर्ड भी बैकअप की अवधि तक रह सकते हैं।',
      )
    )
      return;
    set(true);
    try {
      if (create) {
        if (!auth.currentUser) throw Error('Sign in again');
        await reauthenticateWithPopup(auth.currentUser, googleProvider);
        await auth.currentUser.getIdToken(true);
      }
      const result = await business<{ daily: boolean; days: number }>('backups', {
        enable: create,
      });
      enable(!result.daily);
      show(
        result.daily
          ? (en ? 'Daily schedule · retention ' : 'रोज़ बैकअप · अवधि ') +
              result.days +
              (en ? ' days' : ' दिन')
          : en
            ? 'No daily schedule.'
            : 'दैनिक बैकअप चालू नहीं है।',
      );
    } catch (e) {
      show((e as Error).message);
    } finally {
      set(false);
    }
  }
  return (
    <>
      <DriveVault en={en} />
      <section className="case-panel">
        <h3>{en ? 'Google Cloud backups (Blaze)' : 'Google Cloud बैकअप (Blaze)'}</h3>
        <p>
          {en
            ? 'Includes orders, billing and documents stored in Firestore. Firebase Storage and Auth are separate. Verify successful backups in Google Cloud.'
            : 'ऑर्डर, बिल और Firestore में रखी फ़ाइलें शामिल हैं। Storage और Auth अलग हैं। Google Cloud में बैकअप की पुष्टि करें।'}
        </p>
        <button type="button" disabled={busy} onClick={() => load(false)}>
          {en ? 'Check schedule' : 'शेड्यूल जाँचें'}
        </button>
        {allow && (
          <button type="button" disabled={busy} onClick={() => load(true)}>
            {en ? 'Enable daily · 7 days' : 'रोज़ सक्रिय करें · 7 दिन'}
          </button>
        )}
        <p role="status">{message}</p>
      </section>
    </>
  );
}
