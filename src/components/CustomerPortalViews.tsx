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
  User,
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
  orderFiles: Record<string, OrderFile[]>;
  orderHistory: Record<string, OrderStatusEvent[]>;
  selectedOrderNumber: string;
  onSelectOrderNumber: (orderNumber: string) => void;
  userProfile: UserProfile | null;
  verifiedCustomerId?: string;
  openAccount: () => void;
  settings: CenterSettings;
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
  onSelectOrderNumber,
  userProfile,
  verifiedCustomerId,
  openAccount,
  settings,
  onSaveProfile,
  onSubmitUpiPayment,
  onSubmitCustomerInfoReply,
  onCancelOrder,
  onNavigate,
}) => {
  const [showSample, setShowSample] = React.useState(false);
  const [lookupInput, setLookupInput] = React.useState(
    selectedOrderNumber || (orders[0]?.orderNumber ?? '')
  );
  const [utrInput, setUtrInput] = React.useState('');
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

  // Profile editor state for Dashboard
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

  const activeOrder = React.useMemo(() => {
    const orderNumber = selectedOrderNumber.trim().toUpperCase();
    if (orderNumber) {
      return orders.find((order) => order.orderNumber.toUpperCase() === orderNumber) ||
        (!verifiedCustomerId && DEMO_SAMPLE_ORDERS.find((order) => order.orderNumber === orderNumber)) ||
        null;
    }
    return orders[0] || null;
  }, [orders, selectedOrderNumber, verifiedCustomerId]);

  const [upload,attach]=React.useState<File>()
  const [sending,send]=React.useState(false)
  const [retrying,retry]=React.useState(false)
  const [,refresh]=React.useReducer(x=>x+1,0)
  const retryKey='retry-'+activeOrder?.id
  let offer:Offer|undefined
  try{offer=JSON.parse(sessionStorage.getItem(retryKey)||'null')}catch{}
  const held=!!offer&&activeOrder?.customerId===verifiedCustomerId&&activeOrder?.status==='Submitted'&&activeOrder?.paymentStatus==='Unpaid'&&activeOrder.priceInr===offer.price
  const canPayOrder = Boolean(!held && settings.isUpiConfigured && verifiedCustomerId && activeOrder &&
    activeOrder.customerId === verifiedCustomerId &&
    activeOrder.paymentMode !== 'Pay at Shop Counter' &&
    activeOrder.priceInr > 0);
  const isDemoOrder = DEMO_SAMPLE_ORDERS.some((order) => order.orderNumber === activeOrder?.orderNumber);

  React.useEffect(() => {
    attach(undefined);setInfoReplyInput('');setUtrInput('');
    setReceiptUpload(null);
    setFeedbackMsg(null);
  }, [activeOrder?.id]);

  const [processing,setProcessing]=React.useState(false);
  const uploadsVersion=React.useRef(0);
  React.useEffect(()=>{uploadsVersion.current++;setProcessing(false)},[activeOrder?.id]);
  async function prepareUpload(e: React.ChangeEvent<HTMLInputElement>,receipt:boolean){
    const raw=e.target.files?.[0];
    if(!raw)return;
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
    if (processing || !activeOrder || !canPayOrder) return;
    setFeedbackMsg(null);
    const check = validateUpiUtr(utrInput);
    if (!check.valid) {
      setFeedbackMsg({
        type: 'error',
        text: lang === 'en' ? check.errorEn! : check.errorHi!,
      });
      return;
    }
    try {
      await onSubmitUpiPayment(
        activeOrder,
        utrInput.trim(),
        receiptUpload || undefined
      );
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
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Payment submission failed.',
      });
    }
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
    try {
      if(sending||processing)return
      send(true)
      let replacement
      if(upload){
        const valid=validateUploadedFile({name:upload.name,type:upload.type,size:upload.size})
        if(!valid.valid||upload.size>524000)throw Error(valid.errorEn||'Maximum 524 KB')
        const dataUrl=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error('Cannot read file'));r.readAsDataURL(upload)})
        replacement={fileName:sanitizeString(upload.name,140),sizeBytes:upload.size,mimeType:upload.type,dataUrl}
      }
      await onSubmitCustomerInfoReply(activeOrder, cleanReply,replacement);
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
      setFeedbackMsg({
        type: 'error',
        text: 'Could not send. Check the file and order status.',
      });
    }finally{send(false)}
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
    return (
      <div className="bg-[#F7F3EA] min-h-screen">
        {/* Dark Charcoal Editorial Masthead with Glassmorphic Summary */}
        <section className="editorial-dark-grid text-[#F7F3EA] border-b border-[#272732]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="rounded-3xl glass-obsidian-panel p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <BrandLogo variant="badge" lang={lang} showSubtitle={false} />
                  <div className="font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#FF5C35]">
                    {en ? 'My account' : 'मेरा खाता'}
                  </div>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F7F3EA] tracking-tight">
                  {lang === 'en'
                    ? 'Your orders and profile'
                    : 'ग्राहक पोर्टल और ऑर्डर इतिहास'}
                </h1>
                <p className="text-xs sm:text-sm text-[#D8D3C8] max-w-xl">
                  {lang === 'en'
                    ? 'Manage your profile details, view your own submitted orders, and download completed documents.'
                    : 'अपना प्रोफ़ाइल विवरण प्रबंधित करें, अपने ऑर्डर देखें और तैयार दस्तावेज़ डाउनलोड करें।'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="min-h-[46px] px-5 py-3 bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs sm:text-sm font-bold transition-colors self-start sm:self-auto flex items-center gap-2 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {lang === 'en' ? 'New Service Order' : 'नया ऑर्डर करें'}
                </span>
              </button>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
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

          <Rewards en={en}/>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left 4 Columns: Customer Profile Specification */}
            <div className="lg:col-span-4 space-y-5">
              <div className="flex items-baseline justify-between border-b-2 border-[#101014] pb-3">
                <h2 className="font-display text-lg font-extrabold text-[#101014] flex items-center gap-2">
                  <span className="font-mono-tabular text-xs text-[#FF5C35]">
                    01.
                  </span>
                  <span>
                    {lang === 'en'
                      ? 'My Customer Profile'
                      : 'मेरा ग्राहक प्रोफ़ाइल'}
                  </span>
                </h2>
                <User className="w-4 h-4 text-[#FF5C35]" />
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onSaveProfile({
                    displayName: sanitizeString(profName, 100),
                    phone: sanitizeString(profPhone, 20),
                    villageOrTown: sanitizeString(profLocation, 120),
                    preferredLanguage: lang,
                  });
                  setFeedbackMsg({
                    type: 'success',
                    text:
                      lang === 'en'
                        ? 'Profile saved successfully.'
                        : 'प्रोफ़ाइल सफलतापूर्वक सहेजा गया।',
                  });
                }}
                className="space-y-4 bg-[#FFFDF9] border border-[#101014] p-6"
              >
                <div>
                  <label
                    htmlFor="prof-name"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en' ? 'Full Name' : 'पूरा नाम'}
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prof-phone"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'}
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm font-mono-tabular text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prof-location"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en' ? 'Village / Town' : 'गाँव / शहर'}
                  </label>
                  <input
                    id="prof-location"
                    type="text"
                    value={profLocation}
                    onChange={(e) => setProfLocation(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] px-4 py-2.5 bg-[#101014] hover:bg-[#FF5C35] text-white text-xs font-mono-tabular uppercase tracking-wider font-bold transition-colors"
                >
                  {lang === 'en' ? 'Save Profile Changes' : 'प्रोफ़ाइल सहेजें'}
                </button>
              </form>
            </div>

            {/* Right 8 Columns: Personal Order History Ledger */}
            <div className="lg:col-span-8 space-y-5">
              <div className="flex items-baseline justify-between border-b-2 border-[#101014] pb-3">
                <h2 className="font-display text-lg font-extrabold text-[#101014] flex items-center gap-2">
                  <span className="font-mono-tabular text-xs text-[#FF5C35]">
                    02.
                  </span>
                  <span>
                    {lang === 'en' ? 'My Orders' : 'मेरे ऑर्डर'} ({orders.length})
                  </span>
                </h2>
                <span className="font-mono-tabular text-xs text-[#5C5852]">
                  ABAC ISOLATED RECORDS
                </span>
              </div>

              {orders.length === 0 ? (
                <div className="bg-[#FFFDF9] border border-[#101014] p-10 text-center space-y-4">
                  <p className="text-sm text-[#4A463E]">
                    {lang === 'en'
                      ? 'You have not placed any orders yet.'
                      : 'आपने अभी तक कोई ऑर्डर नहीं किया है।'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('services')}
                    className="min-h-[44px] px-5 py-2.5 bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs font-mono-tabular font-bold uppercase tracking-wider transition-colors"
                  >
                    {lang === 'en' ? 'Explore Services' : 'सेवाएं देखें'}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto bg-[#FFFDF9] border border-[#101014]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#101014] bg-[#EFE9DC] font-mono-tabular text-[11px] uppercase tracking-wider text-[#5C5852]">
                        <th className="py-3.5 px-4 font-bold">
                          {lang === 'en' ? 'Order ID' : 'ऑर्डर आईडी'}
                        </th>
                        <th className="py-3.5 px-4 font-bold">
                          {lang === 'en' ? 'Service' : 'सेवा'}
                        </th>
                        <th className="py-3.5 px-4 font-bold text-right">
                          {lang === 'en' ? 'Fee' : 'शुल्क'}
                        </th>
                        <th className="py-3.5 px-4 font-bold">
                          {lang === 'en'
                            ? 'Status & Payment'
                            : 'स्थिति और भुगतान'}
                        </th>
                        <th className="py-3.5 px-4 font-bold text-right">
                          {lang === 'en' ? 'Action' : 'कार्य'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCD4C6]">
                      {orders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#F7F3EA]">
                          <td className="py-4 px-4 font-mono-tabular font-bold text-[#C83713] whitespace-nowrap">
                            {ord.orderNumber}
                          </td>
                          <td className="py-4 px-4 text-[#101014]">
                            <div className="font-bold">
                              {lang === 'en'
                                ? ord.serviceTitleEn
                                : ord.serviceTitleHi}
                            </div>
                            <div className="text-xs text-[#6B6459] font-mono-tabular">
                              {ord.createdAt.slice(0, 10)}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-mono-tabular font-bold text-[#101014] whitespace-nowrap">
                            ₹{ord.priceInr}
                          </td>
                          <td className="py-4 px-4 text-xs text-[#4A463E]">
                            <span className="font-bold text-[#101014]">
                              {ord.status}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono-tabular">
                              {ord.paymentStatus}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectOrderNumber(ord.orderNumber);
                                onNavigate('track-order');
                              }}
                              className="min-h-[38px] px-3.5 py-1.5 bg-[#101014] hover:bg-[#FF5C35] text-white font-mono-tabular font-bold text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-1"
                            >
                              <span>
                                {lang === 'en'
                                  ? 'Track / Download'
                                  : 'ट्रैक / डाउनलोड'}
                              </span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // MODE: TRACK ORDER STATUS, UPI VERIFICATION & DELIVERABLE VAULT
  // ============================================================================
  const filesForActiveOrder = activeOrder
    ? orderFiles[activeOrder.orderNumber] ||
      orderFiles[activeOrder.id] ||
      (mode === 'track-order' && !verifiedCustomerId
        ? DEMO_SAMPLE_FILES[activeOrder.orderNumber]
        : undefined) ||
      []
    : [];
  const deliverables = filesForActiveOrder.filter(
    (f) => f.fileCategory === 'final_deliverable'
  );
  const readyToDownload = deliverables.filter(file =>
    isSafeDataUrl(file.dataUrl) || /^https?:\/\//i.test(file.dataUrl) || file.dataUrl.startsWith('/')
  );
  const customerUploadedDocs = filesForActiveOrder.filter(
    (f) => f.fileCategory !== 'final_deliverable'
  );
  const historyForActiveOrder = activeOrder
    ? orderHistory[activeOrder.orderNumber] ||
      orderHistory[activeOrder.id] ||
      (mode === 'track-order' && !verifiedCustomerId
        ? DEMO_SAMPLE_HISTORY[activeOrder.orderNumber]
        : undefined) ||
      []
    : [];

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
                  id="track-order-id-input"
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
                      ₹{activeOrder.priceInr} · {activeOrder.paymentStatus}
                    </div>
                  </div>

                  {canCustomerCancelOrder(activeOrder.status) && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onCancelOrder(activeOrder);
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
                <div>{activeOrder.status==='Submitted'&&activeOrder.paymentStatus==='Verified'
                  ?(en?'Payment verified. The centre will review your request.':'भुगतान की पुष्टि हो गई। केंद्र अब आवेदन जाँचेगा।')
                  :trackingCopy[activeOrder.status]?.[lang === 'en' ? 1 : 2]}</div>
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
              {!isDemoOrder&&verifiedCustomerId===activeOrder.customerId&&<OrderBill en={en} order={activeOrder}/>}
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
                <div className="bg-amber-50 border-l-4 border-amber-600 p-5 space-y-4">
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
                      type="submit" disabled={processing}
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
                      {activeOrder.paymentStatus}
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
                    activeOrder.paymentStatus !== 'Pending Verification' &&
                    canCustomerSubmitUtr(activeOrder.status, activeOrder.paymentStatus) && (() => {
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
                              aria-label={`Dynamic UPI QR for Order ${activeOrder.orderNumber}`}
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

                  <p className="text-xs text-[#4A463E] leading-relaxed">
                    {lang === 'en'
                      ? settings.paymentInstructionsEn
                      : settings.paymentInstructionsHi}
                  </p>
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
                    <div>
                      <label
                        htmlFor="upi-utr-input"
                        className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                      >
                        {lang === 'en'
                          ? '12-Digit UPI UTR / Transaction Reference Number *'
                          : '12-अंकों का UPI UTR / ट्रांजेक्शन रेफरेंस नंबर *'}
                      </label>
                      <input
                        id="upi-utr-input"
                        type="text"
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value)}
                        placeholder={
                          activeOrder.paymentUtr || 'e.g., 429183746512'
                        }
                        className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F3EA] border border-[#101014] text-sm font-mono-tabular text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="min-h-[42px] px-3.5 py-2 bg-[#EFE9DC] hover:bg-[#DCD4C6] border border-[#101014] text-[#101014] text-xs font-semibold cursor-pointer flex items-center gap-1.5">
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
                          disabled={processing} onChange={e=>prepareUpload(e,true)}
                          className="sr-only"
                        />
                      </label>

                      <button
                        type="submit" disabled={processing}
                        className="min-h-[42px] px-5 py-2 bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        {lang === 'en'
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
