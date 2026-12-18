import type { AppView, DigitalService, Language } from '../types';
import { normalizeServiceId } from './rules';

const views: Record<AppView, [string, string]> = {
  home: ['Digital services in Kateya, Bihar', 'कटेया, बिहार में डिजिटल सेवाएँ'],
  services: ['Services, fees and documents', 'सेवाएँ, शुल्क और दस्तावेज़'],
  'service-detail': ['Service details', 'सेवा विवरण'],
  'order-form': ['Start order', 'ऑर्डर शुरू करें'],
  'order-confirmation': ['Order submitted', 'ऑर्डर भेजा गया'],
  'track-order': ['Track order', 'ऑर्डर ट्रैक करें'],
  dashboard: ['My account', 'मेरा खाता'],
  admin: ['Admin', 'प्रबंधन'],
  contact: ['Visit or contact us', 'संपर्क करें'],
  privacy: ['Privacy policy', 'गोपनीयता नीति'],
  terms: ['Terms and cancellations', 'नियम और रद्दीकरण'],
};
import ids from '../data/indexedIds.json';
import { BUSINESS_INFO as centre } from '../config/businessInfo';
import { artworkForService } from './catalogArtwork';

const paths = new Map<string, string>(ids.map(([id, slug]) => [id, slug]));
const base = new Map<AppView, string>([
  ['home', '/'],
  ['services', '/services'],
  ['contact', '/contact'],
  ['privacy', '/privacy'],
  ['terms', '/terms'],
]);
export const origin =
  (
    import.meta.env?.VITE_SITE_ORIGIN ||
    (typeof process !== 'undefined' ? process.env.VITE_SITE_ORIGIN : undefined)
  )?.replace(/\/+$/, '') || 'https://aditya-online-centre-jk87.vercel.app';

export function readRoute(search: string, pathname = '/') {
  const params = new URLSearchParams(search);
  const raw = params.get('view');
  const lang: Language = pathname === '/hi' || pathname.startsWith('/hi/') ? 'hi' : 'en';
  const path = pathname.replace(/^\/hi(?=\/|$)/, '').replace(/\/$/, '') || '/';
  const item = ids.find(([, slug]) => path === '/services/' + slug);
  const page = [...base].find(([, url]) => url === path)?.[0];
  const view: AppView =
    raw && Object.hasOwn(views, raw) ? (raw as AppView) : item ? 'service-detail' : page || 'home';
  return {
    view: view === 'order-confirmation' ? ('track-order' as const) : view,
    lang,
    category: view === 'services' ? params.get('category') || 'all' : 'all',
    serviceId: item?.[0] || normalizeServiceId(params.get('service') || ''),
  };
}
export function routeUrl(view: AppView, id = '', category = 'all', lang: Language = 'en') {
  let path = base.get(view);
  if (view === 'service-detail' && paths.has(id)) path = '/services/' + paths.get(id);
  if (path) {
    const prefix = lang === 'hi' ? '/hi' : '';
    const filter = view === 'services' && category !== 'all' ? '?' + new URLSearchParams({ category }) : '';
    return (prefix && path === '/' ? prefix : prefix + path) + filter;
  }
  const params = new URLSearchParams({ view });
  if ((view === 'service-detail' || view === 'order-form') && id) params.set('service', id);
  return '/?' + params;
}

const copy: Partial<Record<AppView, [string, string]>> = {
  home: [
    'Get help with online forms, PAN, Bihar certificates, scholarships and CVs in Kateya, Gopalganj. Check documents and fees before visiting or applying online.',
    'कटेया, गोपालगंज में ऑनलाइन फॉर्म, पैन कार्ड, बिहार प्रमाणपत्र, छात्रवृत्ति और रिज़्यूमे के लिए सहायता। आवेदन से पहले दस्तावेज़ और शुल्क देखें।',
  ],
  services: [
    'Compare service fees, required documents and estimated times for online applications, certificates and document services in Kateya, Bihar.',
    'कटेया में ऑनलाइन आवेदन, प्रमाणपत्र और दस्तावेज़ सेवाओं के लिए शुल्क, ज़रूरी कागज़ात और अनुमानित समय की तुलना करें।',
  ],
  contact: [
    'Visit Aditya Online Centre near G.A. High School in Kateya, Gopalganj, Bihar. Find directions, opening hours and ways to contact the centre.',
    'कटेया, गोपालगंज में जी.ए. हाई स्कूल के पास आदित्य ऑनलाइन सेंटर का पता, खुलने का समय, फ़ोन नंबर और रास्ता देखें।',
  ],
  privacy: [
    'How Aditya Online Centre handles your application details, uploads and consent to reuse supporting documents. Learn how to request removal.',
    'जानें कि आवेदन और दस्तावेज़ कैसे संभाले जाते हैं, दोबारा उपयोग की अनुमति कैसे वापस लें और फ़ाइल हटाने का अनुरोध कैसे करें।',
  ],
  terms: [
    'Read the terms for online form assistance, service charges, cancellations and refunds at Aditya Online Centre.',
    'आदित्य ऑनलाइन सेंटर की फ़ॉर्म भरने की सेवा, शुल्क, ऑर्डर रद्द करने और रिफंड की शर्तें पढ़ें।',
  ],
};
export function metadata(view: AppView, lang: Language, service: DigitalService | null) {
  const en = lang === 'en',
    detail = view === 'service-detail' ? service : null;
  const publicPage = base.has(view) || !!(detail?.isActive && paths.has(detail.id));
  const name = detail ? (en ? detail.titleEn : detail.titleHi) || detail.titleEn : views[view][en ? 0 : 1];
  const site = en ? centre.businessName : centre.businessNameHi;
  const title = (detail && name.length < 41 ? name + (en ? ' in Kateya' : ' | कटेया') : name) + ' | ' + site;
  const summary = detail ? (en ? detail.descEn : detail.descHi) || detail.descEn : copy[view]?.[en ? 0 : 1];
  const text = (summary || name).replace(/\s+/g, ' ').trim();
  const description = text.length > 162 ? text.slice(0, 159).replace(/\s+\S*$/, '') + '…' : text;
  const url = (l: Language) => origin + routeUrl(view, detail?.id, 'all', l);
  const canonical = url(lang);
  const image = origin + (detail ? artworkForService(detail).cover : '/aditya-share-03.jpg');
  const imageAlt = detail ? name : site + (en ? ' — Kateya, Gopalganj, Bihar' : ' — कटेया, गोपालगंज, बिहार');
  const shareTitle = view === 'home' ? site + ' | ' + name : title;
  const tags: Record<string, string> = {
    description,
    robots: publicPage ? 'index,follow,max-image-preview:large' : 'noindex,nofollow',
  };
  const links: Record<string, string> = {};
  const graph: object[] = [];
  if (publicPage) {
    Object.assign(tags, {
      'og:title': shareTitle,
      'og:description': description,
      'og:url': canonical,
      'og:locale': en ? 'en_IN' : 'hi_IN',
      'og:type': 'website',
      'og:site_name': site,
      'og:image': image,
      'og:image:alt': imageAlt,
      ...(!detail && {
        'og:image:type': 'image/jpeg',
        'og:image:width': '1200',
        'og:image:height': '630',
      }),
      'twitter:card': 'summary_large_image',
      'twitter:image:alt': imageAlt,
      'twitter:title': shareTitle,
      'twitter:description': description,
      'twitter:image': image,
    });
    Object.assign(links, { canonical, 'en-IN': url('en'), 'hi-IN': url('hi'), 'x-default': url('en') });
    const business = { '@id': origin + '/#centre' },
      website = { '@id': origin + '/#website' };
    graph.push(
      {
        ...business,
        '@type': 'LocalBusiness',
        name: centre.businessName,
        alternateName: centre.businessNameHi,
        url: origin + '/',
        image: origin + centre.logoUrl,
        telephone: '+91' + centre.phone,
        address: {
          '@type': 'PostalAddress',
          streetAddress: centre.addressEn.split(', Kateya')[0],
          addressLocality: 'Kateya',
          addressRegion: 'Bihar',
          addressCountry: 'IN',
          postalCode: '841437',
        },
        openingHours: 'Mo-Sa 08:00-20:00',
        hasMap: centre.googleMapsUrl,
      },
      {
        ...website,
        '@type': 'WebSite',
        url: origin + '/',
        name: centre.businessName,
        inLanguage: ['en-IN', 'hi-IN'],
        publisher: business,
      },
      {
        '@type': view === 'contact' ? 'ContactPage' : view === 'services' ? 'CollectionPage' : 'WebPage',
        '@id': canonical + '#page',
        name: title,
        url: canonical,
        description,
        inLanguage: lang + '-IN',
        isPartOf: website,
        about: detail ? { '@id': canonical + '#service' } : business,
      },
    );
    if (detail)
      graph.push(
        {
          '@type': 'Service',
          '@id': canonical + '#service',
          name,
          url: canonical,
          description,
          image,
          provider: business,
          areaServed: 'Kateya, Gopalganj, Bihar',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            [site, origin + routeUrl('home', '', 'all', lang)],
            [en ? 'Services' : 'सेवाएँ', origin + routeUrl('services', '', 'all', lang)],
            [name, canonical],
          ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
        },
      );
  }
  return { title, tags, links, graph };
}
export function pageMeta(view: AppView, lang: Language, service: DigitalService | null) {
  const { title, tags, links, graph } = metadata(view, lang, service);
  document.title = title;
  document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
  const add = (el: HTMLElement) => {
    el.dataset.seo = '';
    document.head.appendChild(el);
  };
  for (const [key, value] of Object.entries(tags)) {
    const el = document.createElement('meta');
    el.setAttribute(key.startsWith('og:') ? 'property' : 'name', key);
    el.content = value;
    add(el);
  }
  for (const [key, url] of Object.entries(links)) {
    const el = document.createElement('link');
    el.href = url;
    el.rel = key === 'canonical' ? 'canonical' : 'alternate';
    if (key !== 'canonical') el.hreflang = key;
    add(el);
  }
  if (graph.length) {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    add(el);
  }
}
