import { CentreMap } from './StudioLooks';
import { Words } from './Motion';
import React from 'react';
import { ArrowRight, ChevronsLeftRight, Clock, Download, IndianRupee, Languages, MapPin, MessageCircle, Phone, Store, Star } from 'lucide-react';
import { BUSINESS_INFO as centre } from '../config/businessInfo';
import { catalogueCounts, enquiries, startingFee } from '../data/studioServices';
import { customerReviews, reviewText } from '../data/reviews';
import { freeToolCount } from './HomeTools';
import type { HomeProps } from './HomeDiscovery';

const examples = [
  ['resume','Resume','रिज़्यूमे','resume_biodata'],
  ['biodata','Biodata','बायोडाटा','resume_biodata'],
  ['photos','Passport photos','पासपोर्ट फ़ोटो','pdf_tools'],
  ['forms','Application form','आवेदन फ़ॉर्म','govt_job_assistance'],
];

export function CompareWork({ en, browse }: Pick<HomeProps, 'en' | 'browse'>) {
  const [index, setIndex] = React.useState(0);
  const [percent, setPercent] = React.useState(42);
  const current = examples[index];
  return <section className="paper-section compare-work">
    <div><h2>{en ? 'Before & after' : 'पहले और बाद में'}</h2>
      <p>{en ? 'Drag the divider to compare a draft with a finished sample.' : 'ड्राफ़्ट और तैयार नमूने की तुलना के लिए बीच की रेखा खिसकाएँ।'}</p>
      <div className="home-pills">{examples.map((item,n) =>
        <button key={item[0]} aria-pressed={index === n} onClick={() => {setIndex(n); setPercent(42);}}>{item[en ? 1 : 2]}</button>)}</div>
      <button className="paper-btn primary" onClick={() => browse(current[3])}>{en ? 'See services' : 'सेवाएँ देखें'} <ArrowRight size={17}/></button>
    </div>
    <div className="comparison" data-sample={current[0]}>
      <img width="560" height="560" loading="lazy" src={'/assets/paper-studio/' + current[0] + '.webp'} alt={en ? current[1] + " after formatting at Aditya Online Centre, Kateya" : "कटेया केंद्र पर तैयार नमूना — " + current[2]}/>
      <div className="rough" style={{clipPath:'inset(0 ' + (100-percent) + '% 0 0)'}}>
        {index === 2 ? <img width="560" height="560" loading="lazy" src="/assets/paper-studio/photos.webp" alt={en ? "Passport photo before editing" : "संपादन से पहले की पासपोर्ट फ़ोटो"}/> :
          <div>{[
            'RESUME\n\nName __________\nEducation ______________\nSkills ____________\nExperience ______________',
            'BIODATA\n\nName ___________\nEducation ___________\nOccupation ___________\nFamily ________________',
            '', 'APPLICATION\n\nFull name ____________\nAddress _________________\nDistrict ___________\nSignature __________',
          ][index]}</div>}
      </div>
      <span>{en ? 'Draft' : 'ड्राफ़्ट'}</span><span>{en ? 'Sample' : 'नमूना'}</span>
      <i style={{left:percent+'%'}}><ChevronsLeftRight/></i>
      <input type="range" value={percent} onChange={e => setPercent(+e.target.value)} aria-label={en ? 'Compare draft and sample' : 'ड्राफ़्ट और नमूने की तुलना'}/>
    </div>
  </section>;
}

export function Development({ en, browse }: Pick<HomeProps, 'en' | 'browse'>) {
  const [portfolio, setPortfolio] = React.useState(0);
  const concepts = [
    { image: 'digital-shop', label: en ? 'Store concept' : 'स्टोर का नमूना', alt: en ? 'Pottery store design on laptop and phones' : 'लैपटॉप और फ़ोन पर मिट्टी के बर्तनों का स्टोर' },
    { image: 'centre-site', label: en ? 'Aditya Online Centre' : 'आदित्य ऑनलाइन सेंटर', alt: en ? 'Aditya Online Centre homepage for digital services in Kateya' : 'आदित्य ऑनलाइन सेंटर, कटेया की डिजिटल सेवाओं का होमपेज' },
  ];
  const strip = React.useRef<HTMLDivElement>(null);
  return <section className="web-showcase"  id="digital-studio"><div className="paper-wrap">
    <div><div className="studio-sign">Aditya Web Studio</div>
      <h2><Words text={en ? 'Your business, online.' : 'आपका व्यवसाय, ऑनलाइन।'}/></h2>
      {enquiries.filter(q => q.artworkPosition).sort((a,b) => (a.startingPrice ?? Infinity) - (b.startingPrice ?? Infinity)).map(q =>
        <button key={q.id} onClick={() => browse(q.category)}>
          {q.title[en ? 0 : 1]}<strong>{q.startingPrice ? startingFee(q.startingPrice,en) : en ? 'Get a quote' : 'शुल्क पूछें'} <ArrowRight size={16}/></strong>
        </button>)}
      <a href={centre.whatsappUrl + '?text=' + encodeURIComponent(en ? 'I would like to discuss a website or app project.' : 'मुझे वेबसाइट या ऐप के बारे में बात करनी है।')} className="paper-btn">{en ? 'Discuss your project' : 'प्रोजेक्ट पर बात करें'}</a>
    </div>
    <figure>
      <div className="portfolio-strip" tabIndex={0} role="region" aria-label={en?'Website portfolio':'वेबसाइट के नमूने'}
        ref={strip} onScroll={e=>{
          const el=e.currentTarget;
          setPortfolio(Math.round(el.scrollLeft/Math.max(el.clientWidth,1)));
        }}>
        {concepts.map((sample,i)=><div key={sample.image}>
          <div className="project-title"><span>0{i+1} / 0{concepts.length}</span>{sample.label}</div>
          <div className="project-display"><img loading="lazy" decoding="async" width="1152" height="768"
            srcSet={`/assets/tiles/${sample.image}-480.webp 480w, /assets/tiles/${sample.image}-768.webp 768w, /assets/paper-studio/${sample.image}.webp 1152w`}
            sizes="auto, (max-width: 900px) 92vw, 560px" src={'/assets/paper-studio/' + sample.image + '.webp'} alt={sample.alt}/></div>
        </div>)}
      </div>
      <figcaption>{concepts.map((sample,i)=>
        <button key={sample.image} aria-pressed={i===portfolio} onClick={()=>{
          if(strip.current) strip.current.scrollTo({left:strip.current.clientWidth*i});
        }}>{sample.label} <ArrowRight size={15}/></button>
      )}</figcaption>
    </figure>
  </div></section>;
}

const features = [
  [IndianRupee,'Fees shown upfront','शुल्क पहले देखें'],
  [Languages,'Hindi & English','हिन्दी और अंग्रेज़ी'],
  [Clock,'Order tracking','ऑर्डर ट्रैकिंग'],
  [Download,'Digital downloads','डिजिटल डाउनलोड'],
  [MessageCircle,'WhatsApp support','WhatsApp सहायता'],
  [Store,'In-person help in Kateya','कटेया में केंद्र पर मदद'],
] as const;

export function CentreStory({ en, services, navigate, catalogReady }: Pick<HomeProps, 'en' | 'services'> & { navigate: () => void; catalogReady: boolean }) {
  const counts = catalogueCounts(services);
  return <>
    <section className="paper-section home-benefits">
      <h2>{en ? 'Why choose Aditya?' : 'आदित्य को क्यों चुनें?'}</h2>
      <div>{features.map(([Icon, title, hi]) => <span key={title}><Icon/>{en ? title : hi}</span>)}</div>
    </section>
    <section className="centre-counts" aria-label={en ? 'Centre statistics' : 'केंद्र की जानकारी'}>
      <div>
        <strong>{catalogReady ? counts.services : '—'}</strong>
        {en ? 'Services' : 'सेवाएँ'}
      </div>
      <div><strong>{catalogReady ? counts.categories : '—'}</strong>{en ? 'Categories' : 'श्रेणियाँ'}</div>
      <div><strong>{freeToolCount}</strong>{en ? 'Free tools' : 'मुफ़्त टूल'}</div>
      {catalogReady && <p>{en
        ? `${counts.enquiries} additional enquiries`
        : `पूछताछ के ${counts.enquiries} अतिरिक्त विकल्प`}</p>}
    </section>
    <section className="paper-section founder">
      <img decoding="async" srcSet={`/assets/tiles/founder-360.webp 360w, ${centre.ownerPhotoUrl} 640w`}
        sizes="auto, (max-width: 600px) 90vw, 360px" src={centre.ownerPhotoUrl} width="640" height="640" loading="lazy" alt={en ? centre.ownerNameEn + ", founder of Aditya Online Centre in Kateya, Bihar" : centre.ownerNameHi + ", आदित्य ऑनलाइन सेंटर, कटेया, बिहार के संस्थापक"}/>
      <div><p>{en ? 'Founder · Kateya, Bihar' : 'संस्थापक · कटेया, बिहार'}</p>
        <h2>{en ? centre.ownerNameEn : centre.ownerNameHi}</h2>
        <p>{en ? 'I help students, families and local businesses with online applications, documents and websites. Bring your paperwork to our Kateya centre or start online from your phone.' : 'मैं विद्यार्थियों, परिवारों और स्थानीय व्यवसायों की ऑनलाइन आवेदन, दस्तावेज़ और वेबसाइट बनाने में मदद करता हूँ। आप कटेया केंद्र पर आ सकते हैं या अपने फ़ोन से शुरुआत कर सकते हैं।'}</p>
        <button className="paper-btn" onClick={navigate}>{en ? 'Contact Aditya' : 'आदित्य से संपर्क करें'} <ArrowRight size={17}/></button>
      </div>
    </section>
    <Reviews en={en}/>
  </>;
}

function Reviews({ en }: { en: boolean }) {
  const published = customerReviews.filter(review => review.publishedOn);
  const [publish, setPublish]=React.useState(false);
  const [stars, setStars] = React.useState(0);
  const message = en ? 'My experience at Aditya Online Centre' : 'आदित्य ऑनलाइन सेंटर में मेरा अनुभव';
  return <section className="paper-section">
    <h2>{en ? 'Customer reviews' : 'ग्राहकों के अनुभव'}</h2>
    {published.length > 0 && (
      <div className="review-row">
        {published.map(review => (
          <figure key={review.id}>
            <div role="img" aria-label={en ? review.rating + ' out of 5 stars' : '5 में से ' + review.rating + ' स्टार'}>
              {Array.from({ length: review.rating }, (_, i) => (
                <Star key={i} size={17} fill="currentColor" aria-hidden="true"/>
              ))}
            </div>
            <blockquote lang={!en && !review.quote.hi ? 'en' : undefined}>
              {reviewText(review.quote, en)}
            </blockquote>
            <figcaption>
              {reviewText(review.name, en)}
              <small>{reviewText(review.location, en)} · {reviewText(review.serviceUsed, en)}</small>
            </figcaption>
          </figure>
        ))}
      </div>
    )}
    <div className="review-invite">
      <div><h3>{en ? 'How was your experience?' : 'आपका अनुभव कैसा रहा?'}</h3>
        <p>{en ? 'Choose a rating and share your feedback with Aditya on WhatsApp.' : 'रेटिंग चुनें और WhatsApp पर आदित्य को अपनी राय भेजें।'}</p>
        <label className="review-permission"><input type="checkbox" checked={publish} onChange={e=>setPublish(e.target.checked)}/>{en?'You may publish my feedback anonymously (optional).':'मेरी राय बिना नाम के प्रकाशित कर सकते हैं (वैकल्पिक)।'}</label>
      </div>
      <div className="rating">
        {[1,2,3,4,5].map(n => <button key={n} onClick={() => setStars(n)} aria-pressed={stars === n} aria-label={n + ' / 5'}>
          <Star fill={n <= stars ? 'currentColor' : 'none'}/>
        </button>)}
      </div>
      <a className="paper-btn primary" href={centre.whatsappUrl + '?text=' + encodeURIComponent(message + (stars ? ' · ' + stars + '/5' : '') + (publish?(en?' · Anonymous publication permitted':' · बिना नाम प्रकाशन की अनुमति'):(en?' · Private feedback':' · निजी राय')) + ' — ')}>
        {en ? 'Write a review' : 'समीक्षा लिखें'}
      </a>
    </div>
  </section>;
}

export function VisitCentre({ en }: { en: boolean }) {
  const [time, setTime] = React.useState(Date.now);
  React.useEffect(() => {
    const id = window.setInterval(() => setTime(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const india = new Date(time + 330 * 60000);
  const open = india.getUTCDay() !== 0 && india.getUTCHours() >= 8 && india.getUTCHours() < 20;
  return <section className="paper-visit">
    <div><h2>{en ? 'Visit the centre' : 'केंद्र पर आएँ'}</h2>
      <p><MapPin size={18}/>{en ? centre.addressEn : centre.addressHi}</p>
      <p><Clock size={18}/>{en ? centre.workingDaysEn : centre.workingDaysHi}</p>
      <strong data-open={open} role="status">{open ? (en ? 'Open now' : 'अभी खुला है') : (en ? 'Closed now' : 'अभी बंद है')}</strong>
      <div className="paper-actions">
        <a className="paper-btn primary" href={centre.googleMapsUrl} target="_blank" rel="noreferrer" data-testid="home-google-maps-btn">{en ? 'Directions' : 'रास्ता देखें'}</a>
        <a className="paper-btn" href={'tel:+91'+centre.phone}><Phone size={16}/>{en ? 'Call' : 'कॉल'}</a>
        <a className="paper-btn" href={centre.whatsappUrl}>WhatsApp</a>
      </div>
    </div>
    <CentreMap en={en}/>
  </section>;
}
