import { topics } from '../src/utils/topics.js';
import { validName } from '../src/utils/waOrder.js';
import {
  handleCustomer,
  menuListMessage,
  categoryServicesMessage,
  priceLabel,
  serviceRow,
  pickService,
} from './_botcore.js';
import { needsQuote, publicService } from './_pricing.js';
import { randomUUID } from 'node:crypto';
import { site, tr, guide, name, serviceInfo, docsFor, polish, artFor, short } from './_guide.js';
import { billCard, statusCard } from './_waPay.js';
export { site, statusCard };
const txt = (text) => ({ kind: 'text', text });
const buttons = (text, ...items) => ({
  kind: 'buttons',
  text: text.slice(0, 1024),
  buttons: items.map(([id, title]) => ({ id, title: title.slice(0, 20) })),
});
const result = (...replies) => ({ replies, operatorNotices: [] });
const title = (s, item) => (s.lang === 'hi' ? item.titleHi : item.titleEn);
const langMenu = () =>
  buttons(
    'AOC Saathi · अपनी भाषा चुनें',
    ['en', 'English'],
    ['hi_lang', 'हिन्दी'],
    ['mix', 'Hinglish'],
  );
const clean = (v) =>
  v
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\d]+/gu, ' ')
    .trim();
export function find(query, services) {
  const words = new Set(clean(query.replace(/paisa nahi aaya|पैसा नहीं आया/gi, 'status')).split(' '));
  const has = (t) =>
    clean(t)
      .split(' ')
      .some((w) => words.has(w));
  const topic = topics.find(([keys]) => has(keys));
  if (topic) {
    const options = topic[1],
      hit = options.find(([, terms]) => terms && has(terms));
    const ids = new Set((hit ? [hit] : options).map(([id]) => 'srv-' + id));
    return services.filter((x) => ids.has(x.id));
  }
  return services.filter((x) =>
    [x.titleEn, x.titleHi].some(
      (t) =>
        t &&
        clean(t)
          .split(' ')
          .some(
            (w) =>
              w.length >= 4 &&
              words.has(w) &&
              ![
                'certificate',
                'service',
                'assistance',
                'support',
                'card',
                'form',
                'application',
              ].includes(w),
          ),
    ),
  );
}
const privateText = (t) => /@|(?:\d[ .-]*){4}|\b(otp|password|pin|cvv)\b|ओटीपी|पासवर्ड/iu.test(t);
const quote = (x) => needsQuote(x.id) || publicService(x).priceInr !== x.priceInr;
function prompt(s, item) {
  const t = (...a) => tr(s, ...a),
    docs = docsFor(item),
    n = s.docsReceived || 0,
    required = docs.filter((d) => d.required).length;
  const slot = s.replaceSlot ?? n,
    next = docs[slot],
    ready = n >= required && s.replaceSlot == null;
  const lines = ['*' + title(s, item) + '* · ' + priceLabel(item)];
  if (required)
    lines.push(
      '📂 ' +
        Math.min(n, required) +
        '/' +
        required +
        ' ' +
        t('required files received', 'ज़रूरी फाइलें मिलीं', 'zaroori files mili'),
    );
  if (ready)
    lines.push(
      t(
        'Review before placing your order. Files still need checking.',
        'ऑर्डर से पहले सूची देखें। जाँच अभी बाकी है।',
        'Order se pehle list dekhein. Files ki jaanch baaki hai.',
      ),
    );
  for (const [i, d] of docs.entries())
    if (i < n || d.required) lines.push((i < n ? '✓ ' : '○ ') + short(name(s, d), 55));
  if (next)
    lines.push(
      '\n' +
        (s.replaceSlot != null
          ? t('Replace', 'बदलें', 'Badlein')
          : next.required
            ? t('Send now', 'अब भेजें', 'Ab bhejein')
            : t(
                'Optional • skip by confirming',
                'वैकल्पिक • छोड़ने के लिए पुष्टि करें',
                'Optional • Skip karne ke liye confirm karein',
              )) +
        ' · *' +
        name(s, next) +
        '*',
      guide(s, item, next),
    );
  if (!n && docs.length)
    lines.push(
      t(
        'Send one file at a time. No OTP or PIN.',
        'एक बार में एक फाइल। OTP या PIN न भेजें।',
        'Ek baar mein ek file. OTP ya PIN na bhejein.',
      ),
    );
  if (ready)
    lines.push(
      t(
        'Confirm to save the supplied details privately for this order until closure.',
        'पुष्टि करने पर विवरण ऑर्डर बंद होने तक निजी रूप से रखे जाएंगे।',
        'Confirm karne par details is order ke liye closure tak private rahengi.',
      ),
    );
  return buttons(
    lines.join('\n'),
    ready
      ? ['done', t('Place order', 'ऑर्डर भेजें', 'Confirm order')]
      : ['guide', t('Photo guide', 'फोटो गाइड', 'Photo guide')],
    s.replaceSlot != null
      ? ['keep', t('Keep original', 'पुरानी रखें', 'Purani rakhein')]
      : n
        ? ['replace', t('Change file', 'फाइल बदलें', 'File badlein')]
        : ['back', t('Back', 'वापस', 'Wapas')],
    ['later', t('Pause', 'बाद में', 'Baad mein')],
  );
}
export async function saathi(store, s, input, wa, profile, catalog) {
  const raw = (input.text || '').trim(),
    q = clean(raw),
    key = input.buttonId || input.selectId || '';
  const services = catalog.services,
    lookup = (id) => services.find((x) => x.id === id);
  const t = (...a) => tr(s, ...a),
    out = (m) => result(txt(m));
  const help = ['human', t('Talk to Aditya', 'आदित्य से बात', 'Aditya se baat')],
    more = ['browse', t('All services', 'सभी सेवाएँ', 'Sab services')],
    track = ['status', t('Track order', 'ऑर्डर देखें', 'Order dekhein')];
  const core = () => handleCustomer(store, s, input, wa, profile, catalog);
  const item = lookup(s.serviceId);
  if (!s.lang) s.lang = /[\u0900-\u097f]/.test(raw) ? 'hi' : 'mix';
  const draft = s.stage === 'collecting' && item;
  const home = () => ({
    ...buttons(
      '*Aditya Online Centre*\n' +
        t('Hello', 'नमस्ते', 'Namaste') +
        (validName(s.name) ? ' ' + s.name.split(' ')[0] : '') +
        ' 👋\n' +
        t(
          'Choose a service or type your request, e.g. “new voter ID”.',
          'सेवा चुनें या अपना काम लिखें, जैसे “जाति प्रमाण पत्र”।',
          'Service chunein ya likhein, jaise “niwas banwana hai”.',
        ) +
        (draft ? '\n📂 ' + t('Draft', 'अधूरा ऑर्डर', 'Adhoora kaam') + ' · ' + title(s, item) : '') +
        '\n🌐 ' +
        site +
        '\n' +
        t(
          'Type Language to switch.',
          'भाषा बदलने के लिए भाषा लिखें।',
          'Bhasha badalne ke liye Language likhein.',
        ),
      draft ? ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')] : more,
      draft ? more : track,
      help,
    ),
    art: 'welcome',
  });

  if (s.stage === 'collecting' && (!item || (s.started && Date.now() - s.started > 86400000))) {
    Object.assign(s, {
      stage: 'menu',
      sources: [],
      mediaIds: [],
      serviceId: null,
      aiUntil: 0,
      docsReceived: 0,
      paused: false,
    });
    if (!s.human)
      return result(
        buttons(
          t(
            'Draft expired. Select a service and send fresh files.',
            'ड्राफ्ट समाप्त हुआ। सेवा फिर से चुनें।',
            'Draft expire hua. Service dobara chunein.',
          ),
          more,
          track,
          help,
        ),
      );
  }
  if (s.human && !/^UTR\s+AOC-\d{8}-[A-Z0-9]{4}\s+\d{12}$/i.test(raw)) {
    if (key === 'bot' || /^(bot|saathi|बॉट)$/.test(q)) {
      s.human = false;
      return result(home());
    }
    if (raw && !privateText(raw))
      s.chat = [
        ...(s.chat || []),
        { by: 'customer', body: raw.slice(0, 480), at: Date.now() },
      ].slice(-12);
    return result(
      buttons(
        privateText(raw) || !raw
          ? t(
              'Send only a short question. No personal details.',
              'सिर्फ सवाल लिखें। निजी जानकारी न भेजें।',
              'Sirf sawaal likhein, personal details nahi.',
            )
          : t('In Aditya’s inbox.', 'आदित्य के इनबॉक्स में है।', 'Aditya ke inbox mein hai.'),
        ['bot', '↩ AOC Saathi'],
      ),
    );
  }
  if (
    key === 'human' ||
    /^(human|help|aditya|agent|support|मदद|aditya se baat.*|call me)$/.test(q)
  ) {
    s.human = true;
    s.remindAt = null;
    s.aiUntil = 0;
    s.chat = [];
    s.requested = Date.now();
    return {
      replies: [
        buttons(
          t(
            'Write your question for Aditya here. No OTPs or private files. Typical reply in working hours: 30–60 min.',
            'आदित्य के लिए सवाल लिखें। OTP या दस्तावेज न भेजें। काम के समय सामान्य जवाब 30–60 मिनट में।',
            'Aditya ke liye sawaal likhein. OTP ya document na bhejein. Working hours mein aam taur par 30–60 min lagenge.',
          ),
          ['bot', '↩ AOC Saathi'],
        ),
      ],
      operatorNotices: ['Saathi · New help request. Open owner inbox.'],
    };
  }
  if (['hi_lang', 'mix', 'en'].includes(key) || /^(english|हिंदी|हिन्दी|hinglish|hindi)$/.test(q)) {
    s.lang =
      key === 'en' || q === 'english' ? 'en' : key === 'mix' || q === 'hinglish' ? 'mix' : 'hi';
    return result(home());
  }
  if (key === 'language' || /^(language|lang|भाषा)$/.test(q)) return result(langMenu());
  if (/^(refer|referral|invite|reward|रेफरल)$/.test(q)) {
    const r = await store.referral();
    return result({
      ...buttons(
        r.enabled
          ? t(
              'Sign in on the website to get your referral link. Eligible website orders from ₹',
              'अपना लिंक वेबसाइट पर साइन इन करके लें। पात्र वेबसाइट ऑर्डर ₹',
              'Website par login karke apna link lein. Eligible website orders ₹',
            ) +
              r.minimum +
              '+ · ' +
              t('Reward', 'इनाम', 'Reward') +
              ' ₹' +
              r.reward +
              '\n' +
              site +
              '/?view=dashboard'
          : t('Referrals paused', 'रेफरल बंद हैं', 'Referral abhi band hai'),
        more,
        help,
      ),
      art: 'refer',
    });
  }
  const action = /^(status|invoice|cancelOrder|rate[1-5]):(AOC-\d{8}-[A-Z0-9]{4})$/.exec(key);
  const utr = /^UTR\s+(AOC-\d{8}-[A-Z0-9]{4})\s+(\d{12})$/i.exec(raw);
  if (/^utr\b/i.test(raw) && !utr)
    return out(
      t(
        'Send UTR followed by order ID and 12-digit bank reference. Never send OTP.',
        'UTR, ऑर्डर नंबर और 12 अंकों का बैंक रेफरेंस भेजें। OTP नहीं।',
        'UTR ke baad order ID aur 12 digit bank reference likhein. OTP nahi.',
      ),
    );
  const ref =
    action?.[2] || raw.toUpperCase().match(/AOC-\d{8}-[A-Z0-9]{4}/)?.[0] || s.lastRef || s.ref;
  if (
    action ||
    utr ||
    key === 'status' ||
    /^(pay|payment|cancel order|payment status|भुगतान)$/.test(q) ||
    key === 'invoice' ||
    key.startsWith('rate:') ||
    /^(invoice|bill|receipt|status|track|मेरा ऑर्डर|मेरा काम हुआ क्या|mera kaam hua kya|order status|aoc \d{8} [a-z0-9]{4})$/.test(
      q,
    )
  ) {
    const o = ref && (await store.getOrder(ref));
    if (!o || o.customerWa !== wa || o.customerId !== 'whatsapp-' + wa)
      return out(
        t(
          'No matching order. Send your AOC reference.',
          'ऑर्डर नहीं मिला। AOC नंबर भेजें।',
          'Order nahi mila. AOC reference bhejein.',
        ),
      );
    s.lastRef = ref;
    if (utr) {
      if (!(await store.reportPayment(ref, o, utr[2])))
        return result(
          buttons(
            t(
              'Could not record this payment. Do not pay twice.',
              'पुष्टि नहीं हुई। दोबारा भुगतान न करें।',
              'Reference save nahi hua. Dobara payment na karein.',
            ),
            track,
            help,
          ),
        );
      return {
        replies: [
          buttons(
            t(
              'Reference received for manual verification. Do not pay again.',
              'रेफरेंस मिला। जाँच जारी है। फिर भुगतान न करें।',
              'UTR mil gaya. Verification baaki hai. Dobara pay na karein.',
            ),
            track,
            help,
          ),
        ],
        operatorNotices: ['Check UPI in admin · ' + ref],
      };
    }
    if (action?.[1] === 'cancelOrder' || q === 'cancel order') {
      if (['Cancelled', 'Completed', 'Delivered'].includes(o.status))
        return out(statusCard(ref, o, s));
      s.human = true;
      s.requested = Date.now();
      s.remindAt = null;
      s.aiUntil = 0;
      s.chat = [{ by: 'customer', body: 'Cancellation requested · ' + ref, at: s.requested }];
      return {
        replies: [
          buttons(
            t(
              'Cancellation requested. Wait for Aditya to confirm.',
              'रद्द करने का अनुरोध भेजा। पुष्टि का इंतज़ार करें।',
              'Cancellation request bhej di. Aditya ki confirmation ka wait karein.',
            ),
            ['bot', 'AOC Saathi'],
          ),
        ],
        operatorNotices: ['Cancellation request · ' + ref],
      };
    }

    if (
      (key.startsWith('rate:') || action?.[1].startsWith('rate')) &&
      ['Completed', 'Delivered'].includes(o.status) &&
      (/^rate:[1-5]$/.test(key) || action)
    ) {
      await store.rate(ref, Number((action?.[1] || key).at(-1)));
      return out(t('Thank you for rating us!', 'धन्यवाद!', 'Shukriya!'));
    }
    const done = ['Completed', 'Delivered'].includes(o.status);
    const bill = await billCard(store, ref, o, s);
    if (
      action?.[1] === 'invoice' ||
      key === 'invoice' ||
      /^(invoice|bill|receipt|pay|payment|भुगतान)$/.test(q)
    )
      return result(bill);
    const card = buttons(
      t('Order options', 'ऑर्डर विकल्प', 'Order options'),
      ['invoice:' + ref, t('Invoice / PDF', 'बिल / PDF', 'Bill / PDF')],
      done || o.status === 'Cancelled'
        ? more
        : ['cancelOrder:' + ref, t('Request cancel', 'रद्द अनुरोध', 'Cancel request')],
      help,
    );
    if (done)
      return result(bill, card, {
        kind: 'list',
        body: t('How was the service?', 'सेवा कैसी लगी?', 'Service kaisi lagi?'),
        buttonText: 'Rate ★',
        sectionTitle: 'Feedback',
        rows: [5, 4, 3, 2, 1].map((n) => ({ id: 'rate' + n + ':' + ref, title: '★'.repeat(n) })),
      });
    return result(bill, card);
  }
  if (s.registered && !validName(s.profile?.name) && !s.correcting) return core();
  if (s.stage === 'register_start') s.stage = 'menu';
  if (q === 'ai off') {
    s.aiUntil = 0;
    s.offer = null;
    return out('AI off');
  }
  if (
    !s.human &&
    process.env.SAATHI_AI_KEY &&
    ['menu', 'ordered', 'collecting'].includes(s.stage)
  ) {
    const mode = draft ? 'image' : input.audio || q === 'voice' ? 'voice' : 'text';
    if (
      ['ai', 'voice', 'check photo'].includes(q) ||
      (input.audio && !input.suggestion && !draft)
    ) {
      s.offer = mode;
      s.offerAt = Date.now();
      return result(
        buttons(
          'Optional · ' +
            mode +
            '\n' +
            t(
              'Share your next ' +
                mode +
                ' with OpenAI once for service matching or a category check? Results can be wrong. Avoid personal IDs.',
              'अगला संदेश या फोटो एक बार OpenAI को जाँच के लिए भेजें? परिणाम गलत हो सकता है। पहचान पत्र न भेजें।',
              'Agla ' +
                mode +
                ' ek baar OpenAI ko bhejein? Galti ho sakti hai. ID ya private details na bhejein.',
            ),
          ['allow_' + mode, 'Allow once'],
          ['decline', 'No thanks'],
        ),
      );
    }
    if (key === 'decline') {
      s.offer = null;
      s.aiUntil = 0;
      return result(draft ? prompt(s, item) : home());
    }
    if (
      s.offer &&
      key === 'allow_' + s.offer &&
      Date.now() - s.offerAt < 120000 &&
      (s.offer === 'image') === !!draft
    ) {
      s.aiMode = s.offer;
      s.offer = null;
      s.aiAfter = Date.now();
      s.aiUntil = Date.now() + 120000;
      if (!draft) s.stage = 'menu';
      return out('Send one ' + s.aiMode + ' within 2 minutes. AI OFF to cancel.');
    }
  }
  if (input.audio && !input.suggestion)
    return result(
      buttons(t('Please type your request.', 'कृपया लिखकर भेजें।', 'Apna sawaal likhein.'), help, more),
    );
  if (input.mismatch)
    return result(
      buttons(
        'File not counted · Please check the document type and resend. Manual review is available.',
        help,
        ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')],
      ),
    );
  const registering = () => /^(register_|confirm_name)/.test(s.stage);
  if (!draft && q === 'cancel' && ref && !registering())
    return result(
      buttons(
        t('Request cancellation for', 'रद्द करने का अनुरोध', 'Cancellation request') +
          ' · ' +
          ref +
          '?',
        ['cancelOrder:' + ref, t('Request cancel', 'रद्द अनुरोध', 'Cancel request')],
        track,
        help,
      ),
    );
  if (key === 'cancel' || /^(cancel|रद्द)$/.test(q)) {
    Object.assign(s, {
      stage: 'menu',
      sources: [],
      mediaIds: [],
      docsReceived: 0,
      serviceId: null,
      pending: null,
      flowToken: null,
      paused: false,
      correcting: false,
      remindAt: null,
      aiUntil: 0,
      offer: null,
    });
    delete s.flowProfile;
    delete s.regName;
    delete s.regAddress;
    return result(home());
  }
  if (draft && key === 'remind' && process.env.CRON_SECRET) {
    s.remindAt = Date.now() + 1800000;
    return result(
      buttons(
        t(
          'One reminder if the daily check falls within 24 hours. STOP cancels it.',
          '24 घंटे के भीतर दैनिक जाँच पर एक रिमाइंडर। STOP से रोकें।',
          'Daily check 24 ghante ke andar hua to ek reminder aayega. STOP se rokein.',
        ),
        ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')],
        ['stop', 'Stop'],
      ),
    );
  }
  if (key === 'stop' || q === 'stop') {
    s.remindAt = null;
    return out('Reminder off');
  }
  if (draft && key === 'later') {
    s.paused = true;
    s.aiUntil = 0;
    s.offer = null;
    return result(
      buttons(
        t(
          'Draft paused. Resume within 24 hours of starting.',
          'ड्राफ्ट रोका है। शुरू करने के 24 घंटे के अंदर लौटें।',
          'Draft pause hai. Shuru karne ke 24 ghante ke andar laut aayen.',
        ),
        ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')],
        ...(process.env.CRON_SECRET ? [['remind', 'Remind me']] : []),
        ['cancel', t('Discard draft', 'ड्राफ्ट हटाएँ', 'Draft hataein')],
      ),
    );
  }
  if (key === 'back' || /^(later|back|वापस|बाद में)$/.test(q)) {
    s.aiUntil = 0;
    s.offer = null;
    if (draft) s.paused = true;
    else {
      s.stage = 'menu';
      s.pending = null;
      s.flowToken = null;
      delete s.flowProfile;
    }
    return result(home());
  }
  if (/^(hi+|hello|hey|namaste|नमस्ते|हेलो|हाय)$/.test(q) && !registering()) {
    const previous = s.lastRef || s.ref;
    const welcome = home();
    if (previous && !draft) {
      const order = await store.getOrder(previous);
      if (order?.customerWa === wa && order.customerId === 'whatsapp-' + wa)
        welcome.text +=
          '\n' +
          previous +
          ' · ' +
          (order.status === 'Submitted' ? t('Received', 'प्राप्त', 'Order mila') : order.status);
    }
    return result(welcome);
  }
  const start = (x) => {
    if (quote(x))
      return result(
        buttons(
          priceLabel(x) +
            '\n' +
            t(
              'Confirm details with Aditya before sharing documents.',
              'पहले आदित्य से जानकारी लें।',
              'Pehle Aditya se details confirm karein.',
            ),
          help,
          more,
        ),
      );
    if (x.unknown)
      return result(
        buttons(
          t(
            'Check the document list with Aditya first.',
            'पहले दस्तावेज़ सूची पूछें।',
            'Pehle documents ki list confirm karein.',
          ),
          help,
          more,
        ),
      );
    pickService(s, x);
    s.replaceSlot = null;
    s.docPlan = JSON.stringify(x.docs.map((d) => [d.labelEn, d.required]));
    s.aiUntil = 0;
    s.offer = null;
    s.paused = false;
    s.started = Date.now();
    s.pending = null;
    s.flowToken = null;
    return result(prompt(s, x));
  };
  if (registering() && privateText(raw) && s.stage === 'register_name')
    return out(t('Enter only your name.', 'सिर्फ नाम भेजें।', 'Sirf naam likhein.'));
  if (registering()) {
    if (s.stage === 'register_address' && privateText(raw))
      return out(
        t('Only village or town, please.', 'केवल गाँव या शहर लिखें।', 'Sirf gaon ya shehar likhein.'),
      );
    const r = await core();
    if (s.stage === 'confirm_name')
      return result(
        buttons(
          t('Is your name correct?', 'क्या नाम सही है?', 'Naam sahi hai?') + '\n*' + s.regName + '*',
          ['confirm_name', t('Yes', 'हाँ', 'Haan')],
          ['edit_name', t('Edit', 'बदलें', 'Badlein')],
        ),
      );
    if (s.registered && s.stage === 'menu' && lookup(s.pending)) return start(lookup(s.pending));
    if (s.stage === 'register_address' && s.regName)
      return out(t('Which village or town?', 'गाँव या शहर बताएं।', 'Gaon ya shehar ka naam?'));
    if (s.stage === 'register_mobile')
      return out(
        t(
          'Your 10-digit contact number?',
          '10 अंक का मोबाइल नंबर भेजें।',
          '10 digit mobile number bhejein.',
        ),
      );
    return r;
  }
  if (draft) {
    if (input.rejectedFile)
      return result(
        buttons(
          t(
            'File not counted. Send a clear JPG, PNG or smaller PDF, one at a time.',
            'फाइल नहीं जुड़ी। साफ फोटो या छोटी PDF एक बार में एक भेजें।',
            'File not counted · Ek baar mein ek clear photo ya chhoti PDF bhejein.',
          ),
          ['resume', t('Checklist', 'सूची', 'List dekhein')],
          help,
        ),
      );
    if ((key === 'browse' || q === 'menu') && !s.docsReceived) {
      Object.assign(s, {
        stage: 'menu',
        pending: null,
        serviceId: null,
        paused: false,
        offer: null,
        aiUntil: 0,
        remindAt: null,
        replaceSlot: null,
      });
      return result(polish(menuListMessage(catalog), s, catalog));
    }
    if (key === 'resume' || /^(continue|जारी रखें|jaari rakhein)$/.test(q)) {
      s.paused = false;
      s.remindAt = null;
      return result(prompt(s, item));
    }
    if (
      item.unknown ||
      (s.docPlan && s.docPlan !== JSON.stringify(item.docs.map((d) => [d.labelEn, d.required])))
    ) {
      s.paused = true;
      return result(
        buttons(
          t(
            'Requirements changed. Restart to review.',
            'सूची बदली है। फिर से शुरू करें।',
            'List badli hai. Dobara shuru karein.',
          ),
          ['cancel', 'Restart'],
          help,
        ),
      );
    }
    if (key === 'keep') {
      s.replaceSlot = null;
      return result(prompt(s, item));
    }
    if (!s.paused && key === 'replace' && s.docsReceived)
      return result({
        kind: 'list',
        body: t(
          'Which file do you want to replace?',
          'कौन सी फाइल बदलें?',
          'Kaunsi file badalni hai?',
        ),
        buttonText: t('Choose file', 'फाइल चुनें', 'File chunein'),
        sectionTitle: 'AOC Saathi',
        rows: docsFor(item)
          .slice(0, Math.min(10, s.docsReceived))
          .map((d, i) => ({ id: 'replace:' + i, title: short(name(s, d)) })),
      });
    if (!s.paused && /^replace:\d+$/.test(key) && +key.slice(8) < s.docsReceived) {
      s.replaceSlot = +key.slice(8);
      return result(prompt(s, item));
    }
    if (s.paused || key === 'browse' || input.selectId || /^(menu|मेनू)$/.test(q))
      return result(
        buttons(
          t(
            'Continue your draft or discard it to switch services.',
            'जारी रखें या ड्राफ्ट हटाएँ।',
            'Jaari rakhein ya draft hataein.',
          ),
          ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')],
          ['cancel', t('Discard draft', 'ड्राफ्ट हटाएँ', 'Draft hataein')],
          help,
        ),
      );
    if (key === 'undo' || /^(undo|edit|हटाओ)$/.test(q)) {
      s.replaceSlot = null;
      s.mediaIds?.pop();
      s.sources?.pop();
      s.docsReceived = s.mediaIds?.length || 0;
      return result(prompt(s, item));
    }
    if (input.screenError) {
      const reasons = {
        payment: t(
          'Payment QR cannot be used as proof.',
          'पेमेंट QR मान्य प्रमाण नहीं है।',
          'Payment QR proof nahi hai.',
        ),
        banner: t(
          'This looks like a guide, not a document.',
          'यह गाइड लगती है।',
          'Ye guide image lagti hai.',
        ),
        group: t('Group photo detected.', 'ग्रुप फोटो मिली।', 'Group photo mili.'),
        portrait: t(
          'Send a clear solo portrait as JPG or PNG.',
          'साफ़ अकेली फोटो JPG या PNG में भेजें।',
          'Akeli clear photo JPG ya PNG mein bhejein.',
        ),
      };
      return result(
        buttons(
          '⚠️ ' +
            reasons[input.screenError] +
            '\n' +
            t(
              'File not counted. Try again.',
              'फाइल नहीं जुड़ी। फिर भेजें।',
              'File nahi judi. Dobara bhejein.',
            ),
          ['resume', t('Checklist', 'सूची', 'List dekhein')],
          help,
        ),
      );
    }
    if (key === 'guide' || q === 'example')
      return result({
        ...buttons(
          (docsFor(item)[s.replaceSlot ?? s.docsReceived]
            ? guide(s, item, docsFor(item)[s.replaceSlot ?? s.docsReceived]) + '\n'
            : '') +
            t(
              'Use daylight. Keep all four corners visible, avoid glare and send one clear photo per document.',
              'रोशनी में चारों कोने दिखाएँ। चमक से बचें। एक बार में एक फोटो भेजें।',
              'Roshni mein chaaron kone dikhayein. Ek baar mein ek photo bhejein.',
            ),
          ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')],
          help,
        ),
        art: 'guide',
      });
    if (/^(price|fees|charge|kitna paisa lagega|कीमत)$/.test(q)) return out(priceLabel(item));
    if (
      (!s.sourceNoticeShown && item.docs.length) ||
      s.quotedPrice !== item.priceInr ||
      quote(item)
    )
      return core();
    const n = s.docsReceived || 0;
    if (privateText(raw) && !key)
      return out(
        t(
          'Never send OTPs, PINs or ID numbers.',
          'OTP, PIN या पहचान संख्या न भेजें।',
          'OTP, PIN ya ID number na bhejein.',
        ),
      );
    if (s.replaceSlot != null) {
      const i = s.replaceSlot;
      if (
        input.document &&
        input.source?.slot === i &&
        i < n &&
        input.source.serviceId === item.id &&
        !s.mediaIds.includes(input.mediaId)
      ) {
        s.sources[i] = input.source;
        s.mediaIds[i] = input.mediaId;
        s.replaceSlot = null;
      }
      return result(prompt(s, item));
    }
    if (input.document && n >= item.docs.length) return result(prompt(s, item));
    if (input.document && !input.source) return out('File not counted. Please resend.');

    const r = await core();
    if (s.stage === 'ordered') {
      s.remindAt = null;
      s.aiUntil = 0;
      s.offer = null;
      s.lastRef = s.ref;
      s.recent = item.id;
      const bill = await billCard(
        store,
        s.ref,
        {
          serviceTitleEn: item.titleEn,
          serviceTitleHi: item.titleHi,
          priceInr: item.priceInr,
          paymentStatus: 'Unpaid',
          status: 'Submitted',
          customerId: 'whatsapp-' + wa,
        },
        s,
      );
      r.replies = [
        bill,
        buttons(
          t(
            'Already paid? Open the bill to send your bank reference.',
            'भुगतान हो गया? बिल से बैंक रेफरेंस भेजें।',
            'Payment kar diya? Bill se bank reference bhejein.',
          ),
          ['status:' + s.ref, track[1]],
          ['invoice:' + s.ref, t('Invoice / PDF', 'बिल / PDF', 'Bill / PDF')],
          help,
        ),
      ];
      return r;
    }
    if (
      s.docsReceived > n ||
      (!input.document &&
        !input.invalidMedia &&
        !input.rejectedFile &&
        s.stage === 'collecting' &&
        key !== 'done' &&
        q !== 'done' &&
        s.docsReceived === n)
    )
      return result(prompt(s, item));
    return r;
  }
  const show = (x) => {
    s.pending = x.id;
    s.flowToken = null;
    s.aiUntil = 0;
    s.offer = null;
    delete s.flowProfile;
    const details = serviceInfo(s, x, quote(x) || x.unknown, priceLabel(x), title(s, x));
    return result({
      ...buttons(
        details,
        quote(x) || x.unknown ? help : ['start:' + x.id, t('Start', 'शुरू करें', 'Shuru karein')],
        more,
        quote(x) || x.unknown ? track : help,
      ),
      art: artFor(x),
    });
  };
  if (input.flow) {
    if (
      !s.flowToken ||
      input.flow.flow_token !== s.flowToken ||
      !lookup(s.pending) ||
      s.registered ||
      Date.now() - s.flowAt > 900000
    )
      return result(home());
    const { name, address, mobile } = input.flow;
    if (
      ![name, address, mobile].every((x) => typeof x === 'string') ||
      !validName(name) ||
      !/^[6-9]\d{9}$/.test(mobile) ||
      privateText(address) ||
      address.trim().length < 2 ||
      address.length > 100
    )
      return out('Check details. Type BACK to restart.');
    s.flowToken = null;
    s.flowFor = s.pending;
    s.flowProfile = { name: name.trim(), address: address.trim(), mobile };
    return result(
      buttons(
        name + ' · ' + address + ' · …' + mobile.slice(-4) + '\nSave details?',
        ['save_flow', 'Confirm'],
        ['back', 'Back'],
      ),
    );
  }
  if (
    key === 'save_flow' &&
    s.flowProfile &&
    s.flowFor === s.pending &&
    Date.now() - s.flowAt < 900000 &&
    lookup(s.pending) &&
    !s.registered
  ) {
    s.profile = s.flowProfile;
    delete s.flowProfile;
    s.name = s.profile.name;
    s.registered = true;
    await store.saveProfile(wa, s.profile);
    return start(lookup(s.pending));
  }
  if (key.startsWith('start:') && key !== 'start:' + s.pending) return result(home());
  const startPressed = key === 'start' || key === 'start:' + s.pending;
  if (startPressed && lookup(s.pending)) {
    s.aiUntil = 0;
    s.offer = null;

    if (s.registered || quote(lookup(s.pending)) || lookup(s.pending).unknown)
      return start(lookup(s.pending));
    if (process.env.WA_FLOW_ID) {
      s.flowToken = randomUUID();
      s.flowAt = Date.now();
      return result({
        kind: 'flow',
        token: s.flowToken,
        text: 'AOC Saathi · Contact details. Type CHAT for chat registration.',
      });
    }
  }
  if (
    (startPressed && lookup(s.pending)) ||
    q === 'register' ||
    (q === 'chat' && s.pending) ||
    (q === 'edit profile' && s.registered)
  ) {
    if (s.registered && q !== 'edit profile') return result(home());
    s.aiUntil = 0;
    s.offer = null;
    s.stage = 'register_name';
    s.correcting = !!s.registered;
    s.flowToken = null;
    delete s.flowProfile;
    return out(t('Enter your full name to begin.', 'पूरा नाम लिखें।', 'Apna poora naam likhein.'));
  }
  if (
    key === 'browse' ||
    /^(menu|मेनू|services|service)$/.test(q) ||
    /^(cat:|categories:|services:|menu:)/.test(key)
  ) {
    s.pending = null;
    s.flowToken = null;
    delete s.flowProfile;
    const page = key.match(/^services:(.+):(\d+)$/);
    const menu = page
      ? categoryServicesMessage(catalog, page[1], +page[2])
      : key.startsWith('cat:')
        ? categoryServicesMessage(catalog, key.slice(4))
        : menuListMessage(catalog, +key.split(':')[1] || 0);
    return result(polish(menu, s, catalog));
  }
  if (key === 'suggest' || /^(recommend|suggest|suggestions)$/.test(q)) {
    const rows = services
      .filter((x) => x.category === lookup(s.recent)?.category && x.id !== s.recent)
      .slice(0, 4)
      .map(serviceRow);
    return result(
      rows.length
        ? {
            kind: 'list',
            body: t('Related services', 'संबंधित सेवाएँ', 'Related services'),
            sectionTitle: 'AOC Saathi',
            buttonText: 'Services',
            rows,
          }
        : menuListMessage(catalog),
    );
  }
  if (lookup(key)) return show(lookup(key));
  if (!q && !input.suggestion) return result(home());
  if (/^[1-9]\d?$/.test(q) && services[+q - 1]) return show(services[+q - 1]);
  if (privateText(raw))
    return out(
      t(
        'Do not send private numbers. Type a service name.',
        'निजी नंबर न भेजें। सेवा का नाम लिखें।',
        'Private number nahi, service ka naam likhein.',
      ),
    );
  if (
    /(aadhaar|aadhar|adhar|आधार)/.test(q) &&
    /(dob|naam|name|mobile|phone|email|नाम|मोबाइल|जन्म)/.test(q)
  )
    return result(
      buttons(
        'Aadhaar · UIDAI guidance\nhttps://uidai.gov.in/\n' +
          t('Never send OTPs.', 'OTP न भेजें।', 'OTP na bhejein.'),
        help,
        more,
      ),
    );
  let matches = find(q, services);
  if (input.suggestion && lookup(input.suggestion)) matches = [lookup(input.suggestion)];
  if (
    !matches.length &&
    s.choices &&
    /^(naya|naya wala|new|नया|नया वाला|correction|reprint)$/.test(q)
  )
    matches = s.choices
      .map(lookup)
      .filter(
        (x) =>
          x &&
          (/correction|reprint/.test(q)
            ? x.id.includes('correction')
            : /new|fresh|registration/.test(x.id)),
      );
  if (matches.length === 1) return show(matches[0]);
  if (
    !matches.length &&
    topics.some(([terms]) => terms.split(' ').some((w) => q.split(' ').includes(w)))
  )
    return result(
      buttons(
        t(
          'An online option is not listed. Ask Aditya about availability.',
          'सेवा सूची में नहीं मिली। आदित्य से पूछें।',
          'Service list mein nahi mili. Aditya se poochhein.',
        ),
        help,
        more,
      ),
    );
  if (matches.length) {
    s.choices = matches.slice(0, 9).map((x) => x.id);
    return result({
      kind: 'list',
      body: t('Which service fits?', 'कौन सी सेवा चाहिए?', 'Kaunsa kaam hai?'),
      buttonText: t('Choose', 'चुनें', 'Chunein'),
      sectionTitle: 'AOC Saathi',
      rows: matches.slice(0, 9).map(serviceRow),
    });
  }
  if (lookup(s.pending) && /kitna|fees|price|document|चार्ज|कितना/.test(q))
    return show(lookup(s.pending));
  return result(
    buttons(
      t(
        'Try “resume”, “PAN” or “income certificate”.',
        'जैसे “जाति”, “पैन”, “निवास” लिखें।',
        'Jaise “jati”, “PAN” ya “niwas” likhein.',
      ),
      more,
      help,
      ['language', 'Language'],
    ),
  );
}
