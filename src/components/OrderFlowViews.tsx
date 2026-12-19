import { taskFor } from '../utils/serviceFinder';
import {CheckoutOffer} from './Rewards';
import type {Offer} from '../utils/business';
import {OrderBill} from './OrderBill';
import {ServicePolicy} from './ServicePolicy';
import {ReuseFile} from './DocumentPermission';
import {ReduceFile} from './ReduceFile';
import {choices,fieldsFor,filesFor} from '../utils/orderOptions';
import React from 'react';
import {
  AppView,
  CenterSettings,
  DigitalService,
  DocumentLibraryItem,
  Language,
  ServiceCustomField,
  ServiceOrder,
  UserProfile,
} from '../types';
import {
  buildDynamicUpiUri,
  buildOrderWhatsAppDispatchUrl,
  cleanDocumentLabel,
  generateQrMatrix,
  getAcceptAttributeForFormats,
  getServiceDocumentRequirements,
  sanitizeString,
  StructuredDocRequirement,
  validateCustomerOrderInput,
  validateFileForDocumentRequirement,
  validateServiceDocumentChecklistUploads,
  validateUploadedFile,
} from '../utils/rules';
import { BUSINESS_INFO } from '../config/businessInfo';
import { BrandLogo } from './BrandLogo';
import {
  CheckCircle2,
  Upload,
  Trash2,
  AlertCircle,
  FileText,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
  Plus,
  Paperclip,
  Check,
  Clock,
  Mic,
  Square,
  Volume2,
  QrCode,
  MessageCircle,
} from 'lucide-react';

export interface PendingUploadItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  documentTypeId?: string;
  documentLabelEn?: string;
  documentLabelHi?: string;
}

interface OrderFlowViewsProps {
  orders:ServiceOrder[];
  mode: 'order-form' | 'order-confirmation';
  lang: Language;
  service: DigitalService | null;
  initialTask?: string;
  documentLibrary?: DocumentLibraryItem[];
  userProfile: UserProfile | null;
  confirmedOrder: ServiceOrder | null;
  isSubmitting: boolean;
  canSubmitOnline: boolean;
  settings: CenterSettings;
  onSignInForOrder: () => void;
  onCreateOrder: (payload: {
    service: DigitalService;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    customerLocation: string;
    formResponsesSummary: string;
    customerNotes: string;
    offer?:Offer;
    uploads: PendingUploadItem[];
    consent?:boolean;
    voiceNoteDataUrl?: string;
    paymentMode?: string;
  }) => Promise<void>;
  onNavigate: (view: AppView) => void;
  onTrackSpecificOrder: (orderNumber: string) => void;
}

export const OrderFlowViews: React.FC<OrderFlowViewsProps> = ({
  mode, orders, initialTask,
  lang,
  service,
  documentLibrary = [],
  userProfile,
  confirmedOrder,
  isSubmitting,
  canSubmitOnline,
  settings,
  onSignInForOrder,
  onCreateOrder,
  onNavigate,
  onTrackSpecificOrder,
}) => {
  const [checkingOffer,setCheckingOffer]=React.useState(false);
  const [offer,setOffer]=React.useState<Offer>();
  const [step, setStep] = React.useState<'details' | 'review'>('details');
  const [customerName, setCustomerName] = React.useState(
    userProfile?.displayName || ''
  );
  const [customerPhone, setCustomerPhone] = React.useState(
    userProfile?.phone || ''
  );
  const [customerEmail, setCustomerEmail] = React.useState(
    userProfile?.email || ''
  );
  const [customerLocation, setCustomerLocation] = React.useState(
    userProfile?.villageOrTown || 'Kateya, Gopalganj'
  );
  const [customValues, setCustomValues] = React.useState<Record<string, string>>(
    {}
  );
  const [customerNotes, setCustomerNotes] = React.useState('');

  // Voice Note Recorder State (30-second MediaRecorder)
  const [voiceNoteDataUrl, setVoiceNoteDataUrl] = React.useState<string>('');
  const [isRecordingVoice, setIsRecordingVoice] = React.useState(false);
  const [isPreparingVoice, setIsPreparingVoice] = React.useState(false);
  const [recordingSeconds, setRecordingSeconds] = React.useState(0);
  const [voiceStatusMsg, setVoiceStatusMsg] = React.useState<string | null>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const mediaStreamRef = React.useRef<MediaStream | null>(null);
  const recordTimerRef = React.useRef<number | null>(null);

  // Payment Mode State for Dynamic UPI QR & WhatsApp Dispatch
  const [paymentMode, setPaymentMode] = React.useState<string>(
    'UPI QR Instant Scan'
  );

  // Per-Document Upload State: docId -> array of files
  const [uploadsByDocId, setUploadsByDocId] = React.useState<
    Record<string, PendingUploadItem[]>
  >({});

  // Additional optional files uploaded by customer
  const [additionalUploads, setAdditionalUploads] = React.useState<
    PendingUploadItem[]
  >([]);

  // Per-slot upload error messages
  const [slotErrors, setSlotErrors] = React.useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Hidden file inputs refs map
  const fileInputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});

  const stopActiveVoiceRecording = React.useCallback(() => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecordingVoice(false);
  }, []);

  React.useEffect(() => {
    return () => {
      stopActiveVoiceRecording();
    };
  }, [stopActiveVoiceRecording]);

  const handleStartVoiceRecording = async () => {
    setVoiceStatusMsg(null);
    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceStatusMsg(
        lang === 'en'
          ? 'Microphone unavailable. You can type your instructions below.'
          : 'माइक्रोफ़ोन उपलब्ध नहीं है। आप अपने निर्देश लिख सकते हैं।'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 96000 });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = (recorder.mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunks, { type: mimeType });
        if (
          !/^audio\/(webm|ogg|mp4|mpeg|aac|wav)$/.test(mimeType) ||
          blob.size === 0 ||
          blob.size > 500 * 1024
        ) {
          setIsPreparingVoice(false);
          setVoiceStatusMsg(lang === 'en'
            ? 'This recording could not be attached. Try a shorter recording or type your instructions.'
            : 'रिकॉर्डिंग जोड़ नहीं सके। छोटी रिकॉर्डिंग करें या निर्देश लिखें।');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          setVoiceNoteDataUrl(String(reader.result || ''));
        };
        reader.onerror = () => {
          setVoiceStatusMsg(lang === 'en'
            ? 'We could not read the recording. Please try again.'
            : 'रिकॉर्डिंग पढ़ नहीं सके। फिर से कोशिश करें।');
        };
        reader.onloadend = () => setIsPreparingVoice(false);
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setIsPreparingVoice(true);
      setIsRecordingVoice(true);
      setRecordingSeconds(0);

      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev + 1 >= 30) {
            stopActiveVoiceRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      stopActiveVoiceRecording();
      setIsPreparingVoice(false);
      setVoiceStatusMsg(
        lang === 'en'
          ? 'Microphone permission was unavailable. You can type your instructions below.'
          : 'माइक्रोफ़ोन की अनुमति नहीं मिली। आप अपने निर्देश लिख सकते हैं।'
      );
    }
  };

  React.useEffect(() => {
    if (userProfile) {
      if (!customerName && userProfile.displayName)
        setCustomerName(userProfile.displayName);
      if (!customerPhone && userProfile.phone)
        setCustomerPhone(userProfile.phone);
      if (!customerEmail && userProfile.email)
        setCustomerEmail(userProfile.email);
      if (!customerLocation && userProfile.villageOrTown)
        setCustomerLocation(userProfile.villageOrTown);
    }
  }, [userProfile]);

  const en=lang==='en';
  const options=choices[service?.id||'']||[];
  const [task,setTask]=React.useState(()=>service ? taskFor(service,initialTask) : '');
  const [consent,setConsent]=React.useState(false);
  const revision=React.useRef(0);
  const [reading,setReading]=React.useState(0);
  React.useLayoutEffect(()=>{
    window.scrollTo({top:0,behavior:'instant'});
  },[step,mode]);
  const customFields: ServiceCustomField[] = React.useMemo(() => {
    if (!service) return [];
    try {
      return fieldsFor(service.id,task,JSON.parse(service.customFieldsJson || '[]'));
    } catch {
      return [];
    }
  }, [service?.id,service?.customFieldsJson,task]);

  // Structured document requirements from single source of truth
  const docRequirements: StructuredDocRequirement[] = React.useMemo(() => {
    if (!service) return [];
    return filesFor(task,getServiceDocumentRequirements(service, documentLibrary))
      .sort((a, b) => Number(b.required) - Number(a.required));
  }, [service, documentLibrary,task]);

  React.useEffect(() => {
    const initial: Record<string, string> = {};
    for (const f of customFields) {
      if (f.type === 'select' && f.options && f.options.length > 0) {
        initial[f.id] = f.options[0];
      }
    }
    revision.current++;
    setConsent(false);
    setCustomValues(initial);
    setUploadsByDocId({});
    setAdditionalUploads([]);
    setSlotErrors({});
    setStep('details');
    setErrorMsg(null);
  }, [service?.id, customFields]);

  // Derived upload stats
  const completeness = React.useMemo(() => {
    return validateServiceDocumentChecklistUploads(docRequirements, uploadsByDocId);
  }, [docRequirements, uploadsByDocId]);

  const totalAttachedFilesCount = React.useMemo(() => {
    let count = additionalUploads.length;
    for (const files of Object.values(uploadsByDocId)) {
      count += files.length;
    }
    return count;
  }, [uploadsByDocId, additionalUploads]);

  // Flattened uploads list
  const allFlattenedUploads = React.useMemo(() => {
    const list: PendingUploadItem[] = [];
    for (const [docId, files] of Object.entries(uploadsByDocId)) {
      const req = docRequirements.find((r) => r.docId === docId);
      if(!req)continue;
      for (const f of files) {
        list.push({
          ...f,
          documentTypeId: docId,
          documentLabelEn: req?.labelEn || f.fileName,
          documentLabelHi: req?.labelHi || f.fileName,
        });
      }
    }
    for (const addFile of additionalUploads) {
      list.push({
        ...addFile,
        documentTypeId: 'doc-additional-supporting',
        documentLabelEn: 'Additional Supporting Document',
        documentLabelHi: 'अतिरिक्त सहायक दस्तावेज़',
      });
    }
    return list;
  }, [uploadsByDocId, additionalUploads, docRequirements]);

  // ============================================================================
  // MODE: ORDER CONFIRMATION CERTIFICATE
  // ============================================================================
  if (mode === 'order-confirmation' && confirmedOrder) {
    const confirmUpiUri = settings.isUpiConfigured && confirmedOrder.status!=='Cancelled' && confirmedOrder.paymentStatus==='Unpaid' && confirmedOrder.paymentMode !== 'Pay at Shop Counter' ? buildDynamicUpiUri({
      upiId: settings.upiId,
      payeeName: settings.payeeName,
      amountInr: confirmedOrder.priceInr,
      orderNumber: confirmedOrder.orderNumber,
    }) : '';
    const showUpi = Boolean(confirmUpiUri);
    const confirmQrMatrix = confirmUpiUri ? generateQrMatrix(confirmUpiUri) : [];
    const confirmWhatsAppUrl = buildOrderWhatsAppDispatchUrl({
      whatsappNumber: BUSINESS_INFO.whatsappNumber,
      orderNumber: confirmedOrder.orderNumber,
      customerName: confirmedOrder.customerName,
      customerPhone: confirmedOrder.customerPhone,
      serviceTitle:
        lang === 'en'
          ? confirmedOrder.serviceTitleEn
          : confirmedOrder.serviceTitleHi,
      totalTariffInr: confirmedOrder.priceInr,
      paymentMode: confirmedOrder.paymentMode || paymentMode,
      hasVoiceNote: Boolean(confirmedOrder.voiceNoteDataUrl),
    });

    return (
      <div className="bg-[#F7F3EA] min-h-screen">
        <section className="editorial-dark-grid text-[#F7F3EA] border-b border-[#272732] py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <BrandLogo variant="badge" lang={lang} showSubtitle={false} />
              <div className="inline-flex items-center gap-2 font-mono-tabular text-xs font-bold uppercase tracking-[0.2em] text-[#FFB547]">
                <CheckCircle2 className="w-4 h-4 text-[#FF5C35]" />
                <span>
                  {lang === 'en'
                    ? 'ORDER RECEIVED · AWAITING REVIEW'
                    : 'ऑर्डर सफलतापूर्वक दर्ज हो गया है'}
                </span>
              </div>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#F7F3EA] tracking-tight leading-[1.05]">
              {lang === 'en'
                ? 'Order received'
                : 'ऑर्डर प्राप्त हुआ'}
            </h1>

            <p className="text-sm sm:text-base text-[#D8D3C8] max-w-2xl leading-relaxed">
              {lang === 'en'
                ? 'Aditya Online Centre has received your order and documents. Use your order number to track its status or contact the centre.'
                : 'आदित्य ऑनलाइन सेंटर को आपका ऑर्डर और दस्तावेज़ मिल गए हैं। स्थिति देखने या सेंटर से संपर्क करने के लिए ऑर्डर नंबर का उपयोग करें।'}
            </p>

            {/* Glassmorphic Architectural Order Number Monolith */}
            <div className="glass-obsidian-panel p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#A09D96]">
                  {lang === 'en' ? 'UNIQUE ORDER ID' : 'यूनिक ऑर्डर आईडी'}
                </div>
                <div
                  data-testid="confirmed-order-number"
                  className="text-2xl sm:text-3xl font-extrabold text-[#FFB547] font-mono-tabular mt-1 tracking-wider"
                >
                  {confirmedOrder.orderNumber}
                </div>
              </div>

              <div className="sm:text-right border-t sm:border-t-0 pt-4 sm:pt-0 border-white/10">
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#A09D96]">
                  {lang === 'en' ? 'TARIFF & STATUS' : 'सेवा शुल्क और स्थिति'}
                </div>
                <div className="text-lg font-bold text-[#F7F3EA] font-mono-tabular mt-1">
                  ₹{confirmedOrder.priceInr} · {confirmedOrder.status}
                </div>
              </div>
              {showUpi && <a className="paper-btn primary" href={confirmUpiUri}>
                {lang === 'en' ? 'Pay with UPI' : 'UPI से भुगतान करें'}
              </a>}
            </div>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
          <OrderBill en={en} order={confirmedOrder}/>
          {/* Dynamic UPI QR + WhatsApp Dispatch Card on Confirmation */}
          <div className="rounded-2xl bg-[#101014] text-[#F7F3EA] border border-[#272732] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {showUpi && <div className="md:col-span-4 flex flex-col items-center justify-center bg-white p-4 rounded-xl border-2 border-[#FFB547]">
              <svg
                data-testid="confirmed-dynamic-upi-qr-svg"
                viewBox={`-4 -4 ${confirmQrMatrix.length + 8} ${confirmQrMatrix.length + 8}`}
                className="w-40 h-40"
                shapeRendering="crispEdges"
                role="img"
                aria-label={`Dynamic UPI QR for ₹${confirmedOrder.priceInr}`}
              >
                {confirmQrMatrix.map((row, rIdx) =>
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
              <div className="mt-2 text-center font-mono-tabular text-[11px] font-bold text-[#101014]">
                SCAN & PAY ₹{confirmedOrder.priceInr}
              </div>
            </div>}

            <div className={showUpi ? 'md:col-span-8 space-y-4' : 'md:col-span-12 space-y-4'}>
              {showUpi && <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono-tabular text-[11px] font-bold">
                <QrCode className="w-3.5 h-3.5" />
                <span>
                  {lang === 'en'
                    ? `DYNAMIC UPI QR · ₹${confirmedOrder.priceInr} LOCKED`
                    : `डायनामिक UPI QR · ₹${confirmedOrder.priceInr} निर्धारित`}
                </span>
              </div>}
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {lang === 'en'
                  ? 'Payment and order support'
                  : 'भुगतान और ऑर्डर सहायता'}
              </h2>
              <p className="text-xs sm:text-sm text-[#D8D3C8] leading-relaxed">
                {lang === 'en'
                  ? (showUpi ? 'Pay the exact fee with UPI and submit your transaction reference on the tracking page.' : 'Contact the centre with your order number for payment instructions.')
                  : (showUpi ? 'UPI से तय शुल्क दें और ट्रैकिंग पेज पर अपना ट्रांजेक्शन नंबर जमा करें।' : 'भुगतान की जानकारी के लिए अपना ऑर्डर नंबर लेकर सेंटर से संपर्क करें।')}
              </p>
              {showUpi && <p className="text-sm text-[#F7F3EA] break-all">
                {settings.payeeName} · {settings.upiId}
              </p>}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={confirmWhatsAppUrl}
                  rel="noopener noreferrer"
                  data-testid="confirm-whatsapp-dispatch-btn"
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-[0_10px_25px_-5px_rgba(16,185,129,0.5)]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {lang === 'en'
                      ? 'Contact on WhatsApp'
                      : 'WhatsApp पर संपर्क करें'}
                  </span>
                </a>

              </div>
            </div>
          </div>

          <div className="border-t-2 border-b border-[#101014] divide-y divide-[#DCD4C6]">
            <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <div className="font-mono-tabular text-xs uppercase tracking-wider text-[#5C5852]">
                {lang === 'en' ? '01. Selected Service' : '01. चयनित सेवा'}
              </div>
              <div className="sm:col-span-2 font-bold text-[#101014]">
                {lang === 'en'
                  ? confirmedOrder.serviceTitleEn
                  : confirmedOrder.serviceTitleHi}
              </div>
            </div>

            <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <div className="font-mono-tabular text-xs uppercase tracking-wider text-[#5C5852]">
                {lang === 'en' ? '02. Applicant' : '02. ग्राहक विवरण'}
              </div>
              <div className="sm:col-span-2 font-mono-tabular font-semibold text-[#101014]">
                {confirmedOrder.customerName} ({confirmedOrder.customerPhone}) —{' '}
                {confirmedOrder.customerLocation}
              </div>
            </div>

            <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <div className="font-mono-tabular text-xs uppercase tracking-wider text-[#5C5852]">
                {lang === 'en' ? '03. Attached Documents' : '03. संलग्न दस्तावेज़'}
              </div>
              <div className="sm:col-span-2 font-mono-tabular font-semibold text-[#101014]">
                {confirmedOrder.uploadedFileCount}{' '}
                {lang === 'en' ? 'file(s) attached' : 'फ़ाइलें जुड़ी हैं'}
                {confirmedOrder.voiceNoteDataUrl
                  ? lang === 'en'
                    ? ' + Voice Instruction Note'
                    : ' + वॉइस निर्देश'
                  : ''}
              </div>
            </div>

            <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <div className="font-mono-tabular text-xs uppercase tracking-wider text-[#5C5852]">
                {lang === 'en' ? '04. Submitted Summary' : '04. दर्ज विवरण'}
              </div>
              <div className="sm:col-span-2 text-[#4A463E]">
                {confirmedOrder.formResponsesSummary}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => onTrackSpecificOrder(confirmedOrder.orderNumber)}
              className="min-h-[48px] px-6 py-3.5 bg-[#B43617] hover:bg-[#982D11] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <span>
                {lang === 'en'
                  ? 'Track Order & UPI Payment'
                  : 'ऑर्डर ट्रैक करें और UPI भुगतान देखें'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="min-h-[48px] px-6 py-3.5 bg-[#101014] hover:bg-[#272732] text-[#F7F3EA] font-semibold text-sm transition-colors"
            >
              {lang === 'en' ? 'Go to Customer Portal' : 'ग्राहक पोर्टल पर जाएं'}
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!service) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="bg-[#FFFDF9] border border-[#101014] p-8 space-y-4">
          <h2 className="text-xl font-bold text-[#101014] font-display">
            {lang === 'en'
              ? 'Please select a digital service first'
              : 'कृपया पहले एक सेवा चुनें'}
          </h2>
          <p className="text-sm text-[#5C5852]">
            {lang === 'en'
              ? 'Browse our catalog of resumes, government form-filling, scholarships, and PDF services.'
              : 'हमारे कैटलॉग से रिज्यूमे, सरकारी फॉर्म, छात्रवृत्ति और पीडीएफ सेवाओं में से चुनें।'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="min-h-[44px] px-5 py-2.5 bg-[#B43617] hover:bg-[#982D11] text-white text-sm font-semibold"
          >
            {lang === 'en' ? 'Browse All Services' : 'सभी सेवाएं देखें'}
          </button>
        </div>
      </section>
    );
  }

  // Handle file selection for a specific document requirement
  const handleSlotFileChange = (
    req: StructuredDocRequirement,
    file:File
  ) => {
    const epoch=revision.current;
    setSlotErrors((prev) => {
      const next = { ...prev };
      delete next[req.docId];
      return next;
    });
    setErrorMsg(null);


    const validation = validateFileForDocumentRequirement(
      { name: file.name, type: file.type, size: file.size },
      req
    );

    if (!validation.valid) {
      setSlotErrors((prev) => ({
        ...prev,
        [req.docId]: lang === 'en' ? validation.errorEn! : validation.errorHi!,
      }));

      return;
    }

    const reader = new FileReader();
    setReading(n=>n+1);
    reader.onloadend=()=>setReading(n=>n-1);
    reader.onerror=()=>setErrorMsg(en?'File could not be read.':'फ़ाइल पढ़ नहीं सके।');
    reader.onload = () => {
      if(epoch!==revision.current)return;
      const dataUrl = String(reader.result || '');
      const newItem: PendingUploadItem = {
        id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fileName: sanitizeString(file.name, 140),
        mimeType: file.type,
        sizeBytes: file.size,
        dataUrl,
        documentTypeId: req.docId,
        documentLabelEn: req.labelEn,
        documentLabelHi: req.labelHi,
      };

      setUploadsByDocId((prev) => {
        const existing = prev[req.docId] || [];
        if (req.allowMultiple) {
          return {
            ...prev,
            [req.docId]: [...existing.slice(0, 2), newItem],
          };
        }
        return {
          ...prev,
          [req.docId]: [newItem],
        };
      });
    };
    reader.readAsDataURL(file);

  };

  const handleRemoveSlotFile = (docId: string, fileId: string) => {
    setUploadsByDocId((prev) => {
      const current = prev[docId] || [];
      const updated = current.filter((f) => f.id !== fileId);
      if (updated.length === 0) {
        const next = { ...prev };
        delete next[docId];
        return next;
      }
      return { ...prev, [docId]: updated };
    });
  };

  const handleTriggerFileInput = (docId: string) => {
    const input = fileInputRefs.current[docId];
    if (input) {
      input.click();
    }
  };

  // Handle additional optional file upload
  const handleAdditionalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (totalAttachedFilesCount >= 10) {
      setErrorMsg(
        lang === 'en'
          ? 'Maximum 10 total files allowed per order.'
          : 'प्रति ऑर्डर अधिकतम 10 फ़ाइलों की अनुमति है।'
      );
      return;
    }

    const file = files[0];
    const check = validateUploadedFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!check.valid) {
      setErrorMsg(lang === 'en' ? check.errorEn! : check.errorHi!);
      e.target.value = '';
      return;
    }

    const epoch=revision.current;
    setReading(n=>n+1);
    const reader = new FileReader();
    reader.onloadend=()=>setReading(n=>n-1);
    reader.onerror=()=>setErrorMsg(en?'File could not be read.':'फ़ाइल पढ़ नहीं सके।');
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if(epoch!==revision.current)return;
      setAdditionalUploads((prev) => [
        ...prev,
        {
          id: `add-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: sanitizeString(file.name, 140),
          mimeType: file.type,
          sizeBytes: file.size,
          dataUrl,
          documentTypeId: 'doc-additional-supporting',
          documentLabelEn: 'Additional Supporting Document',
          documentLabelHi: 'अतिरिक्त सहायक दस्तावेज़',
        },
      ]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const contactValidation = validateCustomerOrderInput({
      customerName,
      customerPhone,
      customerLocation,
      requiredCustomFields: customFields.map((f) => ({
        id: f.id,
        label: lang === 'en' ? f.labelEn : f.labelHi,
        required: f.required,
      })),
      customFieldValues: customValues,
    });

    if (!contactValidation.valid) {
      setErrorMsg(
        lang === 'en' ? contactValidation.errorEn! : contactValidation.errorHi!
      );
      return;
    }

    const checklistCheck = validateServiceDocumentChecklistUploads(
      docRequirements,
      uploadsByDocId
    );

    if (!checklistCheck.valid) {
      setErrorMsg(
        lang === 'en'
          ? `Missing required documents: Please upload ${checklistCheck.missingDocsEn.join(', ')} before continuing.`
          : `कृपया आगे बढ़ने से पहले आवश्यक दस्तावेज़ अपलोड करें: ${checklistCheck.missingDocsHi.join(', ')}`
      );
      return;
    }

    if (allFlattenedUploads.length > 12) {
      setErrorMsg(lang === 'en'
        ? 'Remove some attachments. An order can contain up to 12 files.'
        : 'कुछ अटैचमेंट हटाएँ। एक ऑर्डर में अधिकतम 12 फ़ाइलें हो सकती हैं।');
      return;
    }
    setConsent(false);
    setStep('review');
    window.scrollTo({ top: 0, behavior:"instant" });
  };

  const selectedTask=options.find(item=>item[0]===task);
  const formattedResponsesSummary = (selectedTask?selectedTask[1]+' / '+selectedTask[2]+' · ':'')+customFields
    .map((f) => {
      const val = sanitizeString(customValues[f.id] || 'N/A', 400);
      return `${f.labelEn}: ${val}`;
    })
    .join(' | ');

  const handleConfirmSubmit = async () => {
    if (!canSubmitOnline) {
      onSignInForOrder();
      return;
    }
    setErrorMsg(null);
    try {
      await onCreateOrder({
        service,
        customerName: sanitizeString(customerName, 100),
        customerPhone: sanitizeString(customerPhone, 20),
        customerEmail: sanitizeString(
          customerEmail,
          150
        ),
        customerLocation: sanitizeString(customerLocation, 120),
        formResponsesSummary: sanitizeString(
          formattedResponsesSummary || 'Standard Service Order',
          2400
        ),
        customerNotes: sanitizeString(customerNotes, 950),
        offer,
        uploads: allFlattenedUploads,
        consent:consent&&allFlattenedUploads.some(f=>f.documentTypeId!=='doc-additional-supporting'),
        voiceNoteDataUrl: voiceNoteDataUrl || undefined,
        paymentMode: settings.isUpiConfigured ? paymentMode : 'Pay at Shop Counter',
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Could not submit order. Please check your inputs.'
          : 'ऑर्डर जमा करने में समस्या हुई। कृपया पुनः प्रयास करें।'
      );
    }
  };

  return (
    <div className="bg-[#F7F3EA] min-h-screen">
      {/* Dark Charcoal Architectural Masthead */}
      <section className="editorial-dark-grid text-[#F7F3EA] border-b border-[#272732]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#272732]">
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="min-h-[40px] px-3 py-1.5 bg-[#16161E] border border-[#272732] hover:border-[#FF5C35] text-xs font-mono-tabular uppercase tracking-wider text-[#F7F3EA] transition-colors flex items-center gap-2"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FF5C35]" />
              <span>
                {lang === 'en' ? 'Back to Services' : 'सेवा सूची पर वापस जाएं'}
              </span>
            </button>

            <strong className="text-sm">{lang === 'en' ? 'Step' : 'चरण'} {step === 'details' ? '1' : '2'} / 2</strong>
          </div>

          {/* 2-Step Visual Progress Bar */}
          <div
            data-testid="order-step-progress-bar"
            className="pt-5 pb-2 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  step === 'details'
                    ? 'bg-[#FF5C35]/15 border-[#FF5C35] text-white shadow-[0_0_20px_-6px_rgba(255,92,53,0.45)]'
                    : 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-mono-tabular text-xs font-extrabold flex items-center justify-center shrink-0 ${
                    step === 'details'
                      ? 'bg-[#B43617] text-white'
                      : 'bg-emerald-500 text-white'
                  }`}
                >
                  {step === 'details' ? '01' : <Check className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold truncate">
                    {lang === 'en'
                      ? 'Details & files'
                      : 'विवरण और फ़ाइलें'}
                  </div>
                </div>
              </div>

              <div
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  step === 'review'
                    ? 'bg-[#FF5C35]/15 border-[#FF5C35] text-white shadow-[0_0_20px_-6px_rgba(255,92,53,0.45)]'
                    : 'bg-white/[0.03] border-white/10 text-[#9E988E]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-mono-tabular text-xs font-extrabold flex items-center justify-center shrink-0 ${
                    step === 'review'
                      ? 'bg-[#B43617] text-white'
                      : 'bg-white/10 text-[#9E988E]'
                  }`}
                >
                  02
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold truncate">
                    {lang === 'en'
                      ? 'Review and submit'
                      : 'जाँच और पुष्टि'}
                  </div>
                </div>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#FF5C35] via-[#FFB547] to-emerald-400 transition-all duration-500"
                style={{ width: step === 'details' ? '50%' : '100%' }}
              />
            </div>
          </div>

          <div className="order-overview pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F7F3EA] tracking-tight">
                {lang === 'en' ? service.titleEn : service.titleHi}
              </h1>
              <p className="text-xs sm:text-sm text-[#D8D3C8] max-w-2xl">
                {lang === 'en' ? service.descEn : service.descHi}
              </p>
            </div>

            <div className="order-price shrink-0 bg-[#14141C] border border-[#272732] px-5 py-3.5 sm:text-right">
              <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#A09D96]">
                {lang === 'en' ? 'SERVICE FEE' : 'सेवा शुल्क'}
              </div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#FFB547]">
                ₹{service.priceInr}
              </div>
              <div className="font-mono-tabular text-[11px] text-[#D8D3C8] flex items-center sm:justify-end gap-1 mt-0.5">
                <Clock className="w-3 h-3 text-[#FF5C35]" />
                <span>
                  {lang === 'en'
                    ? service.estimatedTimeEn
                    : service.estimatedTimeHi}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {errorMsg && (
          <div
            role="alert"
            className="mb-8 p-4 bg-red-50 border-l-4 border-red-600 text-sm text-red-900 flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="font-semibold">{errorMsg}</div>
          </div>
        )}

        {step === 'details' ? (
          <form
            onSubmit={handleProceedToReview}
            className="space-y-12"
            noValidate
          >
            {/* 01 // CUSTOMER CONTACT INFORMATION */}
            <div className="space-y-6">
              <div className="flex items-baseline justify-between border-b-2 border-[#101014] pb-3">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#101014] flex items-center gap-2.5">
                  <span className="font-mono-tabular text-xs font-bold text-[#AD3519]">
                    01
                  </span>
                  <span>
                    {lang === 'en'
                      ? 'Your contact details'
                      : 'ग्राहक संपर्क विवरण'}
                  </span>
                </h2>
                <span className="font-mono-tabular text-xs text-[#5C5852]">
                  {lang === 'en' ? '* MANDATORY' : '* अनिवार्य फ़ील्ड'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="order-customer-name"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en' ? 'Full Name *' : 'पूरा नाम *'}
                  </label>
                  <input
                    id="order-customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Enter your full name'
                        : 'अपना पूरा नाम लिखें'
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-customer-phone"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en'
                      ? '10-Digit Mobile / WhatsApp Number *'
                      : '10-अंकीय मोबाइल / व्हाट्सएप नंबर *'}
                  </label>
                  <input
                    id="order-customer-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] font-mono-tabular focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-customer-location"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Village / Ward / Town (Kateya & Nearby) *'
                      : 'गाँव / वार्ड / शहर (कटेया या आस-पास) *'}
                  </label>
                  <input
                    id="order-customer-location"
                    type="text"
                    required
                    value={customerLocation}
                    onChange={(e) => setCustomerLocation(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'e.g., Kateya Ward 04, Gopalganj'
                        : 'जैसे: कटेया वार्ड 04, गोपालगंज'
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-customer-email"
                    className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Email Address (Optional)'
                      : 'ईमेल पता (वैकल्पिक)'}
                  </label>
                  <input
                    id="order-customer-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 02 // SERVICE-SPECIFIC DYNAMIC PARAMETERS */}
            {options.length>0&&<fieldset className="order-options">
              <legend>{en?'What do you need?':'आपको कौन सी सहायता चाहिए?'}</legend>
              {options.map(([id,label,hi])=><label key={id}><input type="radio" name="task" value={id} checked={task===id}
                disabled={reading>0} onChange={()=>{
                  if((totalAttachedFilesCount||Object.values(customValues).some(Boolean))&&!window.confirm(en?'Switch request and clear service answers and attachments?':'अनुरोध बदलें और सेवा के जवाब व फ़ाइलें हटाएँ?'))return;
                  setTask(id);
                }}/>{en?label:hi}</label>)}
            </fieldset>}
            <p className="doc-policy">{en?'Enter OTPs, passwords and full ID or bank numbers only on official portals. Never send them to staff.':'OTP, पासवर्ड, पूरी पहचान या बैंक संख्या सिर्फ़ आधिकारिक पोर्टल पर खुद भरें। कर्मचारी को कभी न भेजें।'}</p>
            {customFields.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-baseline justify-between border-b-2 border-[#101014] pb-3">
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#101014] flex items-center gap-2.5">
                    <span className="font-mono-tabular text-xs font-bold text-[#AD3519]">
                      02
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'Service-Specific Details'
                        : 'सेवा से संबंधित आवश्यक जानकारी'}
                    </span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-5">
                  {customFields.map((field) => {
                    const inputId = `custom-field-${field.id}`;
                    return (
                      <div key={field.id}>
                        <label
                          htmlFor={inputId}
                          className="block font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#101014] mb-1.5"
                        >
                          {lang === 'en' ? field.labelEn : field.labelHi}{' '}
                          {field.required ? '*' : ''}
                        </label>
                        {field.type === 'select' ? (
                          <select
                            id={inputId}
                            value={customValues[field.id] || ''}
                            onChange={(e) =>
                              setCustomValues((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }))
                            }
                            className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                          >
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'textarea' ? (
                          <textarea
                            id={inputId}
                            rows={3}
                            value={customValues[field.id] || ''}
                            onChange={(e) =>
                              setCustomValues((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              lang === 'en'
                                ? field.placeholderEn
                                : field.placeholderHi
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                          />
                        ) : (
                          <input
                            id={inputId}
                            type="text"
                            value={customValues[field.id] || ''}
                            onChange={(e) =>
                              setCustomValues((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              lang === 'en'
                                ? field.placeholderEn
                                : field.placeholderHi
                            }
                            className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 03 // DYNAMIC DOCUMENT CHECKLIST UPLOADS (Per-Document Slots) */}
            {!docRequirements.length?<p className="doc-policy">{en?"No documents needed for this request.":"इस अनुरोध के लिए फ़ाइलें ज़रूरी नहीं हैं।"}</p>:<div key={task} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#101014] pb-3">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#101014] flex items-center gap-2.5">
                    <span className="font-mono-tabular text-xs font-bold text-[#AD3519]">
                      03
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'Required and optional documents'
                        : 'दस्तावेज़ अपलोड चेकलिस्ट'}
                    </span>
                  </h2>
                  <p className="text-xs text-[#5C5852] mt-1">
                    {lang === 'en'
                      ? 'Attach only what this service needs. Optional files can be left blank. You can attach up to 12 files.'
                      : 'केवल इस सेवा के लिए ज़रूरी दस्तावेज़ जोड़ें। वैकल्पिक फ़ाइलें छोड़ सकते हैं। अधिकतम 12 फ़ाइलें जोड़ सकते हैं।'}
                  </p>
                </div>

              </div>

              {/* Architectural Progress Strip */}
              <div className="bg-[#101014] text-[#F7F3EA] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 font-mono-tabular text-xs">
                    <span className="text-[#FFB547] font-bold">
                      {lang === 'en'
                        ? `${completeness.uploadedRequiredCount} OF ${completeness.totalRequiredCount} REQUIRED DOCUMENTS ATTACHED`
                        : `${completeness.totalRequiredCount} में से ${completeness.uploadedRequiredCount} आवश्यक दस्तावेज़ संलग्न`}
                    </span>
                    {completeness.valid && completeness.totalRequiredCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                        <Check className="w-3.5 h-3.5" />
                        {lang === 'en' ? 'COMPLETE' : 'पूर्ण'}
                      </span>
                    )}
                  </div>
                  <div className="w-full sm:w-72 bg-[#272732] h-1.5 overflow-hidden">
                    <div
                      className="bg-[#FF5C35] h-full transition-all duration-300"
                      style={{
                        width: `${
                          completeness.totalRequiredCount > 0
                            ? (completeness.uploadedRequiredCount /
                                completeness.totalRequiredCount) *
                              100
                            : 100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="font-mono-tabular text-xs text-[#D8D3C8]">
                  {totalAttachedFilesCount}{' '}
                  {lang === 'en' ? 'TOTAL FILES ATTACHED' : 'कुल फ़ाइलें'}
                </div>
              </div>

              {/* Dedicated Per-Document Drag-and-Drop Dashed Upload Zones */}
              <div
                className="grid grid-cols-1 gap-4"
                data-testid="order-document-checklist"
              >
                {docRequirements.map((req, idx) => {
                  const uploadedFiles = uploadsByDocId[req.docId] || [];
                  const isUploaded = uploadedFiles.length > 0;
                  const slotError = slotErrors[req.docId];
                  const acceptAttr = getAcceptAttributeForFormats(
                    req.allowedFormats
                  );
                  const cleanTitle = cleanDocumentLabel(
                    lang === 'en' ? req.labelEn : req.labelHi || req.labelEn
                  );

                  return (
                    <div
                      key={req.docId}
                      data-testid={`upload-slot-${req.docId}`}
                      className={`rounded-2xl border-2 border-dashed p-5 sm:p-6 transition-all duration-200 ${
                        isUploaded
                          ? 'bg-emerald-50/75 border-emerald-500 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.2)]'
                          : req.required
                          ? 'bg-[#FFFDF9] border-[#FF5C35]/60 hover:border-[#FF5C35] hover:bg-[#FFF9F6]'
                          : 'bg-[#F7F3EA]/80 border-[#C5BCAE] hover:border-[#101014]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`w-7 h-7 rounded-lg font-mono-tabular text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                isUploaded
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : req.required
                                  ? 'bg-[#FF5C35]/15 text-[#A93112] border border-[#FF5C35]/40'
                                  : 'bg-[#EFE9DC] text-[#5C5852]'
                              }`}
                            >
                              {isUploaded ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                String(idx + 1).padStart(2, '0')
                              )}
                            </span>
                            <h3 className="font-display font-bold text-base sm:text-lg text-[#101014]">
                              {cleanTitle}
                            </h3>
                            {req.required ? (
                              <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#A93112] bg-[#FFECE8] border border-[#FF5C35]/40 px-2.5 py-0.5 rounded-full">
                                {lang === 'en' ? 'Required' : 'अनिवार्य'}
                              </span>
                            ) : (
                              <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#5C5852] bg-[#EFE9DC] border border-[#DCD4C6] px-2.5 py-0.5 rounded-full">
                                {lang === 'en' ? 'Optional' : 'वैकल्पिक'}
                              </span>
                            )}
                            {isUploaded && (
                              <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-emerald-950 bg-emerald-200/80 border border-emerald-500/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                                {lang === 'en'
                                  ? 'Verified & Attached ✓'
                                  : 'संलग्न ✓'}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-[#5C5852]">
                            <span>
                              {lang === 'en' ? 'DROP OR SELECT' : 'प्रारूप'}:{' '}
                              {req.allowedFormats
                                .map((f) => f.toUpperCase())
                                .join(', ')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {lang === 'en' ? 'MAX SIZE' : 'अधिकतम साइज'}:{' '}
                              {req.maxSizeKb} KB
                            </span>
                          </div>

                          {(req.instructionsEn || req.instructionsHi) && (
                            <p className="text-xs text-[#4A463E] leading-relaxed pt-0.5">
                              {lang === 'en'
                                ? req.instructionsEn
                                : req.instructionsHi}
                            </p>
                          )}
                        </div>

                        {/* Upload Trigger Button */}
                        <div className="shrink-0">
                          <input
                            type="file"
                            id={`file-input-${req.docId}`}
                            ref={(el) => {
                              fileInputRefs.current[req.docId] = el;
                            }}
                            accept={acceptAttr}
                            aria-label={cleanTitle} tabIndex={-1}
                            onChange={e=>{const file=e.target.files?.[0];if(file)handleSlotFileChange(req,file);e.target.value=''}}
                            className="sr-only"
                          />
                          <button
                            type="button"
                            onClick={() => handleTriggerFileInput(req.docId)}
                            className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                              isUploaded
                                ? 'bg-white hover:bg-emerald-50 border border-emerald-600 text-emerald-900 shadow-sm'
                                : req.required
                                ? 'bg-gradient-to-r from-[#FF5C35] to-[#E54922] hover:from-[#FF6B47] hover:to-[#FF5C35] text-white shadow-[0_8px_20px_-6px_rgba(255,92,53,0.5)]'
                                : 'bg-[#101014] hover:bg-[#272732] text-white'
                            }`}
                          >
                            {isUploaded ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
                                <span>
                                  {lang === 'en' ? 'Replace File' : 'फ़ाइल बदलें'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'en'
                                    ? `Upload ${cleanTitle}`
                                    : `${cleanTitle} अपलोड करें`}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <ReduceFile req={req} en={en} attach={file=>handleSlotFileChange(req,file)}/>
                      {canSubmitOnline&&<ReuseFile orders={orders} docId={req.docId} en={en} attach={file=>handleSlotFileChange(req,file)}/>}
                      {/* Slot Error Message */}
                      {slotError && (
                        <div className="mt-3 p-3 bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                          <span>{slotError}</span>
                        </div>
                      )}

                      {/* Uploaded File Previews Inside This Document Slot */}
                      {isUploaded && (
                        <div className="mt-4 pt-3 border-t border-[#DCD4C6] space-y-2">
                          {uploadedFiles.map((up) => {
                            const isImage = up.mimeType.startsWith('image/');
                            return (
                              <div
                                key={up.id}
                                className="flex items-center justify-between gap-3 p-2.5 bg-[#F7F3EA] border border-[#DCD4C6] text-xs"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {isImage ? (
                                    <div className="w-10 h-10 overflow-hidden bg-white border border-[#DCD4C6] shrink-0">
                                      <img
                                        src={up.dataUrl}
                                        alt={up.fileName}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  ) : (
                                    <div className="w-10 h-10 bg-white border border-[#DCD4C6] flex items-center justify-center text-[#FF5C35] shrink-0">
                                      <FileText className="w-5 h-5" />
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <div className="font-semibold text-[#101014] truncate">
                                      {up.fileName}
                                    </div>
                                    <div className="text-[11px] text-[#5C5852] font-mono-tabular">
                                      {Math.max(
                                        1,
                                        Math.round(up.sizeBytes / 1024)
                                      )}{' '}
                                      KB ·{' '}
                                      {up.mimeType.split('/')[1]?.toUpperCase()}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleTriggerFileInput(req.docId)
                                    }
                                    className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#5C5852] hover:text-[#101014] hover:bg-white transition-colors"
                                  >
                                    {lang === 'en' ? 'Replace' : 'बदलें'}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Remove ${up.fileName}`}
                                    onClick={() =>
                                      handleRemoveSlotFile(req.docId, up.id)
                                    }
                                    className="min-h-[34px] min-w-[34px] flex items-center justify-center text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                          {req.allowMultiple && uploadedFiles.length < 3 && (
                            <button
                              type="button"
                              onClick={() => handleTriggerFileInput(req.docId)}
                              className="text-xs font-semibold text-[#FF5C35] hover:underline flex items-center gap-1 pt-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'en'
                                  ? '+ Add another page / file'
                                  : '+ दूसरा पृष्ठ या फ़ाइल जोड़ें'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!options.length && service.id!=='srv-citizen-form-support' && (
              <div className="p-5 bg-[#EFE9DC] border border-[#DCD4C6] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#101014] flex items-center gap-1.5">
                      <Paperclip className="w-4 h-4 text-[#FF5C35]" />
                      <span>
                        {lang === 'en'
                          ? 'Additional Supporting Document (Optional)'
                          : 'अतिरिक्त सहायक दस्तावेज़ (वैकल्पिक)'}
                      </span>
                    </h3>
                    <p className="text-xs text-[#4A463E] mt-0.5">
                      {lang === 'en'
                        ? 'Attach another document only if the centre needs it for this service. Use a masked ID where the official portal accepts it.'
                        : 'केवल ज़रूरी दस्तावेज़ जोड़ें। निजी नंबर ढक दें।'}
                    </p>
                  </div>

                  <label className="min-h-[40px] px-4 py-2 bg-[#FFFDF9] border border-[#101014] hover:bg-[#101014] hover:text-white text-[#101014] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors">
                    <Upload className="w-4 h-4 text-[#FF5C35]" />
                    <span>
                      {lang === 'en' ? 'Attach Extra File' : 'फ़ाइल जोड़ें'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.docx"
                      onChange={handleAdditionalFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {additionalUploads.length > 0 && (
                  <ul className="space-y-2 pt-2 border-t border-[#DCD4C6]">
                    {additionalUploads.map((up) => (
                      <li
                        key={up.id}
                        className="flex items-center justify-between gap-3 p-2.5 bg-[#FFFDF9] border border-[#DCD4C6] text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[#FF5C35] shrink-0" />
                          <span className="font-semibold text-[#101014] truncate">
                            {up.fileName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#5C5852] font-mono-tabular shrink-0">
                            {Math.max(1, Math.round(up.sizeBytes / 1024))} KB
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${up.fileName}`}
                          onClick={() =>
                            setAdditionalUploads((prev) =>
                              prev.filter((item) => item.id !== up.id)
                            )
                          }
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>)}
            </div>}

            {/* 04 // SPECIAL INSTRUCTIONS + VOICE NOTE RECORDER */}
            <div className="space-y-4">
              <div className="border-b-2 border-[#101014] pb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="order-special-notes"
                  className="font-display text-base sm:text-lg font-extrabold text-[#101014] flex items-center gap-2.5"
                >
                  <span className="font-mono-tabular text-xs font-bold text-[#AD3519]">
                    04
                  </span>
                  <span>
                    {lang === 'en'
                      ? 'Additional Instructions & Voice Note (हमें बोलकर बताएं)'
                      : 'अतिरिक्त निर्देश और वॉइस नोट (हमें बोलकर बताएं)'}
                  </span>
                </label>
                <span className="font-mono-tabular text-[11px] font-bold text-[#A93112]">
                  {lang === 'en'
                    ? 'HINDI / BHOJPURI / ENGLISH AUDIO SUPPORTED'
                    : 'हिंदी / भोजपुरी / अंग्रेजी ऑडियो समर्थित'}
                </span>
              </div>

              <textarea
                id="order-special-notes"
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Any specific layout requirement, urgent deadline, or spelling note...'
                    : 'कोई विशेष निर्देश या समय सीमा यहाँ लिखें...'
                }
                className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#101014] text-sm text-[#101014] focus:border-[#FF5C35] focus:outline-none"
              />

              {/* Browser MediaRecorder Voice Note Box */}
              <div
                data-testid="voice-note-recorder"
                className="rounded-2xl bg-[#101014] text-[#F7F3EA] border border-[#272732] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono-tabular text-xs font-bold text-[#FFB547]">
                      <Mic className="w-4 h-4 text-[#FF5C35]" />
                      <span>
                        {lang === 'en'
                          ? 'RECORD VOICE INSTRUCTIONS (हमें बोलकर बताएं · MAX 30s)'
                          : 'वॉइस निर्देश रिकॉर्ड करें (हमें बोलकर बताएं · अधिकतम 30 सेकंड)'}
                      </span>
                    </div>
                    <p className="text-xs text-[#D8D3C8]">
                      {lang === 'en'
                        ? 'Prefer speaking in Hindi or Bhojpuri instead of typing? Record a 30-second audio note for our Kateya operator.'
                        : 'टाइप करने के बजाय हिंदी या भोजपुरी में बोलकर बताना चाहते हैं? 30-सेकंड का ऑडियो संदेश रिकॉर्ड करें।'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isRecordingVoice ? (
                      <button
                        type="button"
                        data-testid="voice-note-record-btn"
                        onClick={handleStartVoiceRecording}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#B43617] hover:bg-[#982D11] text-white text-xs font-bold flex items-center gap-2 transition-colors shadow-sm"
                      >
                        <Mic className="w-4 h-4" />
                        <span>
                          {lang === 'en'
                            ? 'Record Voice Instructions (हमें बोलकर बताएं)'
                            : 'हमें बोलकर बताएं (Record Voice)'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="voice-note-stop-btn"
                        onClick={stopActiveVoiceRecording}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 animate-pulse"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {lang === 'en'
                            ? `Stop Recording (${recordingSeconds}s / 30s)`
                            : `रिकॉर्डिंग रोकें (${recordingSeconds}s / 30s)`}
                        </span>
                      </button>
                    )}


                  </div>
                </div>

                {voiceStatusMsg && (
                  <div className="text-xs text-emerald-300 font-mono-tabular">
                    {voiceStatusMsg}
                  </div>
                )}

                {voiceNoteDataUrl && (
                  <div
                    data-testid="voice-note-playback-box"
                    className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                      <Volume2 className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'en'
                          ? `Voice Instruction Attached (${Math.max(1, recordingSeconds)}s)`
                          : `वॉइस निर्देश संलग्न (${Math.max(1, recordingSeconds)} सेकंड)`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <audio
                        data-testid="voice-note-audio-player"
                        controls
                        src={voiceNoteDataUrl}
                        className="h-9 max-w-[240px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceNoteDataUrl('');
                          setVoiceStatusMsg(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs font-semibold"
                      >
                        {lang === 'en' ? 'Clear' : 'हटाएं'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#DCD4C6] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs font-mono-tabular">
                {completeness.valid ? (
                  <span className="text-emerald-800 font-bold flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    {lang === 'en'
                      ? 'ALL REQUIRED DOCUMENTS ATTACHED · READY FOR REVIEW'
                      : 'सभी आवश्यक दस्तावेज़ संलग्न हैं · समीक्षा के लिए तैयार'}
                  </span>
                ) : (
                  <span className="text-[#A93112] font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    {lang === 'en'
                      ? `MISSING: ${completeness.missingDocsEn.join(', ')}`
                      : `शेष: ${completeness.missingDocsHi.join(', ')}`}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isPreparingVoice||reading>0}
                className="min-h-[48px] px-7 py-3.5 bg-[#B43617] hover:bg-[#982D11] disabled:opacity-60 text-white font-bold text-sm transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                <span>
                  {lang === 'en'
                    ? 'Review Order Details'
                    : 'ऑर्डर विवरण की समीक्षा करें'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          /* STEP 2: REVIEW & CONFIRM ORDER */
          <div className="space-y-8">
            <div className="border-t-2 border-b border-[#101014] divide-y divide-[#DCD4C6]">
              <div className="py-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-[#101014]">
                  {lang === 'en'
                    ? 'Check Your Order Before Sending'
                    : 'सबमिट करने से पहले अपने ऑर्डर की जांच करें'}
                </h2>
                <span className="font-mono-tabular text-xs text-[#A93112] font-bold">
                  {lang === 'en' ? 'Review your order' : 'ऑर्डर की जाँच करें'}
                </span>
              </div>

              <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-mono-tabular text-xs uppercase text-[#5C5852]">
                    {lang === 'en' ? 'Customer Name' : 'ग्राहक का नाम'}
                  </div>
                  <div className="font-bold text-[#101014] mt-0.5">
                    {customerName}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-xs uppercase text-[#5C5852]">
                    {lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'}
                  </div>
                  <div className="font-bold text-[#101014] font-mono-tabular mt-0.5">
                    {customerPhone}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-xs uppercase text-[#5C5852]">
                    {lang === 'en' ? 'Village / Town' : 'गाँव / शहर'}
                  </div>
                  <div className="font-bold text-[#101014] mt-0.5">
                    {customerLocation}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-xs uppercase text-[#5C5852]">
                    {lang === 'en' ? 'Attached Documents' : 'संलग्न दस्तावेज़'}
                  </div>
                  <div className="font-bold text-[#101014] font-mono-tabular mt-0.5">
                    {allFlattenedUploads.length}{' '}
                    {lang === 'en' ? 'file(s) attached' : 'फ़ाइलें जुड़ी हैं'}
                    {voiceNoteDataUrl
                      ? lang === 'en'
                        ? ' + Voice Note'
                        : ' + वॉइस नोट'
                      : ''}
                  </div>
                </div>
              </div>

              <div className="py-4 space-y-2">
                <div className="font-mono-tabular text-xs uppercase text-[#5C5852]">
                  {lang === 'en'
                    ? 'Attached Document Breakdown'
                    : 'संलग्न दस्तावेज़ों की सूची'}
                </div>
                {allFlattenedUploads.length === 0 && (
                  <p>{lang === 'en' ? 'No files attached.' : 'कोई फ़ाइल संलग्न नहीं है।'}</p>
                )}
                {allFlattenedUploads.length > 0 && <div className="divide-y divide-[#DCD4C6] border border-[#DCD4C6] bg-[#FFFDF9]">
                  {allFlattenedUploads.map((up) => (
                    <div
                      key={up.id}
                      className="flex items-center justify-between text-xs px-3.5 py-2.5"
                    >
                      <span className="font-semibold text-[#101014]">
                        {cleanDocumentLabel(
                          lang === 'en'
                            ? up.documentLabelEn || up.fileName
                            : up.documentLabelHi || up.fileName
                        )}
                        :{' '}
                        <span className="text-[#52504C] font-normal">
                          {up.fileName}
                        </span>
                      </span>
                      <span className="text-[#6B6459] font-mono-tabular">
                        {Math.round(up.sizeBytes / 1024)} KB
                      </span>
                    </div>
                  ))}
                </div>}
              </div>

              <div className="py-4 text-sm">
                <div className="font-mono-tabular text-xs uppercase text-[#5C5852]">
                  {lang === 'en' ? 'Service Parameters' : 'सेवा विवरण'}
                </div>
                <div className="text-[#101014] mt-1">
                  {formattedResponsesSummary || 'Standard Request'}
                </div>
              </div>
            </div>

            <ServicePolicy en={en}/>
            {allFlattenedUploads.some(f=>f.documentTypeId!=='doc-additional-supporting')&&<div className="doc-policy">
              <p>{en?'Staff use files through application completion. Removal afterwards is manual.':'आवेदन पूरा होने तक कर्मचारी फ़ाइलें इस्तेमाल करेंगे। इसके बाद इन्हें कर्मचारी हटाते हैं।'}</p>
              <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> {en?'Optional — Keep my supporting documents for future orders until I withdraw permission in order tracking.':'वैकल्पिक — ट्रैकिंग में अनुमति वापस लेने तक मेरे सहायक दस्तावेज़ आगे के ऑर्डर के लिए रखें।'}</label>
            </div>}
            {canSubmitOnline&&<CheckoutOffer key={userProfile?.uid} en={en} price={service.priceInr} first={!orders.some(o=>o.customerId===userProfile?.uid)} onChange={setOffer} onPending={setCheckingOffer} disabled={isSubmitting}/>}
            <div data-testid="upi-payment-summary-card" className="rounded-2xl border border-[#272732] bg-[#101014] p-5 text-white sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="font-display text-xl font-extrabold">
                  {lang === 'en' ? 'Centre fee' : 'केंद्र शुल्क'}
                </h3>
                <span className="font-mono-tabular text-2xl font-extrabold">₹{service.priceInr-(offer?.off||0)}</span>
              </div>
              <p className="mt-2 text-sm text-[#D8D3C8]">
                {lang === 'en'
                  ? 'Submit your order first. Payment options appear after the centre receives your order and gives you an Order ID.'
                  : 'पहले ऑर्डर भेजें। सेंटर को ऑर्डर मिलने और ऑर्डर आईडी बनने के बाद भुगतान विकल्प दिखेंगे।'}
              </p>
              <fieldset className="mt-4">
                <legend className="mb-2 text-xs font-bold text-[#FFB547]">
                  {lang === 'en' ? 'Preferred payment method' : 'पसंदीदा भुगतान माध्यम'}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {[
                    ['UPI QR Instant Scan', 'UPI QR', 'UPI QR'],
                    ['UPI ID / Manual UTR', 'UPI app', 'UPI ऐप'],
                    ['Pay at Shop Counter', 'Pay at the centre', 'सेंटर पर भुगतान'],
                  ].filter(([value]) => settings.isUpiConfigured || value === 'Pay at Shop Counter').map(([value, labelEn, labelHi]) => (
                    <label key={value} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-white/25 px-3 py-2 text-sm">
                      <input type="radio" name="payment-mode" value={value} checked={settings.isUpiConfigured ? paymentMode === value : value === 'Pay at Shop Counter'} onChange={() => setPaymentMode(value)} className="accent-[#FF5C35]" />
                      {lang === 'en' ? labelEn : labelHi}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            {!canSubmitOnline && (
              <p className="text-sm text-[#4A463E]">
                {lang === 'en'
                  ? 'A verified Google sign-in is required so you can securely return to this order later.'
                  : 'Google से लॉगिन करें ताकि आप बाद में अपना ऑर्डर और दस्तावेज़ देख सकें।'}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => { setStep('details'); window.scrollTo({ top: 0, behavior:"instant" }); }}
                disabled={isSubmitting}
                className="min-h-[48px] px-5 py-3 bg-[#FFFDF9] hover:bg-[#EFE9DC] border border-[#101014] text-[#101014] font-semibold text-sm transition-colors"
              >
                ←{' '}
                {lang === 'en'
                  ? 'Edit Details & Files'
                  : 'विवरण और फ़ाइलें संशोधित करें'}
              </button>

              <button
                type="button"
                data-testid="confirm-place-order-btn"
                disabled={isSubmitting||checkingOffer}
                onClick={handleConfirmSubmit}
                className="min-h-[48px] px-7 py-3.5 bg-[#B43617] hover:bg-[#982D11] disabled:opacity-60 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>
                  {isSubmitting
                    ? lang === 'en'
                      ? 'Submitting Order...'
                      : 'ऑर्डर सबमिट हो रहा है...'
                    : !canSubmitOnline
                    ? lang === 'en' ? 'Sign in to send order' : 'ऑर्डर भेजने के लिए लॉगिन करें'
                    : lang === 'en'
                    ? 'Confirm & Place Order'
                    : 'पुष्टि करें और ऑर्डर सबमिट करें'}
                </span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
