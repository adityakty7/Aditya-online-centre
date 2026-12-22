export const site = 'https://adityaonlinecentre.dpdns.org';
export const tr = (s, en, hi, mix) => (s.lang === 'hi' ? hi : s.lang === 'en' ? en : mix || en);
export const name = (s, d) => (s.lang === 'hi' ? d.labelHi : d.labelEn);
export const docsFor = (x) =>
  x.docs.slice().sort((a, b) => Number(b.required) - Number(a.required));
export const artFor = (x) => {
  const id = x.id;
  for (const [key, re] of Object.entries({
    voter: /voter/,
    bihar: /bihar|citizen/,
    study: /scholar|admission|job-form/,
    identity: /pan-|aadhaar|passport/,
    travel: /travel|vehicle|dl-|licence/,
    studio: /resume|biodata|typing|pdf|document|design|development/,
    business: /fssai|google|udyam/,
    support: /rti|grievance|application/,
  }))
    if (re.test(id)) return key;
  return 'service';
};
export function guide(s, x, d) {
  const t = (...v) => tr(s, ...v),
    label = d.labelEn.toLowerCase();
  const voter = x.id.startsWith('srv-voter-');
  if (voter && /address proof/.test(label))
    return t(
      'Self-attested proof such as a registered rent deed or a water/electricity/gas bill for this address (at least one year). Full Aadhaar, passport or bank records only on ECI.',
      'स्वप्रमाणित पंजीकृत किरायानामा या इसी पते का पानी/बिजली/गैस बिल (कम से कम एक वर्ष)। पूरा आधार, पासपोर्ट या बैंक रिकॉर्ड केवल ECI पर।',
      'Self-attested registered rent deed ya isi pate ka bijli/paani/gas bill (kam se kam 1 saal). Full Aadhaar, bank ya passport sirf ECI par.',
    );
  if (voter && /passport.size/.test(label))
    return t(
      'Recent solo colour photo, white background, full face visible.',
      'सफेद पृष्ठभूमि पर अपनी हाल की रंगीन फोटो। चेहरा पूरा दिखे।',
      'White background par recent colour photo. Sirf aapka poora chehra dikhe.',
    );
  if (x.id === 'srv-bihar-caste-certificate' && /declaration/.test(label))
    return t(
      'RO level — prepare signed Form III. Check the level on RTPS first.',
      'RO स्तर के लिए हस्ताक्षरित फॉर्म III तैयार रखें। पहले RTPS पर स्तर देखें।',
      'RO level ke liye signed Form III taiyar rakhein. Pehle RTPS par level dekhein.',
    );
  if (/handwritten|draft|notes/.test(label))
    return t(
      'A short note describing the requested work. Omit private numbers.',
      'काम का संक्षिप्त विवरण लिखें। निजी नंबर न दें।',
      'Kaam ki short details likh kar bhejein. Private numbers na likhein.',
    );
  if (/passport.size|^photo$/.test(label))
    return t(
      'One recent front-facing photo on a plain light background. No group photos.',
      'हल्के सादे बैकग्राउंड पर सिर्फ़ अपनी सामने से ली गई हाल की फोटो।',
      'Halka plain background, saamne se akeli recent photo. Group photo nahi.',
    );
  if (/address proof|residence proof/.test(label))
    return t(
      'Examples to check first — residence certificate or utility bill showing current address.',
      'पहले पुष्टि करें — निवास प्रमाण पत्र या वर्तमान पते का बिल।',
      'Pehle confirm karein — niwas certificate ya current address wala bill.',
    );
  if (/date of birth|dob proof/.test(label))
    return t(
      'Examples — birth certificate or Class 10 certificate showing date of birth.',
      'उदाहरण — जन्म प्रमाण पत्र या जन्मतिथि वाला 10वीं का प्रमाण पत्र।',
      'Jaise birth certificate ya janm tithi wala 10th certificate.',
    );
  if (/signature/.test(label))
    return t(
      'Sign on plain white paper. Crop out other details.',
      'सफेद कागज पर हस्ताक्षर करें। बाकी विवरण हटा दें।',
      'Safed paper par sign ki clear photo.',
    );
  if (/declaration/.test(label))
    return t(
      'If available, use the signed declaration for this service. Ask for the format first.',
      'संबंधित सेवा का हस्ताक्षरित घोषणा पत्र। पहले प्रारूप पूछें।',
      'Isi service ka signed shapath patra. Format pehle pooch lein.',
    );
  if (/bank/.test(label))
    return t(
      'Only the requested page. Hide balance and transactions.',
      'केवल माँगा पन्ना। बैलेंस और लेनदेन छुपाएँ।',
      'Sirf zaroori page. Balance aur transactions chhupayein.',
    );
  if (/identity|id proof/.test(label))
    return t(
      'Ask which photo ID is accepted before sending, e.g. voter ID or passport.',
      'वोटर आईडी या पासपोर्ट भेजने से पहले मान्यता पूछें।',
      'Voter ID ya passport bhejne se pehle confirm karein.',
    );
  if (/marksheet|certificate|receipt/.test(label))
    return t(
      'Show the issuer, name and date on the relevant page.',
      'संबंधित पन्ने पर जारीकर्ता, नाम और तारीख साफ़ दिखें।',
      'Naam, date aur jaari karne wale ka naam saaf dikhe.',
    );
  return (
    (s.lang === 'hi' ? d.instructionsHi : d.instructionsEn) ||
    t(
      'Send only the relevant page. Show all corners and avoid glare.',
      'केवल संबंधित पन्ना भेजें। चारों कोने दिखें, चमक न हो।',
      'Sirf relevant page bhejein. Chaaron kone dikhein, glare na ho.',
    )
  );
}
export function serviceInfo(s, x, quote, price, title) {
  const t = (...v) => tr(s, ...v),
    req = x.docs.filter((d) => d.required),
    opt = x.docs.filter((d) => !d.required);
  const time = s.lang === 'hi' ? x.estimatedTimeHi : x.estimatedTimeEn;
  const explain = (d) => '• ' + name(s, d) + '\n  ' + guide(s, x, d);
  const lines = [
    '*' + title + '*',
    t('Fee', 'शुल्क', 'Fees') + ' · ' + price,
    time && !/after review|समीक्षा|जाँच/.test(time)
      ? time
      : t('Timing after review', 'जाँच के बाद समय बताएँगे', 'Review ke baad time batayenge'),
    quote
      ? t(
          'Check price and eligibility with Aditya before sending files.',
          'फाइल भेजने से पहले शुल्क और पात्रता पूछें।',
          'Pehle fees aur eligibility confirm karein. Abhi file na bhejein.',
        )
      : req.length
        ? t('*Upload now*', '*ज़रूरी अपलोड*', '*Zaroori uploads*')
        : t(
            'Documents will be confirmed during review.',
            'ज़रूरी दस्तावेज़ जाँच के बाद तय होंगे।',
            'Final documents review ke baad confirm honge.',
          ),
    x.id === 'srv-bihar-caste-certificate' &&
      t(
        'Keep identity, residence and caste/family details ready. The office may request evidence.',
        'पहचान, निवास, जाति और परिवार का विवरण तैयार रखें। कार्यालय प्रमाण माँग सकता है।',
        'Pehchan, niwas, jaati aur parivar ki details taiyar rakhein. Office proof maang sakta hai.',
      ),
    ...req.map(explain),
    opt.length ? t('*Optional uploads*', '*वैकल्पिक अपलोड*', '*Abhi upload optional hai*') : '',
    ...opt.map(explain),
  ];
  const footer =
    (x.portal
      ? '\n' + t('Official list', 'आधिकारिक सूची', 'Official list') + ' · ' + x.portal
      : '') +
    '\n🌐 ' +
    site +
    '/?view=services';

  let body = '';
  for (const l of lines.filter(Boolean)) {
    if (body.length + l.length > 1000 - footer.length) {
      body += '\n' + t('Ask for the full list.', 'पूरी सूची पूछें।', 'Poori list poochhein.');
      break;
    }
    body += l + '\n';
  }
  return body + footer;
}
export const short = (label, n = 24) =>
  label.length <= n
    ? label
    : label
        .slice(0, n - 1)
        .replace(/\s+\S*$/, '')
        .trimEnd() + '…';
export function polish(menu, s, catalog) {
  if (!menu.rows) return menu;
  const t = (...a) => tr(s, ...a);
  const categories = menu.rows.some((r) => r.id.startsWith('cat:'));
  menu.body = categories
    ? t('What do you need help with?', 'आपको किस काम में मदद चाहिए?', 'Kis kaam mein madad chahiye?')
    : t('Choose a service', 'सेवा चुनें', 'Service chunein');
  menu.buttonText = categories
    ? t('Categories', 'श्रेणियाँ', 'Category chunein')
    : t('Services', 'सेवाएँ', 'Service chunein');
  menu.sectionTitle = 'AOC Saathi';
  for (const row of menu.rows) {
    const x = catalog.services.find((v) => v.id === row.id);
    if (x) {
      const full = s.lang === 'hi' ? x.titleHi : x.titleEn;
      row.title = short(full);
      row.description = short(
        [row.description.split(' •')[0], full.length > 24 ? full : ''].filter(Boolean).join(' · '),
        72,
      );
    } else if (row.id.startsWith('cat:')) {
      const key = row.id.slice(4),
        meta = catalog.categories?.[key],
        full = (s.lang === 'hi' && meta?.labelHi) || meta?.labelEn || key.replaceAll('_', ' ');
      row.title = short(full.replace(/Bihar Certificates & Ration/i, 'Bihar Cert. & Ration'));
      const count = catalog.services.filter((x) => (x.category || 'other') === key).length;
      row.description = short(
        count +
          t(count === 1 ? ' service' : ' services', ' सेवाएँ', ' services') +
          (full.length > 24 ? ' · ' + full : ''),
        72,
      );
    } else if (row.id === 'menu:categories')
      row.title = t('All categories', 'सभी श्रेणियाँ', 'Sab categories');
    else
      row.title =
        row.title === 'First page'
          ? t('First page', 'पहला पेज', 'Pehla page')
          : t('Next page', 'अगला पेज', 'Agla page');
  }
  return menu;
}
