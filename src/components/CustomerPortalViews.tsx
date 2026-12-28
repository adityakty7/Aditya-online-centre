import {displayFee,feePending,attention,guidance,matchesOrder,selectedRecord,paymentNote,showPayment} from '../utils/orderCare';
import {autoUpload,uploadProblem} from '../utils/autoUpload';
import {business,type Offer} from '../utils/business'
import {Rewards} from './Rewards';
import {OrderBill} from './OrderBill';
import {DocumentPermission} from './DocumentPermission';
import {ServicePolicy} from './ServicePolicy';
import React from 'react';
import {
  AppView,
  CenterSettings,
  Language,
  OrderFile,
  OrderStatusEvent,
  ServiceOrder,
  UserProfile,
} from '../types';
import {
  buildDynamicUpiUri,
  buildOrderWhatsAppDispatchUrl,
  canCustomerCancelOrder,
  canCustomerSubmitUtr,
  generateQrMatrix,
  isSafeDataUrl,
  sanitizeString,
  validateUploadedFile,
  validateUpiUtr,
} from '../utils/rules';
import {
  DEMO_SAMPLE_FILES,
  DEMO_SAMPLE_HISTORY,
  DEMO_SAMPLE_ORDERS,
} from '../data/initialCatalog';
import { BUSINESS_INFO } from '../config/businessInfo';
import { BrandLogo } from './BrandLogo';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Download,
  CreditCard,
  FileText,
  User, LogOut, Gift, Package,
  ShieldAlert,
  XCircle,
  Send,
  Upload,
  ArrowUpRight,
  Plus,
  MessageCircle,
  Volume2,
} from 'lucide-react';

const trackingCopy: Record<ServiceOrder['status'], [string, string, string]> = {
  'Submitted': ['आवेदन मिला', 'Pay the order fee before work begins. If you have already paid, wait for verification.', 'काम शुरू होने से पहले शुल्क जमा करें। भुगतान कर चुके हैं तो पुष्टि का इंतज़ार करें।'],
  'Under Review': ['जाँच जारी है', 'The centre is checking your documents.', 'केंद्र आपके दस्तावेज़ जाँच रहा है।'],
  'Awaiting Payment': ['भुगतान की प्रतीक्षा', 'Check the payment details below. If you have paid, submit your reference.', 'नीचे भुगतान विवरण देखें। भुगतान हो चुका है तो उसका रेफ़रेंस भेजें।'],
  'Payment Verification': ['भुगतान की जाँच', 'The centre will verify your payment reference.', 'केंद्र आपके भुगतान रेफ़रेंस की जाँच करेगा।'],
  'In Progress': ['काम जारी है', 'The centre is working on your request.', 'केंद्र आपके आवेदन पर काम कर रहा है।'],
  'Needs Customer Information': ['आपकी जानकारी चाहिए', 'Read the centre’s request below and reply.', 'नीचे केंद्र का संदेश पढ़ें और जवाब दें।'],
  'Completed': ['काम पूरा हुआ', 'Check the delivery section for your finished files.', 'अपनी तैयार फ़ाइलों के लिए नीचे डिलीवरी सेक्शन देखें।'],
  'Delivered': ['डिलीवर हो गया', 'You can find the delivered files below.', 'डिलीवर की गई फ़ाइलें नीचे देखें।'],
  'Cancelled': ['ऑर्डर रद्द है', 'No further action is needed for this order.', 'इस ऑर्डर पर अब कोई कार्रवाई ज़रूरी नहीं है।'],
};

// Only show milestones that actually occurred. A request for information or
// a cancellation can happen at more than one point in the order.
function ProgressTrail({order,events,en}:{order:ServiceOrder;events:OrderStatusEvent[];en:boolean}) {
  const icons:Record<ServiceOrder['status'],typeof Clock>={
    Submitted:FileText,'Under Review':Search,'Awaiting Payment':CreditCard,
    'Payment Verification':CreditCard,'In Progress':Clock,'Needs Customer Information':MessageCircle,
    Completed:CheckCircle2,Delivered:Download,Cancelled:XCircle,
  };
  const statuses=[...events].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)).map(ev=>ev.status);
  statuses.push(order.status);
  const steps=statuses.filter((status,i)=>i===0||status!==statuses[i-1]);
  const trail = React.useRef<HTMLOListElement>(null);
  React.useLayoutEffect(() => {
    // Keep the newest status visible without moving the page.
    if (trail.current) trail.current.scrollLeft = trail.current.scrollWidth;
  }, [steps.length, order.status, en]);
  return <ol ref={trail} className="progress-trail" tabIndex={0} aria-label={en?'Order progress':'ऑर्डर की प्रगति'}>
    {steps.map((status,i)=>{
      const Icon=icons[status]||Clock;
      return <li key={i+status} data-status={status} aria-current={i===steps.length-1?'step':undefined}>
        <span><Icon size={18}/></span>{en?status:trackingCopy[status]?.[0]||status}
      </li>;
    })}
  </ol>;
}

interface CustomerPortalViewsProps {
  mode: 'track-order' | 'dashboard';
  lang: Language;
  orders: ServiceOrder[];
  onReorder:(id:string)=>void;
  orderFiles: Record<string, OrderFile[]>;
  orderHistory: Record<string, OrderStatusEvent[]>;
  selectedOrderNumber: string;
  onSelectOrderNumber: (orderNumber: string) => void;
  userProfile: UserProfile | null;
  verifiedCustomerId?: string;
  openAccount: () => void;
  settings: CenterSettings;
  onLogout: () => Promise<boolean>;
  accountName: string;
  profileFailed: boolean;
  onSaveProfile: (updated: {
    displayName: string;
    phone: string;
    villageOrTown: string;
    preferredLanguage: Language;
  }) => Promise<void>;
  onSubmitUpiPayment: (
    order: ServiceOrder,
    utr: string,
    receiptFile?: {
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      dataUrl: string;
    }
  ) => Promise<void>;
  onSubmitCustomerInfoReply: (
    order: ServiceOrder,
    reply: string, replacement?: {fileName:string;mimeType:string;sizeBytes:number;dataUrl:string}
  ) => Promise<void>;
  onCancelOrder: (order: ServiceOrder) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export const CustomerPortalViews: React.FC<CustomerPortalViewsProps> = ({
  mode,
  lang,
  orders,
  orderFiles,
  orderHistory,
  selectedOrderNumber,
  onSelectOrderNumber, onReorder,
  userProfile,
  verifiedCustomerId,
  openAccount,
  settings,
  onSaveProfile, onLogout, accountName, profileFailed,
  onSubmitUpiPayment,
  onSubmitCustomerInfoReply,
  onCancelOrder,
  onNavigate,
}) => {
  const [showSample, setShowSample] = React.useState(false);
  const [lookupInput, setLookupInput] = React.useState(
    selectedOrderNumber || (orders[0]?.orderNumber ?? '')
  );
  const [utrInvalid,setUtrInvalid]=React.useState(false);
  const utrRef=React.useRef<HTMLInputElement>(null);
  const [utrInput, setUtrInput] = React.useState('');
  const utrCheck=validateUpiUtr(utrInput);
  const [receiptUpload, setReceiptUpload] = React.useState<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  } | null>(null);
  const [infoReplyInput, setInfoReplyInput] = React.useState('');
  const [feedbackMsg, setFeedbackMsg] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [panel,setPanel] = React.useState('profile');
  const [filter,setFilter]=React.useState('all');
  const [query,setQuery]=React.useState('');
  const [bill,setBill]=React.useState('');
  const [saving,setSaving] = React.useState(false);
  const [leaving,setLeaving] = React.useState(false);
  const [logoutError,setLogoutError] = React.useState(false);
  const [profName, setProfName] = React.useState(
    userProfile?.displayName || ''
  );
  const [profPhone, setProfPhone] = React.useState(userProfile?.phone || '');
  const [profLocation, setProfLocation] = React.useState(
    userProfile?.villageOrTown || 'Kateya, Gopalganj'
  );

  React.useEffect(() => {
    if (selectedOrderNumber) {
      setLookupInput(selectedOrderNumber);
    } else if (!lookupInput && orders.length > 0) {
      setLookupInput(orders[0].orderNumber);
    }
  }, [selectedOrderNumber, orders]);

  React.useEffect(() => {
    if (userProfile) {
      setProfName(userProfile.displayName);
      setProfPhone(userProfile.phone);
      setProfLocation(userProfile.villageOrTown);
    }
  }, [userProfile]);

  const activeOrder = verifiedCustomerId
    ? selectedRecord(orders,selectedOrderNumber,verifiedCustomerId)
    : DEMO_SAMPLE_ORDERS.find(o=>o.orderNumber===selectedOrderNumber.trim().toUpperCase());
  const actionLock=React.useRef(false);
  const orderVersion=React.useRef(0);
  React.useEffect(()=>{orderVersion.current++;},[activeOrder?.id]);









  const [upload,attach]=React.useState<File>()
  const [sending,send]=React.useState(false)
  const [retrying,retry]=React.useState(false)
  const [,refresh]=React.useReducer(x=>x+1,0)
  const retryKey='retry-'+activeOrder?.id
  let offer:Offer|undefined
  try{offer=JSON.parse(sessionStorage.getItem(retryKey)||'null')}catch{}
  const held=!!offer&&activeOrder?.customerId===verifiedCustomerId&&activeOrder?.status==='Submitted'&&activeOrder?.paymentStatus==='Unpaid'&&activeOrder.priceInr===offer.price
  const canPayOrder = Boolean(!held && settings.isUpiConfigured && verifiedCustomerId && activeOrder &&
    activeOrder.customerId === verifiedCustomerId && !feePending(activeOrder) &&
    activeOrder.paymentMode !== 'Pay at Shop Counter' &&
    activeOrder.priceInr > 0);
  const isDemoOrder = DEMO_SAMPLE_ORDERS.some((order) => order.orderNumber === activeOrder?.orderNumber);

  React.useEffect(() => {
    attach(undefined);setInfoReplyInput('');setUtrInput('');setUtrInvalid(false);
    setReceiptUpload(null);
    setFeedbackMsg(null);
  }, [activeOrder?.id]);

  const [processing,setProcessing]=React.useState(false);
  const uploadsVersion=React.useRef(0);
  React.useEffect(()=>{uploadsVersion.current++;setProcessing(false)},[activeOrder?.id]);
  async function prepareUpload(e: React.ChangeEvent<HTMLInputElement>,receipt:boolean){
    const raw=e.target.files?.[0];
    if(!raw)return;
    if(receipt)e.currentTarget.value='';
    const version=++uploadsVersion.current;
    setProcessing(true);setFeedbackMsg(null);
    if(receipt)setReceiptUpload(null);else attach(undefined);
    try{
      const file=await autoUpload(raw);
      if(version!==uploadsVersion.current)return;
      const valid=validateUploadedFile(file);
      if(!valid.valid)throw Error('size');
      if(!receipt){attach(file);return}
      const dataUrl=await new Promise<string>((resolve,reject)=>{
        const r=new FileReader();r.onload=()=>resolve(String(r.result));
        r.onerror=r.onabort=()=>reject(Error('read'));r.readAsDataURL(file)
      });
      if(version===uploadsVersion.current)setReceiptUpload({fileName:sanitizeString(file.name,140),mimeType:file.type,sizeBytes:file.size,dataUrl});
    }catch(err){
      if(version===uploadsVersion.current){
        e.target.value='';
        setFeedbackMsg({type:'error',text:uploadProblem(err,lang==='en')});
      }
    }finally{if(version===uploadsVersion.current)setProcessing(false)}
  }

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(processing||actionLock.current||!activeOrder||!canPayOrder||!canCustomerSubmitUtr(activeOrder.status,activeOrder.paymentStatus))return;
    setFeedbackMsg(null);
    if (!utrCheck.valid) {
      setUtrInvalid(true);
      utrRef.current?.focus();
      return;
    }
    actionLock.current=true;setSaving(true);
    const version=orderVersion.current;
    try {
      await onSubmitUpiPayment(
        activeOrder,
        utrInput.trim(),
        receiptUpload || undefined
      );
      if(version!==orderVersion.current)return;
      setUtrInput('');
      setReceiptUpload(null);
      setFeedbackMsg({
        type: 'success',
        text:
          lang === 'en'
            ? 'UPI transaction reference submitted. Payment remains Pending Verification until checked by the admin.'
            : 'UPI ट्रांजेक्शन नंबर दर्ज हो गया है। एडमिन द्वारा जांच किए जाने तक भुगतान सत्यापन लंबित रहेगा।',
      });
    } catch (err) {
      if(version!==orderVersion.current)return;
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Payment submission failed.',
      });
    } finally {actionLock.current=false;setSaving(false)}
  };

  const handleInfoReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setFeedbackMsg(null);
    const cleanReply = sanitizeString(infoReplyInput, 950);
    if (!cleanReply) {
      setFeedbackMsg({
        type: 'error',
        text:
          lang === 'en'
            ? 'Please enter the requested information before submitting.'
            : 'कृपया सबमिट करने से पहले मांगी गई जानकारी लिखें।',
      });
      return;
    }
    if(sending||processing||actionLock.current)return;
    const version=orderVersion.current;
    actionLock.current=true;
    try {

      send(true)
      let replacement
      if(upload){
        const valid=validateUploadedFile({name:upload.name,type:upload.type,size:upload.size})
        if(!valid.valid||upload.size>524288)throw Error(valid.errorEn||'Maximum 512 KB')
        const dataUrl=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=r.onabort=()=>reject(Error('Cannot read file'));r.readAsDataURL(upload)})
        replacement={fileName:sanitizeString(upload.name,140),sizeBytes:upload.size,mimeType:upload.type,dataUrl}
      }
      await onSubmitCustomerInfoReply(activeOrder, cleanReply,replacement);
      if(version!==orderVersion.current)return;
      attach(undefined)
      setInfoReplyInput('');
      setFeedbackMsg({
        type: 'success',
        text:
          lang === 'en'
            ? 'Information submitted to Aditya Online Centre.'
            : 'जानकारी भेज दी गई है।',
      });
    } catch (err) {
      if(version!==orderVersion.current)return;
      setFeedbackMsg({
        type: 'error',
        text: lang==='en'?'Could not send. Check the file and order status.':'भेज नहीं सके। फ़ाइल और ऑर्डर की स्थिति जाँचें।',
      });
    }finally{actionLock.current=false;send(false)}
  };

  // ============================================================================
  // MODE: CUSTOMER PORTAL & ORDER LEDGER
  // ============================================================================
  const en = lang === 'en';
  if (!verifiedCustomerId && (mode === 'dashboard' || !showSample)) {
    return <section className="paper-wrap portal-welcome">
      <div>
        <p className="desk-kicker">{en ? 'Customer portal' : 'ग्राहक पोर्टल'}</p>
        <h1>{mode === 'track-order'
          ? (en ? 'Track your order' : 'अपना ऑर्डर ट्रैक करें')
          : (en ? 'Your account' : 'आपका खाता')}</h1>
        <p>{en ? 'Sign in with the Google account you used for your order. You can check its status, view payment details and download your files.'
          : 'ऑर्डर करते समय इस्तेमाल किए गए Google खाते से लॉगिन करें। यहाँ आप ऑर्डर की स्थिति और भुगतान का विवरण देख सकते हैं और अपनी फ़ाइलें डाउनलोड कर सकते हैं।'}</p>
        <div className="paper-actions">
          <button className="paper-btn primary" onClick={openAccount}>
            {en ? 'Sign in to your account' : 'खाते में लॉगिन करें'} <ArrowUpRight size={18}/>
          </button>
          <a className="paper-btn" href="https://wa.me/918092176216?text=Hi">{en?'Ordered on WhatsApp? Open Saathi':'WhatsApp से ऑर्डर किया? साथी खोलें'}</a>
          {mode === 'track-order' && <button className="paper-btn" data-testid="track-sample-order-chip" onClick={() => {
            onSelectOrderNumber(DEMO_SAMPLE_ORDERS[0].orderNumber);
            setShowSample(true);
          }}>{en ? 'View a sample order' : 'ऑर्डर का नमूना देखें'}</button>}
        </div>
      </div>
      <ol className="portal-steps">
        <li><FileText/><span>{en ? 'Order received' : 'ऑर्डर मिला'}</span></li>
        <li><Clock/><span>{en ? 'Work in progress' : 'काम जारी है'}</span></li>
        <li><Download/><span>{en ? 'Files ready to download' : 'फ़ाइलें डाउनलोड के लिए तैयार'}</span></li>
      </ol>
    </section>;
  }

  if (mode === 'dashboard') {
    const pending=orders.filter(o=>attention(o));
    const visible=orders.filter(o=>matchesOrder(o,query)&&(filter==='all'||(filter==='action'&&attention(o))||(filter==='files'&&o.hasDeliverable)||filter==='bill'));
    const filters=[['all',en?'All':'सभी'],['action',en?'Needs you':'आपका काम'],['files',en?'Files':'फ़ाइलें'],['bill',en?'Bills':'बिल']];
    const actionLabels={reply:en?'Reply to the centre':'केंद्र को जवाब दें',review:en?'Check payment reference':'लेनदेन नंबर जाँचें',fee:en?'Review fee':'शुल्क देखें','':''};
    const name = userProfile?.displayName || accountName || (en ? 'My account' : 'मेरा खाता');
    const tabs = [
      { id: 'profile', title: en ? 'Profile' : 'प्रोफ़ाइल', Icon: User },
      { id: 'orders', title: en ? 'My orders' : 'मेरे ऑर्डर', Icon: Package },
      { id: 'rewards', title: en ? 'Refer & earn' : 'रेफ़र करें', Icon: Gift },
    ];
    return (
      <div className="account-hub">
        <section className="editorial-dark-grid text-white">
          <div className="mx-auto max-w-3xl px-4 py-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-200">
                {en ? 'My account' : 'मेरा खाता'}
              </span>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-4 text-sm font-bold"
                disabled={leaving}
                onClick={async () => {
                  setLeaving(true);
                  try {
                    if (await onLogout()) return;
                  } catch {}
                  setLeaving(false);
                  setLogoutError(true);
                }}
              >
                <LogOut size={16} />
                {en ? 'Log out' : 'लॉग आउट'}
              </button>
            </div>
            {logoutError && (
              <p role="alert">
                {en ? 'Logout failed. Please try again.' : 'लॉग आउट नहीं हुआ। फिर कोशिश करें।'}
              </p>
            )}
            <div className="flex items-center gap-3">
              <span className="grid place-items-center size-12 rounded-full bg-orange-100 text-orange-900 text-xl font-bold shrink-0">
                {Array.from(name)[0]?.toUpperCase()}
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-extrabold">{name}</h1>
                {userProfile && (
                  <p className="text-sm text-slate-200">
                    {userProfile.phone ||
                      (en ? 'Add your mobile number below' : 'नीचे मोबाइल नंबर जोड़ें')}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="w-full flex justify-center items-center gap-2 rounded-full bg-orange-700 hover:bg-orange-800 font-bold"
            >
              <Plus size={18} />
              {en ? 'Apply for a new service' : 'नई सेवा के लिए आवेदन करें'}
            </button>
          </div>
        </section>
        <section className="mx-auto max-w-3xl px-3 sm:px-4 py-4 space-y-4">
          <div
            className="grid grid-cols-3 gap-2"
            role="group"
            aria-label={en ? 'Account sections' : 'खाते के विकल्प'}
          >
            {tabs.map(({ id, title, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={panel === id}
                onClick={() => setPanel(id)}
                className="flex flex-col sm:flex-row justify-center items-center gap-1.5 border rounded-2xl py-3 text-xs sm:text-sm font-bold bg-white border-stone-200 aria-pressed:bg-slate-900 aria-pressed:text-white"
              >
                <Icon size={19} />
                {title}
              </button>
            ))}
          </div>
          {panel!=='orders'&&pending.length>0&&<button type="button" className="w-full text-left rounded-2xl p-4 bg-amber-50 text-amber-950 font-bold" onClick={()=>{setQuery('');setFilter('action');setPanel('orders')}}>
            {en?'Orders needing your attention':'इन ऑर्डर पर ध्यान दें'} ({pending.length}) →
          </button>}
          {panel === 'rewards' && <Rewards en={en} />}
          {panel === 'profile' && (
            <form
              className="bg-white border border-stone-200 shadow-sm rounded-3xl p-4 sm:p-6 space-y-4"
              onChange={() => setFeedbackMsg(null)}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!userProfile || saving) return;
                const displayName = sanitizeString(profName, 100).trim();
                if (!displayName)
                  return setFeedbackMsg({
                    type: 'error',
                    text: en ? 'Enter your name.' : 'अपना नाम लिखें।',
                  });
                setSaving(true);
                setFeedbackMsg(null);
                try {
                  await onSaveProfile({
                    displayName,
                    phone: sanitizeString(profPhone, 20).trim(),
                    villageOrTown: sanitizeString(profLocation, 120).trim(),
                    preferredLanguage: lang,
                  });
                  setFeedbackMsg({
                    type: 'success',
                    text: en ? 'Profile saved.' : 'प्रोफ़ाइल सहेजी गई।',
                  });
                } catch {
                  setFeedbackMsg({
                    type: 'error',
                    text: en
                      ? 'Could not save. Check your connection and retry.'
                      : 'सहेजा नहीं गया। इंटरनेट जाँचकर फिर कोशिश करें।',
                  });
                } finally {
                  setSaving(false);
                }
              }}
            >
              <h2 className="font-extrabold text-xl">
                {en ? 'Personal details' : 'व्यक्तिगत जानकारी'}
              </h2>
              {!userProfile ? (
                profileFailed ? (
                  <div role="alert">
                    {en ? 'Profile unavailable.' : 'प्रोफ़ाइल नहीं खुली।'}{' '}
                    <button
                      type="button"
                      className="underline"
                      onClick={() => window.location.reload()}
                    >
                      {en ? 'Retry' : 'फिर कोशिश करें'}
                    </button>
                  </div>
                ) : (
                  <p role="status">{en ? 'Loading profile…' : 'प्रोफ़ाइल खुल रही है…'}</p>
                )
              ) : (
                <>
                  <p className="text-sm text-stone-600">{userProfile.email}</p>
                  <fieldset disabled={saving} className="grid gap-4 min-w-0">
                    <label>
                      {en ? 'Full name' : 'पूरा नाम'}
                      <input
                        id="prof-name"
                        required
                        autoComplete="name"
                        maxLength={100}
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                      />
                    </label>
                    <label>
                      {en ? 'Mobile number' : 'मोबाइल नंबर'}
                      <input
                        id="prof-phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={20}
                        value={profPhone}
                        onChange={(e) => setProfPhone(e.target.value)}
                      />
                    </label>
                    <label>
                      {en ? 'Village / Town' : 'गाँव / शहर'}
                      <input
                        id="prof-location"
                        autoComplete="address-level2"
                        maxLength={120}
                        value={profLocation}
                        onChange={(e) => setProfLocation(e.target.value)}
                      />
                    </label>
                    <button
                      className="bg-slate-900 text-white rounded-full font-bold"
                      type="submit"
                    >
                      {saving ? (en ? 'Saving…' : 'सहेज रहे हैं…') : en ? 'Save changes' : 'बदलाव सहेजें'}
                    </button>
                  </fieldset>
                  {feedbackMsg && (
                    <p
                      role="status"
                      className={feedbackMsg.type === 'error' ? 'text-red-800' : 'text-green-800'}
                    >
                      {feedbackMsg.text}
                    </p>
                  )}
                </>
              )}
            </form>
          )}
          {panel === 'orders' && (
            <section className="space-y-3">
              <h2 className="font-extrabold text-xl">
                {en ? 'My orders' : 'मेरे ऑर्डर'} ({orders.length})
              </h2>
              {!orders.length && <p>{en ? 'No orders yet.' : 'अभी कोई ऑर्डर नहीं है।'}</p>}
              {orders.length>0&&<>
                <input type="search" className="w-full rounded-xl p-3 border bg-white text-slate-900" aria-label={en?'Search orders':'ऑर्डर खोजें'} placeholder={en?'Service or order number':'सेवा या ऑर्डर नंबर'} value={query} onChange={e=>setQuery(e.target.value)}/>
                <div className="flex flex-wrap gap-2">{filters.map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)} className="rounded-full border px-4 py-3 text-sm aria-pressed:bg-slate-900 aria-pressed:text-white">{label}</button>)}</div>
                {!visible.length&&<p role="status">{en?'No matching orders.':'ऐसा कोई ऑर्डर नहीं मिला।'} <button className="underline" onClick={()=>{setFilter('all');setQuery('')}}>{en?'Show all':'सभी देखें'}</button></p>}
              </>}
              {visible.map((ord) => (
                <article
                  key={ord.id}
                  className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2"
                >
                  <p className="text-xs text-stone-600">
                    {ord.orderNumber} · {ord.createdAt.slice(0, 10)}
                  </p>
                  <h3 className="font-bold">
                    {en ? ord.serviceTitleEn : ord.serviceTitleHi} · {displayFee(ord,en)}
                  </h3>
                  <p className="text-sm">
                    {en ? ord.status : trackingCopy[ord.status]?.[0] || ord.status} ·{' '}
                    {feePending(ord)||ord.paymentMode==='Free guidance'?'':ord.paymentStatus}
                  </p>
                  {attention(ord)&&<p className="font-bold text-amber-900">{actionLabels[attention(ord)]}</p>}
                  {filter==='bill'&&!feePending(ord)&&ord.paymentMode!=='Free guidance'?<>
                    <button type="button" className="paper-btn" aria-expanded={bill===ord.id} onClick={()=>setBill(bill===ord.id?'':ord.id)}>{en?'Invoice / receipt':'बिल / रसीद'}</button>
                    {bill===ord.id&&<OrderBill key={ord.id} en={en} order={ord}/>}
                  </>:<>
                  <button
                    className="inline-flex items-center gap-2 font-bold text-orange-800"
                    onClick={() => {
                      onSelectOrderNumber(ord.orderNumber);
                      onNavigate('track-order');
                    }}
                  >
                    {en ? 'Track / Download' : 'ट्रैक / डाउनलोड'}
                    <ArrowUpRight size={16} />
                  </button>
                  {['Completed','Delivered','Cancelled'].includes(ord.status)&&<button type="button" className="paper-btn" onClick={()=>onReorder(ord.serviceId)}>{en?'Order again · review price':'फिर से आवेदन · शुल्क देखें'}</button>}
                  </>}
                </article>
              ))}
            </section>
          )}
        </section>
      </div>
    );
  }

  // ============================================================================
  // MODE: TRACK ORDER STATUS, UPI VERIFICATION & DELIVERABLE VAULT
  // ============================================================================
  const fileRows = activeOrder
    ? orderFiles[activeOrder.orderNumber] ||
      orderFiles[activeOrder.id] ||
      (mode === 'track-order' && !verifiedCustomerId
        ? DEMO_SAMPLE_FILES[activeOrder.orderNumber]
        : undefined) ||
      []
    : [];
  const filesForActiveOrder = verifiedCustomerId ? fileRows.filter(f=>f.customerId===verifiedCustomerId) : fileRows;
  const deliverables = filesForActiveOrder.filter(
    (f) => f.fileCategory === 'final_deliverable'
  );
  const readyToDownload = deliverables.filter(file =>
    isSafeDataUrl(file.dataUrl) || /^https?:\/\//i.test(file.dataUrl) || file.dataUrl.startsWith('/')
  );
  const customerUploadedDocs = filesForActiveOrder.filter(
    (f) => f.fileCategory !== 'final_deliverable'
  );
  const eventRows = activeOrder
    ? orderHistory[activeOrder.orderNumber] ||
      orderHistory[activeOrder.id] ||
      (mode === 'track-order' && !verifiedCustomerId
        ? DEMO_SAMPLE_HISTORY[activeOrder.orderNumber]
        : undefined) ||
      []
    : [];

  const historyForActiveOrder = verifiedCustomerId ? eventRows.filter(e=>e.customerId===verifiedCustomerId) : eventRows;
  return (
    <div className="bg-[#F7F3EA] min-h-screen">
      {/* Dark Charcoal Command Masthead with Glassmorphic Order Search */}
      <section className="editorial-dark-grid text-[#F7F3EA] border-b border-[#272732]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
          <div className="rounded-3xl glass-obsidian-panel p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <BrandLogo variant="badge" lang={lang} showSubtitle={false} />
                <div className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#FF5C35]">
                  {en ? 'Customer portal' : 'ग्राहक पोर्टल'}
                </div>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F7F3EA] tracking-tight">
                {verifiedCustomerId ? (en ? 'Track your order' : 'अपना ऑर्डर ट्रैक करें')
                  : (en ? 'Sample order' : 'ऑर्डर का नमूना')}
              </h1>
              <p className="text-sm text-[#D8D3C8] max-w-2xl">
                {verifiedCustomerId
                  ? (en ? 'Enter your order ID or choose an order below.' : 'ऑर्डर आईडी डालें या नीचे अपना ऑर्डर चुनें।')
                  : (en ? 'These are examples. Sign in to see your own orders.' : 'यह एक उदाहरण है। अपने ऑर्डर देखने के लिए लॉगिन करें।')}
              </p>
            </div>

            {/* Order ID Glass Command Input */}
            <div className="w-full lg:w-96 shrink-0 space-y-2">
              <label
                htmlFor="track-order-id-input"
                className="block font-mono-tabular text-[11px] uppercase tracking-wider text-[#FFB547]"
              >
                {lang === 'en' ? 'ENTER UNIQUE ORDER ID' : 'ऑर्डर नंबर दर्ज करें'}
              </label>
              <div className="relative rounded-xl glass-ember-search transition-all focus-within:ring-2 focus-within:ring-[#FF5C35]/50 focus-within:shadow-[0_0_24px_-4px_rgba(255,92,53,0.4)]">
                <Search className="w-4 h-4 text-[#FF5C35] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="track-order-id-input" aria-label={en?"Order number":"ऑर्डर नंबर"}
                  type="text"
                  value={lookupInput}
                  onChange={(e) => {
                    setLookupInput(e.target.value);
                    onSelectOrderNumber(e.target.value);
                  }}
                  placeholder="AOC-20261018-D101"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2 bg-transparent text-sm font-mono-tabular text-[#F7F3EA] focus:outline-none"
                />
              </div>
              {!verifiedCustomerId && <button type="button" className="paper-btn" onClick={openAccount}>
                {en ? 'Sign in to view my orders' : 'अपने ऑर्डर देखने के लिए लॉगिन करें'}
              </button>}
            </div>
          </div>

          {orders.length > 0 && (
            <div className="pt-4 border-t border-[#272732] flex flex-wrap items-center gap-2">
              <span className="font-mono-tabular text-xs uppercase tracking-wider text-[#A09D96] mr-1">
                {verifiedCustomerId ? (en ? 'Your orders' : 'आपके ऑर्डर') : (en ? 'Sample orders' : 'ऑर्डर के नमूने')}
              </span>
              {orders.map((ord) => {
                const isSelected = activeOrder?.orderNumber === ord.orderNumber;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => {
                      setLookupInput(ord.orderNumber);
                      onSelectOrderNumber(ord.orderNumber);
                      setFeedbackMsg(null);
                    }}
                    className={`min-h-[36px] px-3 py-1 text-xs font-mono-tabular font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#FF5C35] text-white border-[#FF5C35]'
                        : 'bg-[#16161E] text-[#D8D3C8] border-[#272732] hover:border-[#FFB547]'
                    }`}
                  >
                    {ord.orderNumber} ({ord.status})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {feedbackMsg && (
          <div
            role="status"
            className={`p-4 border-l-4 text-sm font-medium ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-700 text-emerald-950'
                : 'bg-red-50 border-red-600 text-red-900'
            }`}
          >
            {feedbackMsg.text}
          </div>
        )}

        {!activeOrder ? (
          <div className="glass-cream-panel p-8 sm:p-10 text-center space-y-4">
            <p className="font-display text-lg sm:text-xl font-bold text-[#101014]">
              {lang === 'en'
                ? 'No order found matching that Order ID.'
                : 'इस ऑर्डर आईडी से कोई ऑर्डर नहीं मिला।'}
            </p>
            <p className="text-xs sm:text-sm text-[#4A463E] max-w-lg mx-auto">
              {lang === 'en'
                ? 'Sign in to view your personal order ledger or start a new digital service request to receive an instant Order ID (AOC-YYYYMMDD-XXXX).'
                : 'अपने ऑर्डर देखने के लिए लॉगिन करें या नया डिजिटल सेवा ऑर्डर शुरू करें।'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="min-h-[44px] px-5 py-2.5 bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs font-mono-tabular font-bold uppercase tracking-wider transition-colors"
              >
                {lang === 'en' ? 'Explore Services & Order' : 'सेवाएं देखें और ऑर्डर करें'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="min-h-[44px] px-5 py-2.5 bg-[#101014] hover:bg-[#272732] text-[#F7F3EA] text-xs font-mono-tabular font-bold uppercase tracking-wider transition-colors"
              >
                {lang === 'en' ? 'Open Customer Portal' : 'ग्राहक पोर्टल खोलें'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {/* 01. ORDER SPECIFICATION & 8-STAGE PROGRESS MATRIX */}
            <div className="glass-cream-panel p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b-2 border-[#101014]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-[#5C5852]">
                    <span className="font-bold text-[#C83713]">
                      {activeOrder.orderNumber}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>{activeOrder.customerName}</span>
                    <span aria-hidden="true">/</span>
                    <span>{activeOrder.customerLocation}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#101014] tracking-tight">
                    {lang === 'en'
                      ? activeOrder.serviceTitleEn
                      : activeOrder.serviceTitleHi}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-left sm:text-right">
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6B6459]">
                      {lang === 'en'
                        ? 'CONFIRMED FEE · PAYMENT STATUS'
                        : 'निर्धारित शुल्क · भुगतान स्थिति'}
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold text-[#101014] font-mono-tabular mt-0.5">
                      {displayFee(activeOrder,en)}{activeOrder.priceInr>0&&!feePending(activeOrder)?' · '+activeOrder.paymentStatus:''}
                    </div>
                  </div>

                  {verifiedCustomerId&&canCustomerCancelOrder(activeOrder.status,activeOrder.paymentStatus)&& (
                    <button
                      type="button" disabled={saving||sending||processing}
                      onClick={async () => {
                        if(!window.confirm(en?'Cancel order '+activeOrder.orderNumber+'?':'ऑर्डर '+activeOrder.orderNumber+' रद्द करें?')) return;
                        if(actionLock.current)return;
                        const version=orderVersion.current;
                        actionLock.current=true;setSaving(true);
                        try{await onCancelOrder(activeOrder)}
                        catch{
                          if(version===orderVersion.current)setFeedbackMsg({type:'error',text:en?'Could not cancel. Refresh and check the order.':'रद्द नहीं हुआ। रीफ़्रेश करके स्थिति देखें।'});
                          return;
                        }finally{actionLock.current=false;setSaving(false)}
                        if(version!==orderVersion.current)return;
                        setFeedbackMsg({
                          type: 'success',
                          text:
                            lang === 'en'
                              ? 'Order has been cancelled.'
                              : 'ऑर्डर रद्द कर दिया गया है।',
                        });
                      }}
                      className="min-h-[40px] px-3.5 py-2 text-xs font-mono-tabular font-bold uppercase tracking-wider text-red-800 bg-red-50 hover:bg-red-100 border border-red-300 transition-colors flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>
                        {lang === 'en' ? 'Cancel Order' : 'ऑर्डर रद्द करें'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <ProgressTrail order={activeOrder} events={historyForActiveOrder} en={en}/>
              <section className="tracking-summary">
                <p>{lang === 'en' ? 'Current status' : 'मौजूदा स्थिति'}</p>
                <h3>{lang === 'hi' ? trackingCopy[activeOrder.status]?.[0] || activeOrder.status : activeOrder.status}</h3>
                <strong>{lang === 'en' ? 'Next step' : 'अगला कदम'}</strong>
                <div>{guidance(activeOrder,en,held)||(activeOrder.paymentMode==='Pay at Shop Counter'&&attention(activeOrder)==='fee'?(en?'Pay at the centre counter.':'केंद्र के काउंटर पर भुगतान करें।'):trackingCopy[activeOrder.status]?.[en?1:2])}</div>
                {activeOrder.status==='Needs Customer Information'&&<button className="paper-btn" type="button" onClick={()=>document.getElementById('centre-request')?.focus()}>{en?'Read request and reply':'संदेश पढ़ें और जवाब दें'} ↓</button>}
                {activeOrder.estimatedCompletion&&!['Completed','Delivered','Cancelled'].includes(activeOrder.status)&&<p>{en?'Estimated time':'अनुमानित समय'} · {activeOrder.estimatedCompletion}</p>}
                {Number.isFinite(Date.parse(activeOrder.updatedAt))&&<p className="text-sm">{en?'Updated':'अपडेट'} · {new Date(activeOrder.updatedAt).toLocaleString(en?'en-IN':'hi-IN',{dateStyle:'medium',timeStyle:'short'})}</p>}
                {readyToDownload.length > 0 && <div className="tracking-primary-action">
                  {readyToDownload.length === 1 ? (
                    <a className="paper-btn primary" href={readyToDownload[0].dataUrl} download={readyToDownload[0].fileName} target="_blank" rel="noopener noreferrer">
                      {lang === 'en' ? 'Download file' : 'फ़ाइल डाउनलोड करें'}
                    </a>
                  ) : (
                    <a className="paper-btn primary" href="#order-downloads">{lang === 'en' ? 'View downloads' : 'डाउनलोड देखें'}</a>
                  )}
                </div>}
                {!readyToDownload.length && canPayOrder && activeOrder.paymentStatus !== 'Pending Verification' &&
                  canCustomerSubmitUtr(activeOrder.status, activeOrder.paymentStatus) && (
                    <div className="tracking-primary-action">
                      <a className="paper-btn primary" href="#order-payment">{lang === 'en' ? 'View payment options' : 'भुगतान के विकल्प देखें'}</a>
                    </div>
                  )}
              </section>
              {!isDemoOrder&&!feePending(activeOrder)&&activeOrder.paymentMode!=='Free guidance'&&verifiedCustomerId===activeOrder.customerId&&<OrderBill en={en} order={activeOrder}/>}
              {!isDemoOrder&&<DocumentPermission key={activeOrder.id} order={activeOrder} events={historyForActiveOrder} en={en}/>}
              {!isDemoOrder&&<ServicePolicy en={en} orderId={activeOrder.orderNumber}/>}
              {historyForActiveOrder.length > 0 && <details className="tracking-history">
                <summary>{lang === 'en' ? 'Order history' : 'ऑर्डर का इतिहास'} ({historyForActiveOrder.length})</summary>
                <ol>{historyForActiveOrder.map(ev => <li key={ev.historyId}>
                  <strong>{lang === 'hi' ? trackingCopy[ev.status]?.[0] || ev.status : ev.status}</strong>
                  <time dateTime={ev.createdAt}>{new Date(ev.createdAt).toLocaleString(lang === 'en' ? 'en-IN' : 'hi-IN', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata'})} IST</time>
                  <p>{ev.note} ({ev.actorName})</p>
                </li>)}</ol>
              </details>}

              {activeOrder.adminNote&&<p className="doc-policy"><strong>{en?'Centre note':'सेंटर का संदेश'} · </strong>{activeOrder.adminNote}</p>}
              {/* Action Alert when Status is "Needs Customer Information" */}
              {activeOrder.status === 'Needs Customer Information' && (
                <div id="centre-request" tabIndex={-1} className="bg-amber-50 border-l-4 border-amber-600 p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-amber-950">
                        {lang === 'en'
                          ? 'Action Required: Center Requested Missing Information'
                          : 'आवश्यक कार्रवाई: केंद्र ने अतिरिक्त जानकारी मांगी है'}
                      </h3>
                      <p className="text-sm text-amber-900 mt-1">
                        {activeOrder.missingInfoRequest ||
                          (lang === 'en'
                            ? 'Please provide the missing certificate or receipt details.'
                            : 'कृपया वांछित प्रमाण पत्र या रसीद संख्या प्रदान करें।')}
                      </p>
                    </div>
                  </div>

                  <form key={activeOrder.id} onSubmit={handleInfoReplySubmit} className="space-y-3">
                    {verifiedCustomerId&&activeOrder.uploadedFileCount<12&&<label className="block text-sm">{en?'Attach replacement (photos up to 10 MB)':'नया दस्तावेज़ (फोटो 10 MB तक)'}
                      <input className="block w-full" type="file" disabled={sending||processing} accept=".pdf,.jpg,.jpeg,.png,.webp,.docx" onChange={e=>prepareUpload(e,false)}/>
                      {processing && <span role="status">{en?'Preparing file…':'फ़ाइल तैयार हो रही है…'}</span>}</label>}
                    <label
                      htmlFor="customer-missing-info-reply"
                      className="block font-mono-tabular text-xs font-bold uppercase text-amber-950"
                    >
                      {lang === 'en'
                        ? 'Your Reply / Details'
                        : 'आपका उत्तर / विवरण'}
                    </label>
                    <textarea
                      id="customer-missing-info-reply"
                      rows={2}
                      value={infoReplyInput}
                      onChange={(e) => setInfoReplyInput(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'Enter the requested receipt number, spelling, or details...'
                          : 'मांगी गई जानकारी यहाँ लिखें...'
                      }
                      className="w-full px-3.5 py-2 bg-[#FFFDF9] border border-amber-400 text-sm text-[#101014]"
                    />
                    <button
                      type="submit" disabled={processing||saving||sending}
                      className="min-h-[44px] px-5 py-2 bg-amber-900 hover:bg-black text-white text-xs font-mono-tabular font-bold uppercase tracking-wider transition-colors flex items-center gap-2"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'en'
                          ? 'Send Information to Admin'
                          : 'जानकारी एडमिन को भेजें'}
                      </span>
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* 02 & 03. ASYMMETRIC UPI VERIFICATION & DELIVERABLE VAULT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left 6 Columns: Manual UPI Payment & Verification */}
              <div id="order-payment" className="scroll-mt-24 lg:col-span-6 bg-[#FFFDF9] border border-[#101014] p-6 sm:p-8 space-y-6 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2 border-b-2 border-[#101014] pb-3">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#FF5C35]" />
                      <h3 className="font-display text-lg font-extrabold text-[#101014]">
                        {lang === 'en'
                          ? '02. Manual UPI Payment & Verification'
                          : '02. मैनुअल UPI भुगतान और सत्यापन'}
                      </h3>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#C83713]">
                      {feePending(activeOrder)||activeOrder.paymentMode==='Free guidance'?displayFee(activeOrder,en):activeOrder.paymentStatus}
                    </span>
                  </div>

                  {held&&<div className="biz panel"><p>{en?'Discount pending. Confirm the final fee before paying.':'छूट की जाँच बाकी है। पहले अंतिम राशि जाँचें।'}</p>
                    <button disabled={retrying} onClick={async()=>{
                      retry(true)
                      try{
                        const result=await business<{net:number}>('apply',{...offer,id:activeOrder.id})
                        alert((en?'Final fee ₹':'अंतिम शुल्क ₹')+result.net)
                        if(activeOrder.priceInr===result.net){sessionStorage.removeItem(retryKey);refresh()}
                      }catch(e){alert((e as Error).message)}finally{retry(false)}
                    }}>{en?'Retry offer':'फिर कोशिश करें'}</button>
                    <button disabled={retrying} onClick={()=>{if(confirm('Continue at ₹'+activeOrder.priceInr+' without discount?')){sessionStorage.removeItem(retryKey);refresh()}}}>{en?'Continue at full price':'बिना छूट आगे बढ़ें'}</button></div>}
                  {/* Pay only for a confirmed, unpaid order owned by this account. */}
                  {canPayOrder &&
                  showPayment(activeOrder) && (() => {

                    const trackUpiUri = buildDynamicUpiUri({
                      upiId: settings.upiId,
                      payeeName:
                        settings.payeeName || 'Aditya Online Centre, Kateya',
                      amountInr: activeOrder.priceInr,
                      orderNumber: activeOrder.orderNumber,
                    });
                    if (!trackUpiUri) return null;
                    const trackQrMatrix = generateQrMatrix(trackUpiUri);
                    const trackWhatsAppUrl = buildOrderWhatsAppDispatchUrl({
                      whatsappNumber: BUSINESS_INFO.whatsappNumber,
                      orderNumber: activeOrder.orderNumber,
                      customerName: activeOrder.customerName,
                      customerPhone: activeOrder.customerPhone,
                      serviceTitle:
                        lang === 'en'
                          ? activeOrder.serviceTitleEn
                          : activeOrder.serviceTitleHi,
                      totalTariffInr: activeOrder.priceInr,
                      paymentMode:
                        activeOrder.paymentMode || 'UPI QR / Manual UTR',
                      hasVoiceNote: Boolean(activeOrder.voiceNoteDataUrl),
                    });

                    return (
                      <div className="p-4 rounded-xl bg-[#101014] text-[#F7F3EA] border border-[#272732] space-y-4">
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <div className="bg-white p-2.5 rounded-lg border-2 border-[#FFB547] shrink-0">
                            <svg
                              data-testid="track-dynamic-upi-qr-svg"
                              viewBox={`-4 -4 ${trackQrMatrix.length + 8} ${trackQrMatrix.length + 8}`}
                              className="w-28 h-28"
                              shapeRendering="crispEdges"
                              role="img"
                              aria-label={en?`UPI QR for ₹${activeOrder.priceInr}, order ${activeOrder.orderNumber}`:`ऑर्डर ${activeOrder.orderNumber} के लिए ₹${activeOrder.priceInr} का UPI क्यूआर कोड`}
                            >
                              {trackQrMatrix.map((row, rIdx) =>
                                row.map((cell, cIdx) =>
                                  cell ? (
                                    <rect
                                      key={`${rIdx}-${cIdx}`}
                                      x={cIdx}
                                      y={rIdx}
                                      width={1}
                                      height={1}
                                      fill="#101014"
                                    />
                                  ) : null
                                )
                              )}
                            </svg>
                          </div>

                          <div className="space-y-2 flex-1 text-xs">
                            <div className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#FFB547]">
                              {lang === 'en'
                                ? `DYNAMIC UPI QR · ₹${activeOrder.priceInr} (${activeOrder.orderNumber})`
                                : `डायनामिक UPI QR · ₹${activeOrder.priceInr} (${activeOrder.orderNumber})`}
                            </div>
                            <div className="text-[#D8D3C8]">
                              {lang === 'en'
                                ? `Payee: ${settings.payeeName || 'Aditya Online Centre, Kateya'}`
                                : `प्राप्तकर्ता: ${settings.payeeName || 'आदित्य ऑनलाइन सेंटर, कटेया'}`}
                            </div>
                            <p className="text-xs text-[#F7F3EA] break-all">{settings.payeeName} · {settings.upiId}</p>
                            <div className="pt-1 flex flex-wrap gap-2">
                              <a href={trackUpiUri} className="inline-flex min-h-[38px] items-center rounded-lg border border-white/20 px-3 py-2 font-bold text-white">
                                {lang === 'en' ? 'Open UPI app' : 'UPI ऐप खोलें'}
                              </a>
                              <a
                                href={trackWhatsAppUrl}
                                rel="noopener noreferrer"
                                data-testid="track-whatsapp-dispatch-btn"
                                className="min-h-[38px] px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 transition-all"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'en'
                                    ? 'Contact about this order on WhatsApp'
                                    : 'इस ऑर्डर के लिए WhatsApp पर संपर्क करें'}
                                </span>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {canPayOrder && showPayment(activeOrder) && (
                    <p className="text-xs text-[#4A463E] leading-relaxed">
                      {en ? settings.paymentInstructionsEn : settings.paymentInstructionsHi}
                    </p>
                  )}
                </div>

                {activeOrder.paymentStatus === 'Verified' ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-600 text-sm text-emerald-950 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                    <div>
                      <div className="font-bold">
                        {lang === 'en'
                          ? 'Payment verified by centre'
                          : 'एडमिन द्वारा UPI भुगतान सत्यापित'}
                      </div>
                      <div className="text-xs font-mono-tabular mt-0.5">
                        UTR: {activeOrder.paymentUtr} · Amount: ₹
                        {activeOrder.priceInr}
                      </div>
                    </div>
                  </div>
                ) : activeOrder.paymentStatus==='Pending Verification'||activeOrder.status==='Cancelled'||(!canPayOrder&&paymentNote(activeOrder,en)) ? (
                  <p role="status">{paymentNote(activeOrder,en)}</p>
                ) : !canPayOrder ? (
                  <p className="border border-[#DCD4C6] bg-[#F7F3EA] p-4 text-sm text-[#4A463E]">
                    {isDemoOrder
                      ? (lang === 'en' ? 'This is a demo order. No payment is needed.' : 'यह डेमो ऑर्डर है। कोई भुगतान नहीं करना है।')
                      : (lang === 'en' ? 'Contact the centre for payment instructions.' : 'भुगतान की जानकारी के लिए सेंटर से संपर्क करें।')}
                  </p>
                ) : !canCustomerSubmitUtr(
                    activeOrder.status,
                    activeOrder.paymentStatus
                  ) ? (
                  <div className="p-4 bg-[#F7F3EA] border border-[#DCD4C6] text-xs text-[#4A463E]">
                    {lang === 'en'
                      ? `UTR submission is closed while order status is "${activeOrder.status}".`
                      : `ऑर्डर स्थिति "${activeOrder.status}" होने के कारण UTR सबमिशन बंद है।`}
                  </div>
                ) : (
                  <form onSubmit={handleUpiSubmit} className="space-y-4 pt-2">
                    {activeOrder.paymentStatus==='Rejected'&&<p role="alert">{paymentNote(activeOrder,en)}</p>}
                    <div>
                      <label
                        htmlFor="upi-utr-input"
                        className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                      >
                        {lang === 'en'
                          ? 'UPI transaction ID / UTR *'
                          : 'UPI ट्रांजेक्शन आईडी / UTR *'}
                      </label>
                      <p id="upi-help" className="text-sm my-2">{en?'Open the payment in your UPI app history. Copy the transaction ID or UTR (6–36 characters). Never enter your PIN. A receipt alone is not enough.':'UPI ऐप की हिस्ट्री में यह भुगतान खोलें। ट्रांजेक्शन आईडी या UTR (6–36 अक्षर या अंक) कॉपी करें। PIN न लिखें। सिर्फ़ रसीद से काम नहीं चलेगा।'}</p>
                      <input
                        ref={utrRef} aria-invalid={utrInvalid} aria-required="true"
                        aria-describedby={utrInvalid?'utr-error upi-help':'upi-help'} id="upi-utr-input"
                        disabled={saving||sending} autoCapitalize="none" spellCheck={false}
                        style={utrInvalid?{border:'2px solid #b91c1c'}:undefined}
                        type="text"
                        value={utrInput}
                        onChange={(e) => {setUtrInput(e.target.value);setUtrInvalid(false)}}
                        placeholder={en?'e.g. 429183746512':'उदाहरण 429183746512'}
                        className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm font-mono-tabular text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                      />
                      {utrInvalid&&<p role="alert" id="utr-error" className="mt-2 text-sm font-semibold text-red-800">{en?utrCheck.errorEn:utrCheck.errorHi}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="focus-within:ring-2 focus-within:ring-blue-700 break-all min-h-[44px] px-3.5 py-2 bg-[#EFE9DC] hover:bg-[#DCD4C6] border border-[#101014] text-[#101014] text-xs font-semibold cursor-pointer flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-[#FF5C35]" />
                        <span>
                          {processing ? (en?'Preparing file…':'फ़ाइल तैयार हो रही है…') : receiptUpload
                            ? receiptUpload.fileName
                            : lang === 'en'
                            ? 'Optional: Attach Receipt'
                            : 'वैकल्पिक: रसीद जोड़ें'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          disabled={processing||saving||sending} onChange={e=>prepareUpload(e,true)}
                          className="sr-only"
                        />
                      </label>

                      {receiptUpload&&<button type="button" disabled={processing||saving||sending}
                        className="min-h-[44px] underline text-red-800" onClick={()=>setReceiptUpload(null)}>
                        {en?'Remove receipt':'रसीद हटाएँ'}
                      </button>}
                      <button
                        type="submit" disabled={processing||saving||sending} aria-busy={saving}
                        className="min-h-[42px] px-5 py-2 bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        {saving?(en?'Submitting…':'भेज रहे हैं…'):lang === 'en'
                          ? 'Submit UTR for Verification'
                          : 'सत्यापन के लिए UTR जमा करें'}
                      </button>
                    </div>

                    <div className="flex items-start gap-2 text-[11px] text-[#5C5852]">
                      <ShieldAlert className="w-4 h-4 text-[#C83713] shrink-0 mt-0.5" />
                      <span>
                        {lang === 'en'
                          ? 'Note: Uploading a screenshot or UTR never marks an order as paid automatically. An authorized admin manually verifies the bank credit first.'
                          : 'नोट: स्क्रीनशॉट या UTR अपलोड करने से भुगतान स्वतः सफल नहीं माना जाता। एडमिन बैंक स्टेटमेंट से मिलान के बाद ही इसे सत्यापित करते हैं।'}
                      </span>
                    </div>
                  </form>
                )}
              </div>

              {/* Right 6 Columns: Completed Document Downloads & Audit Trail */}
              <div id="order-downloads" className="scroll-mt-24 lg:col-span-6 bg-[#FFFDF9] border border-[#101014] p-6 sm:p-8 space-y-6 flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-2 border-b-2 border-[#101014] pb-3">
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-[#FF5C35]" />
                      <h3 className="font-display text-lg font-extrabold text-[#101014]">
                        {lang === 'en'
                          ? '03. Completed Deliverables & Private Files'
                          : '03. तैयार दस्तावेज़ डाउनलोड और निजी फ़ाइलें'}
                      </h3>
                    </div>
                  </div>

                  {/* Final Deliverables Section */}
                  <div className="space-y-2.5">
                    <h4 className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#5C5852]">
                      {lang === 'en'
                        ? 'Final Completed Documents from Center'
                        : 'केंद्र द्वारा तैयार फाइनल दस्तावेज़'}
                    </h4>
                    {deliverables.length === 0 ? (
                      <div className="p-4 bg-[#F7F3EA] border border-[#DCD4C6] text-xs text-[#4A463E]">
                        {lang === 'en'
                          ? 'Your final document will appear here for secure download once the order reaches Completed or Delivered status.'
                          : 'ऑर्डर पूरा होने (Completed / Delivered) के बाद आपका तैयार दस्तावेज़ सुरक्षित डाउनलोड के लिए यहाँ उपलब्ध होगा।'}
                      </div>
                    ) : (
                      <ul className="space-y-2.5">
                        {deliverables.map((file) => {
                          const canDownload = readyToDownload.includes(file);
                          return (
                            <li
                              key={file.fileId}
                              data-testid={`deliverable-item-${file.fileId}`}
                              className="p-4 bg-[#101014] text-[#F7F3EA] flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-[#FFB547] truncate">
                                  {file.fileName}
                                </div>
                                <div className="text-xs text-[#D8D3C8] font-mono-tabular mt-0.5">
                                  {Math.max(
                                    1,
                                    Math.round(file.sizeBytes / 1024)
                                  )}{' '}
                                  KB · {file.createdAt.slice(0, 10)}
                                </div>
                              </div>
                              {canDownload && (
                                <a
                                  href={file.dataUrl}
                                  download={file.fileName}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-testid="download-deliverable-pdf-btn"
                                  className="min-h-[42px] px-4 py-2 bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                                >
                                  <Download className="w-4 h-4" />
                                  <span>
                                    {lang === 'en'
                                      ? 'Download PDF'
                                      : 'डाउनलोड करें'}
                                  </span>
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {activeOrder.voiceNoteDataUrl && (
                    <div className="p-3.5 bg-[#F7F3EA] border border-[#DCD4C6] space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#101014]">
                        <Volume2 className="w-4 h-4 text-[#FF5C35]" />
                        <span>
                          {lang === 'en'
                            ? 'Attached Voice Instruction Note'
                            : 'ग्राहक का वॉइस निर्देश'}
                        </span>
                      </div>
                      <audio
                        controls
                        src={activeOrder.voiceNoteDataUrl}
                        className="h-9 w-full"
                      />
                    </div>
                  )}

                  {/* Customer Uploaded Supporting Documents */}
                  <div className="space-y-2.5">
                    <h4 className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#5C5852]">
                      {lang === 'en'
                        ? 'Your Uploaded Supporting Documents'
                        : 'आपके द्वारा अपलोड किए गए दस्तावेज़'}
                    </h4>
                    {customerUploadedDocs.length === 0 ? (
                      <p className="text-xs text-[#6B6459]">
                        {lang === 'en'
                          ? 'No customer files uploaded for this order.'
                          : 'कोई सहायक फ़ाइल अपलोड नहीं की गई है।'}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#DCD4C6] border border-[#DCD4C6] bg-[#F7F3EA]">
                        {customerUploadedDocs.map((docFile) => (
                          <li
                            key={docFile.fileId}
                            className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-4 h-4 text-[#FF5C35] shrink-0" />
                              <span className="font-semibold text-[#101014] truncate">
                                {docFile.fileName}
                              </span>
                            </div>
                            <span className="text-[#5C5852] font-mono-tabular shrink-0">
                              {Math.max(
                                1,
                                Math.round(docFile.sizeBytes / 1024)
                              )}{' '}
                              KB
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>


              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
