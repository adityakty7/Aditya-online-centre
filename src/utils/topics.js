export const fix =
  'correction corrections correct update sudhar sudhaar sudharna sudharwana change badalna galat सुधार सुधारें संशोधन ठीक गलत बदलना अपडेट';
const fresh = 'new fresh first naya nayi nai नया नई नए पहली';
const renew = 'renew renewal renewals navinikaran नवीकरण रिन्यू रिन्यूअल';
const status = 'status track tracking sthiti स्थिति स्टेटस';
const address = 'address shift shifting pata pta niwas पता पते निवास स्थानांतरण';
const duplicate = 'lost duplicate missing reprint khoya kho gum खो गुम डुप्लीकेट डुप्लिकेट रीप्रिंट';
export const name = 'name naam dob birth janam janm जन्म नाम जन्मतिथि';
const form = 'apply bharna bharni bharwana bharwani भरना भरनी भरवाना आवेदन';

// A topic identifies a family of requests. A second, explicit signal can
// narrow it to one task. Prices and availability always come from the catalogue.
export const aadhaar = 'aadhaar aadhar adhar adhaar aadhaarcard aadharcard आधार';
export const topics = [
  ['passport पासपोर्ट', [['passport-appointment']]],
  ['character acharan charitra आचरण चरित्र', [['bihar-character']]],
  ['udid disability दिव्यांगता', [['disability-udid']]],
  ['lagan bhulagan rasid लगान भूलगान रसीद', [['bihar-bhu-lagan']]],
  ['jamabandi जमाबंदी', [['bihar-jamabandi']]],
  ['naksha bhunaksha नक्शा भूनक्शा', [['bihar-bhu-naksha']]],
  ['dlrs survey vanshavali सर्वेक्षण वंशावली', [['bihar-land-survey']]],
  ['bscc बीएससीसी', [['bihar-bscc']]],
  ['kyp sha केवाईपी', [['bihar-kyp-sha']]],
  ['digilocker apaar डिजिलॉकर अपार', [['digilocker-apaar']]],
  ['kisan farmer किसान agriculture कृषि agristack dbt डीबीटी', [
    ['bihar-farmer-id', 'agristack एग्रीस्टैक पहचान'],
    ['bihar-dbt-kisan', 'dbt डीबीटी'],
    ['pm-kisan', 'pm पीएम'],
  ]],
  ['nbpdcl electricity बिजली', [['nbpdcl-electricity']]],
  ['ticket train flight टिकट ट्रेन हवाई', [['travel-ticket']]],
  ['epfo pf uan पीएफ ईपीएफओ यूएएन', [['epfo-pf']]],
  ['ayushman pmjay आयुष्मान', [['ayushman-pmjay']]],
  ['eshram shram श्रम ईश्रम', [['e-shram']]],
  ['udyam msme उद्यम एमएसएमई', [['udyam-msme']]],
  ['maps मैप्स', [['google-business-profile']]],
  ['visiting flex banner विज़िटिंग फ़्लेक्स बैनर', [['shop-design']]],
  [
    aadhaar,
    [
      ['aadhaar-pan-update', 'link linking pan पैन लिंक ' + status, 'status'],
      ['aadhaar-pan-update', address, 'address'],
    ],
  ],
  [
    'pan pancard पैन',
    [
      ['pan-correction-reprint', duplicate, 'reprint'],
      ['pan-correction-reprint', fix + ' ' + name + ' ' + address, 'correction'],
      ['pan-new-provider', fresh + ' ' + form],
    ],
  ],
  [
    'scholarship scholarships scholership scolarship छात्रवृत्ति स्कॉलरशिप chhatravriti chhatravritti छात्रवृति pms nsp',
    [
      ['scholarship-correction-status', status, 'status'],
      ['scholarship-correction-status', fix, 'correction'],
      ['scholarship-admission', 'pms nsp matric मैट्रिक एनएसपी', 'scholarship'],
      ['scholarship-fresh-renewal', fresh + ' ' + renew + ' ' + form],
    ],
  ],
  [
    'admission counselling counseling namankan दाखिला प्रवेश नामांकन ofss',
    [
      ['admission-counselling', 'counselling counseling काउंसलिंग'],
      ['scholarship-admission', 'ofss 11th 11वीं विश्वविद्यालय', 'admission'],
    ],
  ],
  [
    'voter votar epic मतदाता वोटर',
    [
      ['voter-address-form8', address],
      ['voter-correction-form8', fix + ' ' + name],
      ['voter-registration-form6', fresh + ' registration register 6 form6 पंजीकरण'],
    ],
  ],
  [
    'ration rashan राशन',
    [
      ['bihar-ration-member-update', 'member add remove jodna judwana hatana जोड़ना जुड़वाना हटाना सदस्य'],
      ['bihar-ration-correction', fix + ' ' + name + ' ' + address],
      ['bihar-ration-new', fresh],
    ],
  ],
  [
    'rc registrationcard आरसी',
    [
      ['vehicle-rc-duplicate', duplicate],
      ['vehicle-rc-address-change', address],
    ],
  ],
  [
    'fssai food फूड खाद्य',
    [
      ['fssai-renewal', renew],
      ['fssai-new', fresh],
    ],
  ],
  [
    'dl driving licence license learner learning लाइसेंस ड्राइविंग',
    [
      ['learner-licence', 'learner learning लर्नर लर्निंग'],
      ['dl-duplicate', duplicate],
      ['dl-address-change', address],
      ['dl-renewal', renew],
    ],
  ],
  [
    'rti आरटीआई',
    [
      ['central-rti-first-appeal', 'appeal अपील'],
      ['central-rti-drafting', fresh + ' request अनुरोध'],
    ],
  ],
  ['grievance complaint cpgrams shikayat शिकायत', [['cpgrams-grievance']]],
  [
    'land jamin zameen जमीन भूमि mutation dakhil parimarjan परिमार्जन दाखिल खारिज lpc',
    [
      ['bihar-bhu-lagan'],
      ['bihar-jamabandi'],
      ['bihar-bhu-naksha'],
      ['bihar-land-survey'],
      ['bihar-land-lpc', 'lpc possession एलपीसी'],
      ['bihar-land-parimarjan', 'parimarjan परिमार्जन ' + fix],
      ['bihar-land-mutation-application', 'mutation dakhil खारिज दाखिल'],
    ],
  ],
  ['ncl creamy क्रीमी एनसीएल', [['bihar-ncl-certificate']]],
  ['ews ईडब्ल्यूएस', [['bihar-ews-certificate']]],
  ['income aay ay आय', [['bihar-income-certificate']]],
  ['caste jati jaati जाति जातीय', [['bihar-caste-certificate']]],
  [
    'niwas nivas awasiy awasiya aawasiya domicile residence resident residential निवास आवासीय',
    [['bihar-residence-certificate']],
  ],
  ['birth born janam janm जन्म', [['birth-certificate']]],
  ['death mrityu मृत्यु', [['death-certificate']]],
  [
    'certificate certificates praman pramanpatra प्रमाणपत्र प्रमाण',
    [
      ['bihar-income-certificate'],
      ['bihar-caste-certificate'],
      ['bihar-residence-certificate'],
      ['bihar-ews-certificate'],
      ['bihar-ncl-certificate'],
      ['bihar-marriage', 'marriage shadi shaadi vivah शादी विवाह'],
      ['bihar-character'],
      ['disability-udid'],
      ['birth-certificate'],
      ['death-certificate'],
      ['citizen-form-support'],
    ],
  ],
  ['resume résumé cv रिज्यूमे रिज़्यूमे सीवी', [['modern-resume']]],
  ['marriage shadi shaadi शादी विवाह', [['marriage-biodata']]],
  [
    'biodata bio बायोडाटा',
    [
      ['marriage-biodata', 'marriage विवाह शादी'],
      ['modern-resume', 'job naukri नौकरी जॉब'],
    ],
  ],
  ['pdf photo signature resize merge compress पीडीएफ फोटो फ़ोटो हस्ताक्षर', [['pdf-resize-merge']]],
  ['typing letter टाइपिंग पत्र', [['hindi-english-typing']]],
  ['job naukri vacancy exam recruitment ssc परीक्षा नौकरी भर्ती', [['govt-job-form']]],

  ['citizen नागरिक rtps आरटीपीएस', [['citizen-form-support']]],
  ['ecommerce store shop दुकान स्टोर', [['ecommerce']]],
  ['website webpage वेबसाइट', [['website']]],
  ['app android ios ऐप एप', [['app']]],
  ['software billing inventory सॉफ्टवेयर सॉफ़्टवेयर', [['software']]],
];
