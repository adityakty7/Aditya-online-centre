import { site, tr } from './_guide.js';
export const payable = (o) =>
  ['Unpaid', 'Rejected'].includes(o.paymentStatus) &&
  o.priceInr > 0 &&
  ['Submitted', 'Under Review', 'Awaiting Payment'].includes(o.status);
export function paymentConfig(config) {
  const upiId = String(config?.upiId || '').trim();
  if (config?.isUpiConfigured === true && /^[a-z0-9._-]+@[a-z0-9.-]+$/i.test(upiId))
    return {
      upiId,
      payeeName: String(config.payeeName || 'Aditya Online Centre').slice(0, 80),
      isUpiConfigured: true,
    };
  return null;
}
export function statusCard(ref, o, s = {}) {
  const t = (...v) => tr(s, ...v);
  const stages = {
    Submitted: t(
      'Order received • Review pending',
      'ऑर्डर मिला • जाँच बाकी',
      'Order mila • Review baaki hai',
    ),
    'Under Review': t('Under Review', 'जाँच जारी', 'Under Review · Jaach jaari hai'),
    'Payment Verification': t('Checking payment', 'भुगतान की जाँच', 'Payment check ho raha hai'),
    'Awaiting Payment': t('Awaiting payment', 'भुगतान बाकी', 'Payment baaki hai'),
    'Needs Customer Information': t(
      'More details needed • Contact Aditya',
      'और जानकारी चाहिए • आदित्य से बात करें',
      'Aur details chahiye • Aditya se baat karein',
    ),
    'In Progress': t('In progress', 'काम जारी', 'Kaam jaari hai'),
    Completed: t('Completed', 'काम पूरा', 'Kaam poora'),
    Delivered: t('Delivered', 'भेज दिया गया', 'Deliver ho gaya'),
    Cancelled: t('Cancelled • Do not pay', 'रद्द • भुगतान न करें', 'Cancel hua • Payment na karein'),
  };
  const pay =
    o.paymentStatus === 'Verified'
      ? t('✅ Paid', '✅ भुगतान मिला', '✅ Payment mil gaya')
      : o.paymentStatus === 'Pending Verification'
        ? t(
            '🕒 Checking • Do not pay again',
            '🕒 जाँच जारी • फिर भुगतान न करें',
            '🕒 Verification jaari hai • Dobara pay na karein',
          )
        : o.paymentStatus === 'Rejected'
          ? t(
              '⚠️ Payment not verified • Check with support',
              '⚠️ पुष्टि नहीं हुई • मदद लें',
              '⚠️ Payment verify nahi hua • Help lein',
            )
          : t('🟠 Payment pending', '🟠 भुगतान बाकी', '🟠 Payment pending');
  return [
    '*' + ref + '*',
    s.lang === 'hi' ? o.serviceTitleHi || o.serviceTitleEn : o.serviceTitleEn,
    '📦 ' + (stages[o.status] || o.status),
    o.priceInr > 0
      ? '₹' +
        o.priceInr +
        ' · ' +
        (o.status === 'Cancelled' && o.paymentStatus !== 'Verified' ? '—' : pay)
      : '',
    o.status === 'Submitted' &&
      t(
        'This is a centre request. No government filing is confirmed.',
        'यह सेंटर की रसीद है। सरकारी आवेदन की पुष्टि नहीं है।',
        'Ye centre ka order hai. Sarkari form submit hone ki pushti baaki hai.',
      ),
  ]
    .filter(Boolean)
    .join('\n');
}
export async function billCard(store, ref, o, s) {
  const t = (...a) => tr(s, ...a),
    url = site + '/#bill=' + (await store.invoice(ref, o.customerId));
  const cta =
    payable(o) && o.paymentStatus !== 'Rejected'
      ? t('Pay', 'भुगतान', 'Pay') + ' ₹' + o.priceInr
      : o.paymentStatus === 'Verified'
        ? t('View receipt', 'रसीद देखें', 'Receipt dekhein')
        : t('View invoice', 'बिल देखें', 'Bill dekhein');
  return {
    kind: 'url',
    url,
    cta,
    body: statusCard(ref, o, s),
    text: statusCard(ref, o, s) + '\n' + cta + ' → ' + url,
  };
}
