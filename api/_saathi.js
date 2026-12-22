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
export const site = 'https://aditya-online-centre-jk87.vercel.app';
const txt = (text) => ({ kind: 'text', text });
const buttons = (text, ...items) => ({
  kind: 'buttons',
  text: text.slice(0, 1024),
  buttons: items.map(([id, title]) => ({ id, title: title.slice(0, 20) })),
});
const result = (...replies) => ({ replies, operatorNotices: [] });
const tr = (s, en, hi, mix) => (s.lang === 'en' ? en : s.lang === 'hi' ? hi : mix || en);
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
              !['certificate', 'service', 'assistance', 'support', 'card', 'form', 'application'].includes(w),
          ),
    ),
  );
}
const privateText = (t) => /@|(?:\d[ .-]*){4}|\b(otp|password|pin|cvv)\b|ओटीपी|पासवर्ड/iu.test(t);
const quote = (x) => needsQuote(x.id) || publicService(x).priceInr !== x.priceInr;
export function statusCard(ref, o, s = {}) {
  const steps = ['Submitted', 'Under Review', 'In Progress', 'Completed', 'Delivered'],
    i = steps.indexOf(o.status);
  return [
    '*AOC Saathi · ' + ref + '*',
    title(
      s,
      o.serviceTitleHi
        ? { titleHi: o.serviceTitleHi, titleEn: o.serviceTitleEn }
        : { titleEn: o.serviceTitleEn, titleHi: o.serviceTitleEn },
    ),
    i < 0 ? '' : '🟠'.repeat(i + 1) + '⚪'.repeat(4 - i),
    o.status + ' · ₹' + o.priceInr + ' · ' + o.paymentStatus,
  ]
    .filter(Boolean)
    .join('\n');
}
function prompt(s, item) {
  const docs = item.docs.filter((x) => x.required),
    n = s.docsReceived || 0,
    next = docs[n],
    cap = docs.length;
  const t = (...a) => tr(s, ...a);
  const body = [
    '*' + title(s, item) + '* · ' + priceLabel(item),
    cap
      ? Math.min(n, cap) +
        '/' +
        cap +
        ' ' +
        t('received', 'प्राप्त', 'mil gaye') +
        ' · ' +
        '●'.repeat(Math.min(n, cap)) +
        '○'.repeat(Math.max(0, cap - n))
      : '',
    next
      ? t('Send next', 'अब भेजें', 'Ab bhejein') +
        ' → *' +
        (s.lang === 'hi' ? next.labelHi : next.labelEn) +
        '*'
      : t('Ready for review.', 'जाँच के लिए तैयार।', 'Sabhi zaroori files mil gayi hain.'),
    t(
      'Done saves files privately for this order until closure. Never send OTPs.',
      'Done से फाइलें ऑर्डर बंद होने तक निजी रूप से सेव होंगी। OTP न भेजें।',
      'Done par files order band hone tak private save hongi. OTP na bhejein.',
    ),
    t(
      'UNDO removes last file · BACK pauses',
      'UNDO आखिरी फाइल हटाएगा · BACK से रोकें',
      'UNDO se last file hataein · BACK se rokein',
    ),
  ]
    .filter(Boolean)
    .join('\n');
  return buttons(
    body,
    next ? ['guide', t('Photo guide', 'फोटो कैसे लें', 'Photo guide')] : ['done', '✓ Done'],
    n ? ['undo', t('Undo last', 'पिछली हटाएँ', 'Undo')] : ['back', t('Back', 'वापस', 'Back')],
    ['later', t('Pause 24h draft', 'बाद में', 'Baad mein')],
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
  const draft = s.stage === 'collecting' && item;
  const home = () => ({
    ...buttons(
      '*Aditya Online Centre  /  Saathi*\n' +
        t('Hello', 'नमस्ते', 'Namaste') +
        (validName(s.name) ? ' ' + s.name.split(' ')[0] : '') +
        '! ' +
        t(
          'What do you need? Try “lost PAN”.',
          'क्या काम है? जैसे “जाति प्रमाण पत्र”।',
          'Kya kaam hai? Jaise “niwas banwana hai”.',
        ) +
        '\nLanguage · Invoice · Refer · Help · Suggest' +
        (process.env.SAATHI_AI_KEY ? ' · AI · Voice' : '') +
        (draft ? '\n↳ ' + title(s, item) + ' · ' + s.docsReceived + ' files' : ''),
      draft ? ['resume', t('Continue', 'जारी रखें', 'Jaari rakhein')] : more,
      track,
      help,
    ),
    art: 'welcome',
  });
  if (!s.lang) s.lang = /[\u0900-\u097f]/.test(raw) ? 'hi' : 'mix';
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
  if (s.human) {
    if (key === 'bot' || /^(bot|saathi|बॉट)$/.test(q)) {
      s.human = false;
      return result(home());
    }
    if (raw && !privateText(raw))
      s.chat = [...(s.chat || []), { by: 'customer', body: raw.slice(0, 480), at: Date.now() }].slice(
        -12,
      );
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
  if (key === 'human' || /^(human|help|aditya|agent|support|मदद|aditya se baat.*|call me)$/.test(q)) {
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
    s.lang = key === 'en' || q === 'english' ? 'en' : key === 'mix' || q === 'hinglish' ? 'mix' : 'hi';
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
  const ref = raw.toUpperCase().match(/AOC-\d{8}-[A-Z0-9]{4}/)?.[0] || s.lastRef || s.ref;
  if (
    key === 'status' ||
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
    if (
      key.startsWith('rate:') &&
      ['Completed', 'Delivered'].includes(o.status) &&
      /^rate:[1-5]$/.test(key)
    ) {
      await store.rate(ref, Number(key.at(-1)));
      return out(t('Thank you for rating us!', 'धन्यवाद!', 'Shukriya!'));
    }
    const summary = statusCard(ref, o, s);
    if (key === 'invoice' || /^(invoice|bill|receipt)$/.test(q))
      return out(summary + '\n' + site + '/#bill=' + (await store.invoice(ref, o.customerId)));
    const done = ['Completed', 'Delivered'].includes(o.status);
    const card = {
      ...buttons(summary, ['invoice', 'Bill / Invoice'], more, help),
      art: done ? 'complete' : o.paymentStatus === 'Verified' ? 'paid' : 'order',
    };
    if (done)
      return result(card, {
        kind: 'list',
        body: t('How was the service?', 'सेवा कैसी लगी?', 'Service kaisi lagi?'),
        buttonText: 'Rate ★',
        sectionTitle: 'Feedback',
        rows: [5, 4, 3, 2, 1].map((n) => ({ id: 'rate:' + n, title: '★'.repeat(n) })),
      });
    return result(card);
  }
  if (s.registered && !validName(s.profile?.name) && !s.correcting) return core();
  if (s.stage === 'register_start') s.stage = 'menu';
  if (q === 'ai off') {
    s.aiUntil = 0;
    s.offer = null;
    return out('AI off');
  }
  if (!s.human && process.env.SAATHI_AI_KEY && ['menu', 'ordered', 'collecting'].includes(s.stage)) {
    const mode = draft ? 'image' : input.audio || q === 'voice' ? 'voice' : 'text';
    if (['ai', 'voice', 'check photo'].includes(q) || (input.audio && !input.suggestion && !draft)) {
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
        ['resume', 'Continue'],
      ),
    );
  const registering = () => /^(register_|confirm_name)/.test(s.stage);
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
        ['resume', 'Continue'],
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
        ['resume', 'Continue'],
        ...(process.env.CRON_SECRET ? [['remind', 'Remind me']] : []),
        ['cancel', 'Discard draft'],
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
        welcome.text += '\n' + previous + ' · ' + order.status;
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
    pickService(s, x);
    s.aiUntil = 0;
    s.offer = null;
    s.paused = false;
    s.started = Date.now();
    s.pending = null;
    s.flowToken = null;
    return result(prompt(s, x));
  };
  if (registering()) {
    if (s.stage === 'register_address' && privateText(raw))
      return out(
        t('Only village or town, please.', 'केवल गाँव या शहर लिखें।', 'Sirf gaon ya shehar likhein.'),
      );
    const r = await core();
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
    if (key === 'resume' || /^(continue|जारी रखें|jaari rakhein)$/.test(q)) {
      s.paused = false;
      s.remindAt = null;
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
          ['resume', 'Continue'],
          ['cancel', 'Discard draft'],
          help,
        ),
      );
    if (key === 'undo' || /^(undo|edit|हटाओ)$/.test(q)) {
      s.mediaIds?.pop();
      s.sources?.pop();
      s.docsReceived = s.mediaIds?.length || 0;
      return result(prompt(s, item));
    }
    if (key === 'guide' || q === 'example')
      return result({
        ...buttons(
          t(
            'Use daylight. Keep all four corners visible, avoid glare and send one clear photo per document.',
            'रोशनी में चारों कोने दिखाएँ। चमक से बचें। एक बार में एक फोटो भेजें।',
            'Roshni mein chaaron kone dikhayein. Ek baar mein ek photo bhejein.',
          ),
          ['resume', 'Continue'],
          help,
        ),
        art: 'guide',
      });
    if (/^(price|fees|charge|kitna paisa lagega|कीमत)$/.test(q)) return out(priceLabel(item));
    if ((!s.sourceNoticeShown && item.docs.length) || s.quotedPrice !== item.priceInr || quote(item))
      return core();
    const n = s.docsReceived;
    const r = await core();
    if (s.stage === 'ordered') {
      s.remindAt = null;
      s.aiUntil = 0;
      s.offer = null;
      s.lastRef = s.ref;
      s.recent = item.id;
      const link = await store.invoice(s.ref, 'whatsapp-' + wa);
      r.replies[0].text += '\nBill · Unpaid → ' + site + '/#bill=' + link;
      r.replies.push({
        ...buttons(
          t('Track progress or see your bill', 'ऑर्डर या बिल देखें', 'Order ya bill dekhein'),
          track,
          ['invoice', 'Invoice'],
          help,
        ),
        art: 'order',
      });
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
    const req = x.docs.filter((d) => d.required).map((d) => (s.lang === 'hi' ? d.labelHi : d.labelEn));
    const opt = x.docs.filter((d) => !d.required).map((d) => (s.lang === 'hi' ? d.labelHi : d.labelEn));
    const details = [
      '*' + title(s, x) + '*',
      priceLabel(x),
      s.lang === 'hi' ? x.estimatedTimeHi : x.estimatedTimeEn,
      quote(x)
        ? t(
            'Confirm with Aditya first. Do not send documents yet.',
            'आदित्य से पहले बात करें। अभी फाइल न भेजें।',
            'Pehle Aditya se baat karein. Abhi files na bhejein.',
          )
        : req.length
          ? t('Required', 'ज़रूरी', 'Zaroori') + ' · ' + req.join(' • ')
          : t('No documents needed', 'दस्तावेज नहीं चाहिए', 'Documents nahi chahiye'),
      !quote(x) && opt.length ? t('Optional', 'वैकल्पिक', 'Optional') + ' · ' + opt.join(' • ') : '',
    ]
      .filter(Boolean)
      .join('\n');
    return result({
      ...buttons(
        details,
        quote(x) ? help : ['start:' + x.id, t('Start', 'शुरू करें', 'Shuru karein')],
        more,
        quote(x) ? track : help,
      ),
      art: 'service',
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

    if (s.registered || quote(lookup(s.pending))) return start(lookup(s.pending));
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
    if (s.lang === 'hi' && menu.rows) {
      menu.buttonText = 'चुनें';
      for (const row of menu.rows) if (lookup(row.id)) row.title = lookup(row.id).titleHi.slice(0, 24);
    }
    return result(menu);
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
  if (!matches.length && s.choices && /^(naya|naya wala|new|नया|नया वाला|correction|reprint)$/.test(q))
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
