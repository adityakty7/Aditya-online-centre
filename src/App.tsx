import {ModalSurface} from './components/ModalSurface';
import {canCustomerCancelOrder,canCustomerSubmitUtr,validateUpiUtr} from './utils/rules';
import {feePending,ownRecords,selectedRecord} from './utils/orderCare';
import { publicService, needsQuote, rates } from '../api/_pricing.js';
import { withBiharServices } from './data/biharServices';
import {business,referralCode,type Offer} from './utils/business';
import { allowReuse, needsVerification } from './utils/orderOptions';
import {readRoute,routeUrl,pageMeta} from './utils/routes';
import {privateQuery} from './utils/serviceFinder';
import { useLighting } from './components/StudioLooks';
import { PageMotion, useSiteMotion } from './components/Motion';
import React from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,reauthenticateWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  AppView,
  CategoryMeta,
  CenterSettings,
  ContactMessage,
  DigitalService,
  DocumentLibraryItem,
  ExamRadarItem,
  Language,
  OrderFile,
  OrderStatus,
  OrderStatusEvent,
  PaymentStatus,
  ServiceCategoryKey,
  ServiceOrder,
  UserProfile,
  VisualTheme,
} from './types';
import {
  DEFAULT_CENTER_SETTINGS,
  DEMO_SAMPLE_FILES,
  DEMO_SAMPLE_HISTORY,
  DEMO_SAMPLE_ORDERS,
  INITIAL_DOCUMENT_LIBRARY,
  INITIAL_SERVICES,
  SERVICE_CATEGORIES,
} from './data/initialCatalog';
import { BRAND_IDENTITY, BUSINESS_INFO } from './config/businessInfo';
import { BrandLogo } from './components/BrandLogo';
import {
  buildServiceWhatsAppUrl, serviceOrderUrl,
  formatFriendlyAuthError,
  generateContactMessageId,
  generateOrderNumber,
  INITIAL_EXAM_RADAR_ITEMS,
  MOBILE_DOCK_SHORTCUTS,
  normalizeServiceId,
  resolveVisualTheme,
  sanitizeString,
  toggleVisualTheme,
} from './utils/rules';
import { PaperFooter } from './components/PaperFooter';
import { Navbar } from './components/Navbar';
import { CatalogViews } from './components/CatalogViews';
import type { PendingUploadItem } from './components/OrderFlowViews';
import type { ContactSubmissionPayload } from './components/InfoPagesView';
import { setCachedDriveToken } from './utils/googleDrive';
import {
  Home,
  Layers,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react';

const AdminDashboardView=React.lazy(()=>import('./components/AdminDashboardView').then(m=>({default:m.AdminDashboardView})));
const CustomerPortalViews=React.lazy(()=>import('./components/CustomerPortalViews').then(m=>({default:m.CustomerPortalViews})));
const InfoPagesView=React.lazy(()=>import('./components/InfoPagesView').then(m=>({default:m.InfoPagesView})));
const OrderFlowViews=React.lazy(()=>import('./components/OrderFlowViews').then(m=>({default:m.OrderFlowViews})));
const ProjectBackupModal=React.lazy(()=>import('./components/ProjectBackupModal').then(m=>({default:m.ProjectBackupModal})));

function formatTimestampField(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return String(val);
}

export default function App({ path, seed }: { path?: string; seed?: DigitalService[] } = {}) {
  const [entry]=React.useState(()=>path ? readRoute('', path) : readRoute(location.search, location.pathname));
  React.useState(referralCode);
  const motion = useSiteMotion();
  const lighting = useLighting();
  const [lang, setLang] = React.useState<Language>(() => {
    if (path || entry.view === 'home' || entry.lang==='hi' || (typeof location !== 'undefined' && location.pathname!=='/' && location.pathname!=='/app-shell')) return entry.lang;
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('aoc_lang');
        if (saved === 'hi' || saved === 'en') return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });

  const [theme, setTheme] = React.useState<VisualTheme>(() => {
    try {
      return resolveVisualTheme(
        typeof window !== 'undefined'
          ? window.localStorage.getItem('aoc_visual_theme')
          : 'obsidian'
      );
    } catch {
      return 'obsidian';
    }
  });
  const [currentView,setCurrentView]=React.useState<AppView>(entry.view);
  const [orderTask,setOrderTask]=React.useState('');
  const [serviceId,setServiceId]=React.useState(entry.serviceId);
  const [catalogState,setCatalogState]=React.useState<'loading'|'ready'|'error'>('loading');
  const [selectedCategory,setSelectedCategory]=React.useState<ServiceCategoryKey>(entry.category);
  const [searchQuery, setSearchQuery] = React.useState('');

  React.useEffect(() => {
    if (typeof document !== 'undefined') {

      document.documentElement.setAttribute('lang', lang);
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('aoc_lang', lang);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('aoc_visual_theme', theme);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  // Firebase Auth & Role State
  const [fbUser, setFbUser] = React.useState<FirebaseUser | null>(null);
  const [isDbAdminDoc, setIsDbAdminDoc] = React.useState(false);
  const [authReady, setAuthReady] = React.useState(false);
  const [sandboxRole, setSandboxRole] = React.useState<
    'none' | 'customer' | 'admin'
  >('none');
  const [staffPinModalOpen, setStaffPinModalOpen] = React.useState(false);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const loginPending = React.useRef(false);
  const accountRequested = React.useRef(false);
  const loginRequested = React.useRef(false);
  const [signingIn, setSigningIn] = React.useState(false);
  const [backupModalOpen, setBackupModalOpen] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  // Application Data State
  const [services, setServices] = React.useState<DigitalService[]>(() => {
    if (path && seed?.length) return seed;
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('aoc_services_catalog_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const byId = new Map(parsed.map((s: DigitalService) => [s.id, s]));
            const merged: DigitalService[] = [];
            for (const initSrv of INITIAL_SERVICES) {
              const over = byId.get(initSrv.id);
              if (over) {
                merged.push({ ...initSrv, ...over });
                byId.delete(initSrv.id);
              } else {
                merged.push(initSrv);
              }
            }
            for (const customSrv of byId.values()) {
              merged.push(customSrv);
            }
            return merged;
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_SERVICES;
  });
  const [categories, setCategories] =
    React.useState<CategoryMeta[]>(SERVICE_CATEGORIES);
  const [documentLibrary, setDocumentLibrary] =
    React.useState<DocumentLibraryItem[]>(INITIAL_DOCUMENT_LIBRARY);
  const [examRadarItems, setExamRadarItems] = React.useState<ExamRadarItem[]>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('aoc_exam_radar_items');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_EXAM_RADAR_ITEMS;
  });
  const [settings, setSettings] = React.useState<CenterSettings>(
    DEFAULT_CENTER_SETTINGS
  );
  const [profileFailed,setProfileFailed] = React.useState(false);
  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null);
  const [orders, setOrders] = React.useState<ServiceOrder[]>(() => DEMO_SAMPLE_ORDERS);
  const [orderFiles, setOrderFiles] =
    React.useState<Record<string, OrderFile[]>>(() => DEMO_SAMPLE_FILES);
  const [orderHistory, setOrderHistory] = React.useState<
    Record<string, OrderStatusEvent[]>
  >(() => DEMO_SAMPLE_HISTORY);
  const [contactMessages, setContactMessages] = React.useState<
    ContactMessage[]
  >([]);

  // Active Order Flow & Selection State
  const needsService=currentView==='service-detail'||currentView==='order-form';
  // The detail snapshot includes only a few related services. Never let it
  // replace the catalogue when navigating to another view or starting checkout.
  const hasListSnapshot = entry.view === 'services' && !!seed?.length;
  const useSnapshot = !!seed?.length && catalogState !== 'ready' && currentView === entry.view &&
    (currentView === 'services' || (currentView === 'service-detail' && serviceId === entry.serviceId));
  // Once Firestore responds, never re-add a service the owner has disabled.
  const catalogue = React.useMemo(() => (catalogState==='ready' ? services : withBiharServices(services)).map(publicService), [services,catalogState]);
  const displayedServices = useSnapshot ? seed : catalogue;

  const selectedService=displayedServices.find(item=>item.isActive&&item.id===serviceId)??null;
  const historyKey=React.useRef('');
  const previousView=React.useRef(currentView);
  React.useEffect(()=>{
    if(previousView.current===currentView)return;
    previousView.current=currentView;
    if(location.hash || document.querySelector('dialog[open]'))return;
    const main=document.getElementById('main-content');
    if(main && (document.activeElement===document.body || !main.contains(document.activeElement))){
      main.focus({preventScroll:true});
    }
  },[currentView]);
  React.useEffect(()=>{
    function restore() {
      const route=readRoute(location.search,location.pathname);
      historyKey.current=routeUrl(route.view,route.serviceId,route.category,history.state?.lang||route.lang);
      setLang(history.state?.lang||route.lang);
      setCurrentView(route.view);
      setOrderTask('');
      setServiceId(route.serviceId);
      setSelectedCategory(history.state?.category||route.category);
      setSearchQuery(history.state?.query||'');
    }
    window.addEventListener('popstate',restore);
    return ()=>window.removeEventListener('popstate',restore);
  },[]);
  React.useLayoutEffect(()=>{
    const key=routeUrl(currentView,serviceId,selectedCategory,lang);
    const data={view:currentView,lang,category:selectedCategory,query:privateQuery(searchQuery)?'':searchQuery};
    // Never put free text, order numbers or customer data into shared links.
    const method=historyKey.current && historyKey.current!==key?'pushState':'replaceState';
    const section = currentView === 'home' && /^#(free-tools|work-samples)$/.test(location.hash)
      ? location.hash : '';
    window.history[method](data,'',key + section);
    historyKey.current=key;
  },[currentView,serviceId,selectedCategory,searchQuery,lang]);
  React.useEffect(()=>{
    pageMeta(currentView,lang,selectedService);
  },[currentView,lang,selectedService,selectedCategory]);
  React.useEffect(()=>{
    if(catalogState!=='loading')return;
    const timer=window.setTimeout(()=>setCatalogState('error'),25000);
    return ()=>clearTimeout(timer);
  },[catalogState]);
  const [receipt, setReceipt] = React.useState<{id:string;state:'pending'|'accepted'|'unavailable'}>();
  const [confirmedOrder, setConfirmedOrder] =
    React.useState<ServiceOrder | null>(null);
  const [selectedOrderNumber, setSelectedOrderNumber] = React.useState<string>(
    DEMO_SAMPLE_ORDERS[0]?.orderNumber || ''
  );
  const [isSubmittingOrder, setIsSubmittingOrder] = React.useState(false);

  const [checkoutStatus, setCheckoutStatus] = React.useState<'pending'|'ready'|'failed'>('pending');
  const [checkoutAttempt, retryCheckout] = React.useReducer((attempt:number) => attempt + 1, 0);
  const checkoutReady = checkoutStatus === 'ready';

  React.useEffect(() => {
    let active = true;
    setCheckoutStatus('pending');
    const timeout = window.setTimeout(() => {
      if (active) setCheckoutStatus('failed');
    }, 15000);
    // Late success is valid only for the latest attempt. Never bypass the server check.
    getDocFromServer(doc(db, 'settings', 'checkout_v1')).then(() => {
      if (active) setCheckoutStatus('ready');
    }).catch(() => {
      if (active) setCheckoutStatus('failed');
    }).finally(() => window.clearTimeout(timeout));
    return () => { active = false; window.clearTimeout(timeout); };
  }, [checkoutAttempt]);

  React.useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'exam_radar'),
      { includeMetadataChanges: true },
      (snapshot) => {
        const itemsJson = snapshot.data()?.itemsJson;
        if (snapshot.metadata.hasPendingWrites || typeof itemsJson !== 'string') return;
        try {
          const items: unknown = JSON.parse(itemsJson);
          if (Array.isArray(items)) setExamRadarItems(items);
        } catch {
          // Keep the catalog available if an older publication cannot be read.
        }
      },
      () => {
        // The built-in notices still work before the shared rules are deployed.
      },
    );
  }, []);

  const submittingOrderRef = React.useRef(false);

  const isLiveAdmin = Boolean(
    fbUser &&
      fbUser.emailVerified &&
      (fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
        isDbAdminDoc)
  );

  const isAuthorizedAdmin =
    isLiveAdmin || (import.meta.env?.DEV && !fbUser && sandboxRole === 'admin');
  const isOwner=isLiveAdmin&&fbUser?.email===BOOTSTRAPPED_ADMIN_EMAIL;

  const handleSaveExamRadarItems = async (nextItems: ExamRadarItem[]) => {
    const itemsJson = JSON.stringify(nextItems);
    if (isLiveAdmin) {
      await setDoc(doc(db, 'settings', 'exam_radar'), {
        itemsJson,
        updatedAt: serverTimestamp(),
      });
    } else {
      window.localStorage.setItem('aoc_exam_radar_items', itemsJson);
    }
    setExamRadarItems(nextItems);
  };

  // 1. Listen to Firebase Auth State & Ensure User Profile Document
  React.useEffect(() => {
    // Discard unverified profiles from the retired mobile sign-in flow.
    try {
      window.localStorage.removeItem('aoc_customer_session_v1');
    } catch {
      // Storage may be disabled. Only Firebase can establish a session.
    }
    let initialized = false;
    const unsub = onAuthStateChanged(auth, (user) => {
      initialized = true;
      syncSession(user);
    });
    // A mobile browser may suspend the opener while Google is in front.
    const resume = () => {
      if (initialized && document.visibilityState === 'visible') syncSession(auth.currentUser);
    };
    window.addEventListener('focus', resume);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      unsub();
      window.removeEventListener('focus', resume);
      window.removeEventListener('pageshow', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);

  // Both the popup and the observer can finish first. Accept only Firebase's
  // current session and reset private state just once per user transition.
  const lastSession = React.useRef<FirebaseUser | null | undefined>(undefined);
  function syncSession(user: FirebaseUser | null) {
    if (auth.currentUser !== user || lastSession.current === user) return;
    lastSession.current = user;
    setFbUser(user);
    setProfileFailed(false);
    setUserProfile(null);
    setContactMessages([]);
    setSelectedOrderNumber('');
    setCachedDriveToken(null);
    setIsDbAdminDoc(false);
    setAuthReady(true);
    if (user) {
      setSandboxRole('none');
      setConfirmedOrder(null);
      setOrders([]);
      setOrderFiles({});
      setOrderHistory({});
    } else {
      setConfirmedOrder(null);
      setSandboxRole('none');
      setOrders(DEMO_SAMPLE_ORDERS);
      setOrderFiles(DEMO_SAMPLE_FILES);
      setOrderHistory(DEMO_SAMPLE_HISTORY);
    }
  }

  React.useEffect(() => {
    const user = fbUser;
    if (!user) return;
    let active = true;
    // Never block the customer's profile on a staff permission lookup.
    void getDoc(doc(db, 'admins', user.uid)).then((snap) => {
      if (active && auth.currentUser === user) setIsDbAdminDoc(snap.exists());
    }).catch(() => { /* Admin access stays disabled on lookup failure. */ });
    void (async () => {
      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (!active || auth.currentUser !== user) return;
        if (snap.exists()) {
          const d = snap.data();
          setUserProfile({
            uid: d.uid,
            displayName: d.displayName,
            email: d.email,
            phone: d.phone,
            villageOrTown: d.villageOrTown,
            preferredLanguage: d.preferredLanguage === 'hi' ? 'hi' : 'en',
            createdAt: formatTimestampField(d.createdAt),
            updatedAt: formatTimestampField(d.updatedAt),
          });
        } else if (user.emailVerified) {
          const newProfilePayload = {
            uid: user.uid,
            displayName: sanitizeString(
              user.displayName || user.email?.split('@')[0] || 'Customer',
              100
            ),
            email: sanitizeString(user.email || 'user@example.com', 150),
            phone: '',
            villageOrTown: '',
            preferredLanguage: lang,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await runTransaction(db, async (transaction) => {
            if (!(await transaction.get(userRef)).exists()) {
              transaction.set(userRef, newProfilePayload);
            }
          });
          if (!active || auth.currentUser !== user) return;
          setUserProfile({
            uid: user.uid,
            displayName: newProfilePayload.displayName,
            email: newProfilePayload.email,
            phone: '',
            villageOrTown: '',
            preferredLanguage: lang,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        if (active && auth.currentUser === user) setProfileFailed(true);
      }
    })();
    return () => { active = false; };
  }, [fbUser]);

  // 2. Load Public Center Settings & Services from Firestore when available
  React.useEffect(() => {
    const settingsRef = doc(db, 'settings', 'payment_config');
    getDocFromServer(settingsRef)
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            upiId: d.upiId || '',
            payeeName: d.payeeName || 'Aditya Online Center, Kateya',
            qrCodeDataUrl: d.qrCodeDataUrl || '',
            paymentInstructionsEn:
              d.paymentInstructionsEn ||
              DEFAULT_CENTER_SETTINGS.paymentInstructionsEn,
            paymentInstructionsHi:
              d.paymentInstructionsHi ||
              DEFAULT_CENTER_SETTINGS.paymentInstructionsHi,
            isUpiConfigured: Boolean(d.isUpiConfigured && /^[a-z0-9._-]+@[a-z0-9.-]+$/i.test(String(d.upiId || '').trim())),
            shopPhone: d.shopPhone || DEFAULT_CENTER_SETTINGS.shopPhone,
            shopAddressEn:
              d.shopAddressEn || DEFAULT_CENTER_SETTINGS.shopAddressEn,
            shopAddressHi:
              d.shopAddressHi || DEFAULT_CENTER_SETTINGS.shopAddressHi,
            updatedAt: formatTimestampField(d.updatedAt),
          });
        }
      })
      .catch(() => {
        // Fallback to default settings if not yet created by admin
      });

    const servicesQuery = isLiveAdmin
      ? collection(db, 'services')
      : query(collection(db, 'services'), where('isActive', '==', true));
    const unsubServices = onSnapshot(
      servicesQuery,
      { includeMetadataChanges: true },
      (snap) => {
        if (!snap.metadata.fromCache || !snap.empty) {
          const initialById = new Map(INITIAL_SERVICES.map((s) => [s.id, s]));
          const loaded: DigitalService[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            const srvId = d.id || docSnap.id;
            const fallback = initialById.get(srvId);
            return {
              id: srvId,
              category: d.category || fallback?.category || 'other_online_forms',
              titleEn: d.titleEn || fallback?.titleEn || srvId,
              titleHi: d.titleHi || fallback?.titleHi || d.titleEn || srvId,
              descEn: d.descEn || fallback?.descEn || '',
              descHi: d.descHi || fallback?.descHi || d.descEn || '',
              priceInr: typeof d.priceInr === 'number' ? d.priceInr : fallback?.priceInr ?? 0,
              minPriceInr:
                typeof d.minPriceInr === 'number'
                  ? d.minPriceInr
                  : fallback?.minPriceInr,
              maxPriceInr:
                typeof d.maxPriceInr === 'number'
                  ? d.maxPriceInr
                  : fallback?.maxPriceInr,
              instructionsEn:
                typeof d.instructionsEn === 'string'
                  ? d.instructionsEn
                  : fallback?.instructionsEn,
              instructionsHi:
                typeof d.instructionsHi === 'string'
                  ? d.instructionsHi
                  : fallback?.instructionsHi,
              estimatedTimeEn: d.estimatedTimeEn || fallback?.estimatedTimeEn || 'Same Day',
              estimatedTimeHi: d.estimatedTimeHi || fallback?.estimatedTimeHi || 'उसी दिन',
              requiredDocs: d.requiredDocs || fallback?.requiredDocs || '',
              documentRequirementsJson:
                typeof d.documentRequirementsJson === 'string' &&
                d.documentRequirementsJson.trim().length >= 2
                  ? d.documentRequirementsJson
                  : fallback?.documentRequirementsJson,
              customFieldsJson:
                d.customFieldsJson || fallback?.customFieldsJson || '[]',
              appearanceConfigJson:
                typeof d.appearanceConfigJson === 'string' &&
                d.appearanceConfigJson.trim().length > 2
                  ? d.appearanceConfigJson
                  : fallback?.appearanceConfigJson,
              isActive: Boolean(d.isActive),
              featured: Boolean(d.featured),
              updatedAt: formatTimestampField(d.updatedAt),
            };
          });
          const loadedById = new Map(loaded.map((s) => [s.id, s]));
          const merged: DigitalService[] = [];
          for (const initSrv of INITIAL_SERVICES) {
            const override = loadedById.get(initSrv.id);
            if (override) {
              merged.push(override);
              loadedById.delete(initSrv.id);
            }
          }
          for (const customSrv of loadedById.values()) {
            merged.push(customSrv);
          }
          setServices(merged);
          if (!snap.metadata.fromCache) setCatalogState('ready');
        }
      },
      () => {
        setCatalogState('error');
      }
    );

    // Load Reusable Document Library from Firestore
    getDocs(collection(db, 'document_library'))
      .then((snap) => {
        if (!snap.empty) {
          const initById = new Map(
            INITIAL_DOCUMENT_LIBRARY.map((d) => [d.id, d])
          );
          const loaded: DocumentLibraryItem[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            const docId = d.id || docSnap.id;
            const fallback = initById.get(docId);
            return {
              id: docId,
              labelEn: d.labelEn || fallback?.labelEn || docId,
              labelHi: d.labelHi || fallback?.labelHi || docId,
              categoryTag: d.category || d.categoryTag || fallback?.categoryTag || 'other',
              defaultRequired:
                d.defaultRequired !== undefined
                  ? Boolean(d.defaultRequired)
                  : fallback?.defaultRequired ?? true,
              acceptedFormats: Array.isArray(d.defaultFormats)
                ? d.defaultFormats
                : Array.isArray(d.acceptedFormats)
                ? d.acceptedFormats
                : fallback?.acceptedFormats || ['pdf', 'jpg', 'png'],
              maxSizeKb:
                Number(d.defaultMaxSizeKb) ||
                Number(d.maxSizeKb) ||
                fallback?.maxSizeKb ||
                500,
              defaultInstructionsEn:
                d.defaultInstructionsEn ||
                fallback?.defaultInstructionsEn ||
                '',
              defaultInstructionsHi:
                d.defaultInstructionsHi ||
                fallback?.defaultInstructionsHi ||
                '',
              isCustom:
                d.isBuiltIn !== undefined
                  ? !d.isBuiltIn
                  : Boolean(d.isCustom),
              updatedAt: formatTimestampField(d.updatedAt),
            };
          });
          const loadedById = new Map(loaded.map((d) => [d.id, d]));
          const merged: DocumentLibraryItem[] = [];
          for (const initDoc of INITIAL_DOCUMENT_LIBRARY) {
            const override = loadedById.get(initDoc.id);
            if (override) {
              merged.push(override);
              loadedById.delete(initDoc.id);
            } else {
              merged.push(initDoc);
            }
          }
          for (const customDoc of loadedById.values()) {
            merged.push(customDoc);
          }
          setDocumentLibrary(merged);
        }
      });

    // Load Service Categories from Firestore
    getDocs(collection(db, 'categories'))
      .then((snap) => {
        if (!snap.empty) {
          const initByKey = new Map(SERVICE_CATEGORIES.map((c) => [c.key, c]));
          const loaded: CategoryMeta[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            const key = d.key || docSnap.id;
            const fallback = initByKey.get(key);
            return {
              key,
              labelEn: d.labelEn || fallback?.labelEn || key,
              labelHi: d.labelHi || fallback?.labelHi || key,
              summaryEn: d.summaryEn || fallback?.summaryEn || '',
              summaryHi: d.summaryHi || fallback?.summaryHi || '',
              isCustom: d.isCustom !== undefined ? Boolean(d.isCustom) : true,
              order:
                typeof d.order === 'number'
                  ? d.order
                  : fallback?.order ?? 99,
              updatedAt: formatTimestampField(d.updatedAt),
            };
          });
          const loadedByKey = new Map(loaded.map((c) => [c.key, c]));
          const merged: CategoryMeta[] = [];
          for (const initCat of SERVICE_CATEGORIES) {
            const override = loadedByKey.get(initCat.key);
            if (override) {
              merged.push(override);
              loadedByKey.delete(initCat.key);
            } else {
              merged.push(initCat);
            }
          }
          for (const customCat of loadedByKey.values()) {
            merged.push(customCat);
          }
          setCategories(
            merged.sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
          );
        }
      })
      .catch(() => {
        // Fallback to SERVICE_CATEGORIES
      });
    return () => unsubServices();
  }, [isLiveAdmin]);

  // 3. Attach Real-Time Orders Listener for Authenticated Users
  React.useEffect(() => {
    if (!authReady || !fbUser) {
      return;
    }

    const ordersRef = collection(db, 'orders');
    const q = isOwner
      ? ordersRef
      : query(ordersRef, where('customerId', '==', fbUser.uid));

    const unsubscribe = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        const pendingOrderIds = new Set(
          snapshot.docs.filter((document) => document.metadata.hasPendingWrites).map((document) => document.id)
        );
        const fetchedOrders: ServiceOrder[] = snapshot.docs.filter(
          (document) => !pendingOrderIds.has(document.id)
        ).map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            orderNumber: d.orderNumber,
            customerId: d.customerId,
            customerName: d.customerName,
            customerPhone: d.customerPhone,
            customerEmail: d.customerEmail,
            customerLocation: d.customerLocation,
            serviceId: d.serviceId,
            serviceTitleEn: d.serviceTitleEn,
            serviceTitleHi: d.serviceTitleHi,
            serviceCategory: d.serviceCategory,
            priceInr: Number(d.priceInr) || 0,
            estimatedCompletion: d.estimatedCompletion,
            formResponsesSummary: d.formResponsesSummary,
            customerNotes: d.customerNotes,
            status: d.status,
            paymentStatus: d.paymentStatus,
            paymentUtr: d.paymentUtr,
            adminNote: d.adminNote,
            missingInfoRequest: d.missingInfoRequest,
            customerInfoReply: d.customerInfoReply,
            uploadedFileCount: Number(d.uploadedFileCount) || 0,
            hasDeliverable: Boolean(d.hasDeliverable),
            voiceNoteDataUrl: d.voiceNoteDataUrl || undefined,
            paymentMode: d.paymentMode || undefined,
            createdAt: d.createdAt ? formatTimestampField(d.createdAt) : '',
            updatedAt: formatTimestampField(d.updatedAt),
          };
        });
        fetchedOrders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        // A local pending create is not yet an order the center has received.
        setOrders((previous) => [
          ...fetchedOrders,
          ...previous.filter((order) => pendingOrderIds.has(order.id)),
        ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        if (!isOwner && fetchedOrders.length > 0) {
          setSelectedOrderNumber((number) => number || fetchedOrders[0].orderNumber);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => unsubscribe();
  }, [authReady, fbUser, isLiveAdmin]);

  const inspectingAdmin=currentView==='admin' && isLiveAdmin;
  const targetOrder = (inspectingAdmin || currentView==='track-order')
    ? selectedRecord(orders,selectedOrderNumber,fbUser?.uid,inspectingAdmin) : undefined;
  const inspectedId=targetOrder?.id;
  React.useEffect(() => {
    if (!authReady || !fbUser || !targetOrder || !inspectedId) return;

    const filesQuery = isLiveAdmin
      ? collection(db, 'orders', targetOrder.id, 'files')
      : query(
          collection(db, 'orders', targetOrder.id, 'files'),
          where('customerId', '==', fbUser.uid)
        );

    const historyQuery = isLiveAdmin
      ? collection(db, 'orders', targetOrder.id, 'history')
      : query(
          collection(db, 'orders', targetOrder.id, 'history'),
          where('customerId', '==', fbUser.uid)
        );

    const unsubFiles = onSnapshot(
      filesQuery,
      (snap) => {
        const list: OrderFile[] = snap.docs.map((dSnap) => {
          const d = dSnap.data();
          return {
            fileId: d.fileId,
            orderId: d.orderId,
            customerId: d.customerId,
            uploadedByRole: d.uploadedByRole,
            fileCategory: d.fileCategory,
            documentTypeId: d.documentTypeId,
            documentLabelEn: d.documentLabelEn,
            documentLabelHi: d.documentLabelHi,
            fileName: d.fileName,
            mimeType: d.mimeType,
            sizeBytes: Number(d.sizeBytes) || 0,
            dataUrl: d.dataUrl,
            createdAt: formatTimestampField(d.createdAt),
          };
        });
        setOrderFiles((prev) => ({ ...prev, [targetOrder.orderNumber]: list }));
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `orders/${targetOrder.id}/files`
        )
    );

    const unsubHistory = onSnapshot(
      historyQuery,
      (snap) => {
        const list: OrderStatusEvent[] = snap.docs.map((dSnap) => {
          const d = dSnap.data();
          return {
            historyId: d.historyId,
            orderId: d.orderId,
            customerId: d.customerId,
            status: d.status,
            note: d.note,
            actorUid: d.actorUid,
            actorRole: d.actorRole,
            actorName: d.actorName,
            createdAt: d.createdAt ? formatTimestampField(d.createdAt) : '',
          };
        });
        list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        setOrderHistory((prev) => ({
          ...prev,
          [targetOrder.orderNumber]: list,
        }));
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `orders/${targetOrder.id}/history`
        )
    );

    return () => {
      unsubFiles();
      unsubHistory();
    };
  }, [authReady, fbUser, isLiveAdmin, inspectingAdmin, inspectedId]);

  // Handlers
  // Account entry points go to the dashboard. Checkout, tracking and staff
  // sign-ins stay in their existing flow, including any unsent form data.
  const openAccount = () => {
    loginRequested.current = !fbUser?.emailVerified;
    accountRequested.current = false;
    setAuthError(null);
    setAuthModalOpen(true);
  };

  const openDashboard = () => {
    if (authReady && auth.currentUser?.emailVerified) {
      syncSession(auth.currentUser);
      navigate('dashboard');
      return;
    }
    openAccount();
    accountRequested.current = true;
    void import('./components/CustomerPortalViews').catch(() => {});
  };

  React.useEffect(() => {
    if (!fbUser?.emailVerified || auth.currentUser !== fbUser) return;
    if (authModalOpen && loginRequested.current) {
      setAuthModalOpen(false);
      if (accountRequested.current) navigate('dashboard');
      accountRequested.current = false;
    }
  }, [fbUser, authModalOpen]);

  const handleGoogleSignIn = async () => {
    if (!authReady || loginPending.current) return;
    if (!staffPinModalOpen && auth.currentUser?.emailVerified) {
      syncSession(auth.currentUser);
      return;
    }
    loginPending.current = true;
    setAuthError(null);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (auth.currentUser !== result.user) return;
      syncSession(result.user);
      setCachedDriveToken(null);
      setStaffPinModalOpen(false);
    } catch (err) {
      if (!staffPinModalOpen && auth.currentUser?.emailVerified) {
        syncSession(auth.currentUser);
        return;
      }
      const details = formatFriendlyAuthError(err);
      setAuthError(lang === 'en' ? details.messageEn : details.messageHi);
    } finally {
      loginPending.current = false;
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      setAuthError(lang === "en" ? "Could not log out. Try again." : "लॉग आउट नहीं हुआ। फिर कोशिश करें।");
      return false;
    }
    setUserProfile(null);
    setSandboxRole('none');
    setCachedDriveToken(null);
    setAuthModalOpen(false);
    return true;
  };

  const handleCreateOrder = async (payload: {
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
    whatsappReceipt?:boolean;
    voiceNoteDataUrl?: string;
    paymentMode?: string;
  }) => {
    if (!checkoutReady) {
      throw new Error(lang === 'en' ? 'Online checkout is temporarily unavailable.' : 'ऑनलाइन ऑर्डर अभी उपलब्ध नहीं है।');
    }
    const customer = auth.currentUser;
    if (!customer?.emailVerified) {
      throw new Error(lang === 'en'
        ? 'Sign in with Google to send your order to the centre.'
        : 'सेंटर को ऑर्डर भेजने के लिए Google से लॉगिन करें।');
    }
    if (submittingOrderRef.current) return;
    if (payload.uploads.length > 12) {
      throw new Error(lang === 'en'
        ? 'You can attach up to 12 files per order.'
        : 'एक ऑर्डर में अधिकतम 12 फ़ाइलें जोड़ सकते हैं।');
    }

    submittingOrderRef.current = true;
    setIsSubmittingOrder(true);
    try {
      const userRef = doc(db, 'users', customer.uid);
      await runTransaction(db, async (transaction) => {
        if ((await transaction.get(userRef)).exists()) return;
        transaction.set(userRef, {
          uid: customer.uid,
          displayName: sanitizeString(payload.customerName, 100),
          email: sanitizeString(customer.email || payload.customerEmail, 150),
          phone: sanitizeString(payload.customerPhone, 20),
          villageOrTown: sanitizeString(payload.customerLocation, 120),
          preferredLanguage: lang,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const catalogService = (await getDocFromServer(doc(db, 'services', payload.service.id))).data();
      const deferred=needsQuote(payload.service.id);
      if (!catalogService?.isActive || !Number.isFinite(catalogService.priceInr) ||
          (deferred ? !!payload.offer || (rates[payload.service.id]?.portal && catalogService.priceInr!==0)
                    : catalogService.priceInr !== payload.service.priceInr)) {
        throw new Error('Service or price changed before submission');
      }

      const orderNumber = generateOrderNumber();
      const orderRef = doc(db, 'orders', orderNumber);
      const nowIso = new Date().toISOString();
      const orderFields = {
        orderNumber,
        customerId: customer.uid,
        customerName: sanitizeString(payload.customerName, 100),
        customerPhone: sanitizeString(payload.customerPhone, 20),
        customerEmail: sanitizeString(customer.email || payload.customerEmail, 150),
        customerLocation: sanitizeString(payload.customerLocation, 120),
        serviceId: payload.service.id,
        serviceTitleEn: sanitizeString(payload.service.titleEn, 120),
        serviceTitleHi: sanitizeString(payload.service.titleHi, 120),
        serviceCategory: payload.service.category,
        priceInr: catalogService.priceInr as number,
        estimatedCompletion: sanitizeString(payload.service.estimatedTimeEn, 80),
        formResponsesSummary: sanitizeString(payload.formResponsesSummary, 2500),
        customerNotes: sanitizeString(payload.customerNotes, 1000),
        status: 'Submitted' as const,
        paymentStatus: 'Unpaid' as const,
        paymentUtr: '',
        adminNote: '',
        missingInfoRequest: '',
        customerInfoReply: '',
        uploadedFileCount: payload.uploads.length,
        hasDeliverable: false,
        ...(payload.voiceNoteDataUrl && { voiceNoteDataUrl: payload.voiceNoteDataUrl }),
        paymentMode: deferred ? (rates[payload.service.id]?.portal ? 'Free guidance' : 'Fee review') : payload.paymentMode || 'UPI QR Instant Scan',
      };

      const batch = writeBatch(db);
      batch.set(orderRef, {
        ...orderFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const files: OrderFile[] = payload.uploads.map((upload) => {
        const fileRef = doc(collection(orderRef, 'files'));
        const fileFields = {
          fileId: fileRef.id,
          orderId: orderNumber,
          customerId: customer.uid,
          uploadedByRole: 'customer' as const,
          fileCategory: 'customer_document' as const,
          documentTypeId: sanitizeString(upload.documentTypeId || 'doc-general', 128),
          documentLabelEn: sanitizeString(upload.documentLabelEn || 'Supporting Document', 120),
          documentLabelHi: sanitizeString(upload.documentLabelHi || 'सहायक दस्तावेज़', 120),
          fileName: sanitizeString(upload.fileName, 150) || 'Document',
          mimeType: upload.mimeType,
          sizeBytes: upload.sizeBytes,
          dataUrl: upload.dataUrl,
        };
        batch.set(fileRef, { ...fileFields, createdAt: serverTimestamp() });
        return { ...fileFields, createdAt: nowIso };
      });

      const historyRef = doc(collection(orderRef, 'history'));
      const historyFields = {
        historyId: historyRef.id,
        orderId: orderNumber,
        customerId: customer.uid,
        status: 'Submitted' as const,
        note: deferred ? (rates[payload.service.id]?.portal ? 'Free guidance requested.' : 'Fee review requested. Wait for the confirmed amount before paying.') : 'Order and supporting documents received by the centre.',
        actorUid: customer.uid,
        actorRole: 'customer' as const,
        actorName: orderFields.customerName,
      };
      batch.set(historyRef, { ...historyFields, createdAt: serverTimestamp() });

      if(payload.consent && files.length){
        const permissionRef=doc(collection(orderRef,'history'));
        batch.set(permissionRef,{...historyFields,historyId:permissionRef.id,note:allowReuse,createdAt:serverTimestamp()});
      }

      // Wait for Firestore to acknowledge the complete order before offering payment.
      await batch.commit();
      if (auth.currentUser?.uid !== customer.uid) return;

      // Confirmation is independent of pricing and must never turn a saved order into a failed order.
      // An email failure must not trigger order resubmission or block checkout.
      void business('orderEmail',{id:orderNumber,lang}).catch(()=>{});
      if (payload.whatsappReceipt) {
        setReceipt({id:orderNumber,state:'pending'});
        const send = async () => {
          const token = await customer.getIdToken();
          if (auth.currentUser?.uid !== customer.uid) return false;
          const res = await fetch('/api/saathi', {
            method:'POST', cache:'no-store', keepalive:true, signal:AbortSignal.timeout(32000),
            headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
            body:JSON.stringify({action:'webReceipt',id:orderNumber,lang,consent:true}),
          });
          return res.ok && (await res.json()).state==='accepted';
        };
        void send().catch(()=>false).then(accepted=>{
          setReceipt(prev=>prev?.id===orderNumber ? {id:orderNumber,state:accepted?'accepted':'unavailable'} : prev);
        });
      } else setReceipt(undefined);

      if (payload.offer) {
        try {
          const {net}=await business<{net:number}>('apply',{...payload.offer,id:orderNumber});
          orderFields.priceInr=net;
          try { sessionStorage.removeItem('invite'); } catch {}
        } catch (error) {
          // The order exists. Never resubmit it or display a stale payment QR.
          if(auth.currentUser?.uid!==customer.uid)return;
          try{sessionStorage.setItem('retry-'+orderNumber,JSON.stringify(payload.offer))}catch{}
          setSelectedOrderNumber(orderNumber);
          setCurrentView('track-order');
          window.alert((lang==='en'?'Order received. Check your discount and final fee in Track order before paying. Do not reorder. ':'ऑर्डर मिल गया। दोबारा ऑर्डर न करें। भुगतान से पहले ट्रैक ऑर्डर में छूट और शुल्क जाँचें। ')+orderNumber+' · '+(error instanceof Error?error.message:''));
          return;
        }
      }
      if(auth.currentUser?.uid!==customer.uid)return;
      const createdOrder: ServiceOrder = {
        id: orderNumber,
        ...orderFields,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setOrders((previous) => [
        createdOrder,
        ...previous.filter((order) => order.orderNumber !== orderNumber),
      ]);
      setOrderFiles((previous) => ({ ...previous, [orderNumber]: files }));
      setOrderHistory((previous) => ({
        ...previous,
        [orderNumber]: [{ ...historyFields, createdAt: nowIso }],
      }));
      setConfirmedOrder(createdOrder);
      setSelectedOrderNumber(orderNumber);
      setCurrentView('order-confirmation');
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error('Order submission failed', error instanceof Error ? error.name : 'Unknown error');
      throw new Error(lang === 'en'
        ? 'We could not confirm receipt of your order. Check your connection and try again. Please wait for an Order ID before paying.'
        : 'ऑर्डर मिलने की पुष्टि नहीं हो सकी। इंटरनेट कनेक्शन जांचकर फिर कोशिश करें। ऑर्डर आईडी मिलने के बाद ही भुगतान करें।');
    } finally {
      submittingOrderRef.current = false;
      setIsSubmittingOrder(false);
    }
  };

  const handleSaveProfile = async (updated: {
    displayName: string;
    phone: string;
    villageOrTown: string;
    preferredLanguage: Language;
  }) => {
    if (!fbUser?.emailVerified || auth.currentUser?.uid !== fbUser.uid) throw Error('Sign in again');
    try {
      await updateDoc(doc(db, 'users', fbUser.uid), {
        displayName: updated.displayName,
        phone: updated.phone,
        villageOrTown: updated.villageOrTown,
        preferredLanguage: updated.preferredLanguage,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
      return;
    }
    setUserProfile((prev) => prev?.uid === fbUser.uid
      ? { ...prev, ...updated, updatedAt: new Date().toISOString() }
      : prev);
  };

  const handleSubmitUpiPayment = async (
    order: ServiceOrder,
    utr: string,
    receiptFile?: {
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      dataUrl: string;
    }
  ) => {
    const customer = auth.currentUser;
    if (!customer?.emailVerified || customer.uid !== order.customerId) {
      throw new Error(lang === 'en'
        ? 'Sign in with the account used to place this order.'
        : 'जिस खाते से ऑर्डर किया था, उसी से लॉगिन करें।');
    }

    const cleanUtr = sanitizeString(utr, 60);
    const orderRef = doc(db, 'orders', order.id);
    try {
      await runTransaction(db, async batch=>{
      const live=(await batch.get(orderRef)).data();
      if(!live || feePending(live) || live.customerId!==customer.uid || live.priceInr!==order.priceInr ||
         live.paymentMode==='Pay at Shop Counter' || !(live.priceInr>0) ||
         !validateUpiUtr(cleanUtr).valid || !canCustomerSubmitUtr(live.status,live.paymentStatus) ||
         live.paymentStatus!==order.paymentStatus || (live.paymentUtr||'')!==(order.paymentUtr||'')){
        throw Error('Payment state changed');
      }
      batch.update(orderRef, {
        paymentUtr: cleanUtr,
        paymentStatus: 'Pending Verification',
        status: 'Payment Verification',
        updatedAt: serverTimestamp(),
      });

      if (receiptFile) {
        const receiptRef = doc(collection(orderRef, 'files'));
        batch.set(receiptRef, {
          fileId: receiptRef.id,
          orderId: order.id,
          customerId: customer.uid,
          uploadedByRole: 'customer',
          fileCategory: 'payment_receipt',
          fileName: sanitizeString(receiptFile.fileName, 150),
          mimeType: receiptFile.mimeType,
          sizeBytes: receiptFile.sizeBytes,
          dataUrl: receiptFile.dataUrl,
          createdAt: serverTimestamp(),
        });
      }

      const historyRef = doc(collection(orderRef, 'history'));
      batch.set(historyRef, {
        historyId: historyRef.id,
        orderId: order.id,
        customerId: customer.uid,
        status: 'Payment Verification',
        note: 'Customer submitted an UPI transaction reference.',
        actorUid: customer.uid,
        actorRole: 'customer',
        actorName: order.customerName,
        createdAt: serverTimestamp(),
      });

      });
    } catch {
      throw new Error(lang === 'en'
        ? 'We could not submit your transaction reference. Please try again without paying again.'
        : 'ट्रांजेक्शन नंबर जमा नहीं हो सका। दोबारा भुगतान किए बिना फिर से कोशिश करें।');
    }
  };

  const handleSubmitCustomerInfoReply = async (
    order: ServiceOrder,
    reply: string, replacement?:{fileName:string;mimeType:string;sizeBytes:number;dataUrl:string}
  ) => {
    const nowIso = new Date().toISOString();
    if (fbUser && fbUser.emailVerified) {
      if(replacement || (order.priceInr>0&&order.paymentStatus!=='Verified')){
        await business('replyFile',{id:order.id,expected:order.missingInfoRequest,reply,replacement});return
      }
      const ref = doc(db, 'orders', order.id)
      await runTransaction(db,async tx=>{
        const current=(await tx.get(ref)).data()
        if(!current||current.customerId!==fbUser.uid||current.status!=='Needs Customer Information'||current.missingInfoRequest!==order.missingInfoRequest||current.priceInr!==order.priceInr)throw Error('Refresh this order')
        tx.update(ref,{customerInfoReply:sanitizeString(reply,950),status:'In Progress',updatedAt:serverTimestamp()})
        const event=doc(collection(ref,'history'))
        tx.set(event,{historyId:event.id,orderId:order.id,customerId:fbUser.uid,status:'In Progress',note:'Customer replied.',actorUid:fbUser.uid,actorRole:'customer',actorName:order.customerName,createdAt:serverTimestamp()})
      })
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                customerInfoReply: reply,
                status: 'In Progress',
                updatedAt: nowIso,
              }
            : o
        )
      );
      setOrderHistory((prev) => ({
        ...prev,
        [order.orderNumber]: [
          ...(prev[order.orderNumber] || []),
          {
            historyId: `hist-${Date.now()}`,
            orderId: order.orderNumber,
            customerId: order.customerId,
            status: 'In Progress',
            note: `Customer provided requested information: ${reply}`,
            actorUid: order.customerId,
            actorRole: 'customer',
            actorName: order.customerName,
            createdAt: nowIso,
          },
        ],
      }));
    }
  };

  const handleCancelOrder = async (order: ServiceOrder) => {
    const nowIso = new Date().toISOString();
    if (fbUser && fbUser.emailVerified) {
      const orderRef = doc(db, 'orders', order.id);
      try {
        await runTransaction(db, async tx=>{
          const live=(await tx.get(orderRef)).data();
          if(!live || live.customerId!==fbUser.uid || live.status!==order.status ||
             !canCustomerCancelOrder(live.status,live.paymentStatus)) throw Error('Refresh this order');
          tx.update(orderRef,{status:'Cancelled',updatedAt:serverTimestamp()});
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      }
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: 'Cancelled', updatedAt: nowIso }
            : o
        )
      );
    }
  };

  const handleAdminUpdateOrder = async (
    order: ServiceOrder,
    updates: {
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      priceInr?: number;
      estimatedCompletion?: string;
      adminNote?: string;
      missingInfoRequest?: string;
      hasDeliverable?: boolean;
    },
    historyNote: string
  ) => {
    const nowIso = new Date().toISOString();
    const nextStatus = updates.status ?? order.status;
    if(['Delivered','Cancelled'].includes(order.status))throw Error('Order closed')
    if(order.paymentStatus==='Verified'&&nextStatus==='Cancelled')throw Error('Complete the refund workflow first.')
    if(isLiveAdmin&&updates.paymentStatus)throw Error('Use payment verification.')
    if(updates.priceInr!==undefined&&['Verified','Pending Verification'].includes(order.paymentStatus))throw Error('Fee is locked.')


    if(updates.status==='Needs Customer Information' && !updates.missingInfoRequest && !order.missingInfoRequest)throw Error('Describe the missing information')
    if(needsVerification(nextStatus,updates.priceInr??order.priceInr,updates.paymentStatus??order.paymentStatus)){
      throw new Error(lang==='en'?'Verify payment before starting or delivering paid work.':'काम शुरू करने या फ़ाइल देने से पहले भुगतान सत्यापित करें।');
    }

    if (fbUser && isLiveAdmin) {
      const orderRef = doc(db, 'orders', order.id);
      try {
        const historyRef=doc(collection(orderRef,'history'));
        await runTransaction(db,async transaction=>{
          const current=(await transaction.get(orderRef)).data();
          if(!current||current.customerId!==order.customerId||current.status!==order.status||
            formatTimestampField(current.updatedAt)!==order.updatedAt||current.priceInr!==order.priceInr||current.paymentStatus!==order.paymentStatus||
            (current.paymentUtr||'')!==(order.paymentUtr||'')){
            throw Error('Order changed. Refresh before verifying.');
          }
          transaction.update(orderRef,{...updates,updatedAt:serverTimestamp()});
          transaction.set(historyRef,{
            historyId:historyRef.id,orderId:order.id,customerId:order.customerId,
            status:nextStatus,note:sanitizeString(historyNote,500),actorUid:fbUser.uid,
            actorRole:'admin',actorName:'Aditya Online Centre',createdAt:serverTimestamp(),
          });
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      }
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: nextStatus,
                paymentStatus: updates.paymentStatus ?? o.paymentStatus,
                priceInr: updates.priceInr ?? o.priceInr,
                estimatedCompletion:
                  updates.estimatedCompletion ?? o.estimatedCompletion,
                adminNote: updates.adminNote ?? o.adminNote,
                missingInfoRequest:
                  updates.missingInfoRequest ?? o.missingInfoRequest,
                hasDeliverable: updates.hasDeliverable ?? o.hasDeliverable,
                updatedAt: nowIso,
              }
            : o
        )
      );
      setOrderHistory((prev) => ({
        ...prev,
        [order.orderNumber]: [
          ...(prev[order.orderNumber] || []),
          {
            historyId: `hist-${Date.now()}`,
            orderId: order.orderNumber,
            customerId: order.customerId,
            status: nextStatus,
            note: historyNote,
            actorUid: 'admin-aditya',
            actorRole: 'admin',
            actorName: 'Aditya Online Center (Admin)',
            createdAt: nowIso,
          },
        ],
      }));
    }
  };

  const handleAdminUploadDeliverable = async (
    order: ServiceOrder,
    file: {
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      dataUrl: string;
    }
  ) => {
    if(needsVerification('Delivered',order.priceInr,order.paymentStatus)){
      throw new Error(lang==='en'?'Verify payment before uploading the final file.':'अंतिम फ़ाइल से पहले भुगतान सत्यापित करें।');
    }
    const fileId = `deliv-${Date.now()}`;
    const nowIso = new Date().toISOString();

    if (fbUser && isLiveAdmin) {
      try {
        const ref=doc(db,'orders',order.id);
        const historyRef=doc(collection(ref,'history'));
        await runTransaction(db,async transaction=>{
          const current=(await transaction.get(ref)).data();
          if(!current||current.customerId!==order.customerId||formatTimestampField(current.updatedAt)!==order.updatedAt||['Cancelled','Delivered'].includes(current.status)||
            needsVerification('Completed',current.priceInr,current.paymentStatus)){
            throw Error('Order unavailable or unpaid');
          }
          transaction.set(doc(ref,'files',fileId),{
            fileId,orderId:order.id,customerId:order.customerId,uploadedByRole:'admin',
            fileCategory:'final_deliverable',fileName:sanitizeString(file.fileName,150),
            mimeType:file.mimeType,sizeBytes:file.sizeBytes,dataUrl:file.dataUrl,createdAt:serverTimestamp(),
          });
          transaction.update(ref,{status:'Completed',hasDeliverable:true,updatedAt:serverTimestamp()});
          transaction.set(historyRef,{
            historyId:historyRef.id,orderId:order.id,customerId:order.customerId,status:'Completed',
            note:'Your completed file is available.',actorUid:fbUser.uid,actorRole:'admin',
            actorName:'Aditya Online Centre',createdAt:serverTimestamp(),
          });
        });
        return;
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `orders/${order.id}/files/${fileId}`
        );
      }
    } else {
      const delivObj: OrderFile = {
        fileId,
        orderId: order.orderNumber,
        customerId: order.customerId,
        uploadedByRole: 'admin',
        fileCategory: 'final_deliverable',
        fileName: file.fileName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        dataUrl: file.dataUrl,
        createdAt: nowIso,
      };
      setOrderFiles((prev) => ({
        ...prev,
        [order.orderNumber]: [...(prev[order.orderNumber] || []), delivObj],
      }));
    }

    await handleAdminUpdateOrder(
      order,
      { status: 'Completed', hasDeliverable: true },
      `Uploaded completed deliverable document: ${file.fileName}`
    );
  };

  const handleAdminSaveService = async (service: DigitalService) => {
    if (fbUser && isLiveAdmin) {
      try {
        const firestorePayload: Record<string, any> = {
          ...service,
          updatedAt: serverTimestamp(),
        };
        delete firestorePayload.requiredDocsEn
        delete firestorePayload.requiredDocsHi
        for(const k of Object.keys(firestorePayload))if(firestorePayload[k]===undefined)delete firestorePayload[k]
        if (firestorePayload.appearanceConfigJson === undefined) {
          delete firestorePayload.appearanceConfigJson;
        }
        await setDoc(doc(db, 'services', service.id), firestorePayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `services/${service.id}`);
      }
    }
    setServices((prev) => {
      const exists = prev.some((s) => s.id === service.id);
      const next = exists
        ? prev.map((s) => (s.id === service.id ? service : s))
        : [...prev, service];
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            'aoc_services_catalog_v1',
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota errors
        }
      }
      return next;
    });

  };

  const handleSaveDocumentLibraryItem = async (item: DocumentLibraryItem) => {
    if (fbUser && isLiveAdmin) {
      try {
        await setDoc(doc(db, 'document_library', item.id), {
          id: item.id,
          labelEn: item.labelEn,
          labelHi: item.labelHi,
          category: item.categoryTag,
          defaultFormats: item.acceptedFormats,
          defaultMaxSizeKb: item.maxSizeKb,
          defaultInstructionsEn: item.defaultInstructionsEn,
          defaultInstructionsHi: item.defaultInstructionsHi,
          allowMultiple: false,
          isBuiltIn: !item.isCustom,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `document_library/${item.id}`
        );
      }
    }
    setDocumentLibrary((prev) => {
      const idx = prev.findIndex((d) => d.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = item;
        return next;
      }
      return [...prev, item];
    });
  };

  const handleDeleteDocumentLibraryItem = async (docId: string) => {
    if (fbUser && isLiveAdmin) {
      try {
        await deleteDoc(doc(db, 'document_library', docId));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `document_library/${docId}`
        );
      }
    }
    setDocumentLibrary((prev) => prev.filter((d) => d.id !== docId));
  };

  const handleSaveCategory = async (category: CategoryMeta) => {
    const nowIso = new Date().toISOString();
    const toSave: CategoryMeta = {
      ...category,
      isCustom:
        category.key !== 'all' &&
        !SERVICE_CATEGORIES.some((c) => c.key === category.key && !c.isCustom),
      updatedAt: nowIso,
    };

    if (fbUser && isLiveAdmin) {
      try {
        await setDoc(doc(db, 'categories', category.key), {
          key: toSave.key,
          labelEn: sanitizeString(toSave.labelEn, 100),
          labelHi: sanitizeString(toSave.labelHi, 100),
          summaryEn: sanitizeString(toSave.summaryEn, 300),
          summaryHi: sanitizeString(toSave.summaryHi, 300),
          isCustom: Boolean(toSave.isCustom),
          order: toSave.order ?? 99,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `categories/${category.key}`
        );
      }
    }

    setCategories((prev) => {
      const idx = prev.findIndex((c) => c.key === category.key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = toSave;
        return next.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      }
      return [...prev, toSave].sort(
        (a, b) => (a.order ?? 99) - (b.order ?? 99)
      );
    });
  };

  const handleDeleteCategory = async (categoryKey: string) => {
    if (fbUser && isLiveAdmin) {
      try {
        await deleteDoc(doc(db, 'categories', categoryKey));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `categories/${categoryKey}`
        );
      }
    }
    setCategories((prev) => prev.filter((c) => c.key !== categoryKey));
  };

  const handleAdminDeleteService = async (serviceId: string) => {
    if (fbUser && isLiveAdmin) {
      try {
        await deleteDoc(doc(db, 'services', serviceId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `services/${serviceId}`);
      }
    }
    setServices((prev) => prev.filter((s) => s.id !== serviceId));
  };

  const handleAdminSaveSettings = async (newSettings: CenterSettings) => {
    if (fbUser && isLiveAdmin) {
      try {
        if(fbUser.email!==BOOTSTRAPPED_ADMIN_EMAIL)throw Error('Owner only')
        if(['upiId','payeeName','isUpiConfigured','qrCodeDataUrl'].some(key=>settings[key as keyof CenterSettings]!==newSettings[key as keyof CenterSettings])){
          await reauthenticateWithPopup(fbUser,googleProvider)
          await fbUser.getIdToken(true)
        }
        await setDoc(doc(db, 'settings', 'payment_config'), {
          ...newSettings,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          'settings/payment_config'
        );
      }
    }
    setSettings(newSettings);
  };

  // Real-Time Contact Messages Listener strictly for Verified Live Admins
  React.useEffect(() => {
    if (!authReady || !fbUser || !isOwner) return;

    const msgsRef = collection(db, 'contact_messages');
    const unsub = onSnapshot(
      msgsRef,
      (snap) => {
        const loaded: ContactMessage[] = snap.docs.map((dSnap) => {
          const d = dSnap.data();
          return {
            id: d.id || dSnap.id,
            name: d.name,
            phone: d.phone,
            email: d.email || '',
            subject: d.subject,
            message: d.message,
            orderId: d.orderId || '',
            preferredLanguage: d.preferredLanguage === 'hi' ? 'hi' : 'en',
            status: d.status === 'Replied' ? 'Replied' : 'New',
            createdAt: formatTimestampField(d.createdAt),
          };
        });
        loaded.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setContactMessages(loaded);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'contact_messages')
    );

    return () => unsub();
  }, [authReady, fbUser, isLiveAdmin]);

  const handleSubmitContactMessage = async (
    payload: ContactSubmissionPayload
  ): Promise<string> => {
    const msgId = generateContactMessageId(new Date());
    const nowIso = new Date().toISOString();

    const firestorePayload = {
      id: msgId,
      name: sanitizeString(payload.name, 100),
      phone: sanitizeString(payload.phone, 20),
      email: sanitizeString(payload.email, 150),
      subject: sanitizeString(payload.subject, 150),
      message: sanitizeString(payload.message, 1500),
      orderId: sanitizeString(payload.orderId, 40),
      preferredLanguage: payload.preferredLanguage === 'hi' ? 'hi' : 'en',
      status: 'New' as const,
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'contact_messages', msgId), firestorePayload);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `contact_messages/${msgId}`
      );
    }

    if (!isLiveAdmin) {
      const localRecord: ContactMessage = {
        id: msgId,
        name: firestorePayload.name,
        phone: firestorePayload.phone,
        email: firestorePayload.email,
        subject: firestorePayload.subject,
        message: firestorePayload.message,
        orderId: firestorePayload.orderId,
        preferredLanguage: firestorePayload.preferredLanguage as Language,
        status: 'New',
        createdAt: nowIso,
      };
      setContactMessages((prev) => [localRecord, ...prev]);
    }

    return msgId;
  };

  const handleAdminUpdateContactMessageStatus = async (
    message: ContactMessage,
    nextStatus: 'New' | 'Replied'
  ) => {
    if (fbUser && isLiveAdmin) {
      try {
        await updateDoc(doc(db, 'contact_messages', message.id), {
          status: nextStatus,
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `contact_messages/${message.id}`
        );
      }
    } else {
      setContactMessages((prev) =>
        prev.map((m) => (m.id === message.id ? { ...m, status: nextStatus } : m))
      );
    }
  };

  const handleAdminDeleteContactMessage = async (messageId: string) => {
    if (fbUser && isLiveAdmin) {
      try {
        await deleteDoc(doc(db, 'contact_messages', messageId));
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `contact_messages/${messageId}`
        );
      }
    } else {
      setContactMessages((prev) => prev.filter((m) => m.id !== messageId));
    }
  };

  // Unfiltered navigation is distinct from browsing a category or restoring browser history.
  function navigate(view: AppView, options?: { scrollToTop: boolean }) {
    if (view === 'services') {
      if (catalogState !== 'ready' && !hasListSnapshot) {
        window.location.assign(routeUrl('services', '', 'all', lang));
        return;
      }
      setServiceId('');
      setSelectedCategory('all');
      setSearchQuery('');
    }
    setCurrentView(view);
    if (options?.scrollToTop !== false) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return (
    <div
      data-theme={theme}
      data-view={currentView}
      data-light={currentView==='admin'?'day':lighting.mode}
      data-effects={motion.off || currentView === 'admin' ? 'off' : 'on'}
      className={`paper-shell min-h-screen flex flex-col ${
        theme === 'royal'
          ? 'bg-[#F4F7FB] text-[#0B1528]'
          : 'bg-[#F7F3EA] text-[#101014]'
      }`}
    >
      <a
        href="#main-content"
        data-testid="skip-to-main-link"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[#9f310d] focus:text-white focus:font-bold focus:text-base focus:shadow-[0_12px_28px_rgba(255,92,53,0.45)] focus:outline-2 focus:outline-offset-2 focus:outline-[#FFB547]"
      >
        {lang === 'en' ? 'Skip to main content' : 'मुख्य सामग्री पर जाएं'}
      </a>

      <PageMotion view={currentView} off={motion.off || currentView === 'admin'}/>
      <Navbar
        light={lighting}
        motion={motion}
        currentView={currentView}
        onNavigate={navigate}
        lang={lang}
        onToggleLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => toggleVisualTheme(prev))}
        userEmail={fbUser?.email || userProfile?.email || null}
        userName={fbUser?.displayName || userProfile?.displayName || null}
        isLiveAdmin={isLiveAdmin}
        sandboxRole={sandboxRole}
        onSetSandboxRole={setSandboxRole}
        onOpenAuthModal={openDashboard}
        onOpenBackupModal={() => setBackupModalOpen(true)}
      />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <React.Suspense fallback={<p role="status" className="route-state route-loading">{lang==='en'?'Loading…':'लोड हो रहा है…'}</p>}>
        {((needsService && !selectedService)||((needsService||currentView==='services')&&catalogState!=='ready'&&
          !useSnapshot)) ?
          <section className={'paper-wrap route-state' + (catalogState === 'loading' ? ' route-loading' : '')} role="status">
            <h1>{catalogState==='loading'?(lang==='en'?'Loading service…':'सेवा लोड हो रही है…'):
              catalogState==='error'?(lang==='en'?'Could not load the catalogue':'सेवाएँ लोड नहीं हो सकीं'):
              (lang==='en'?'Service unavailable':'सेवा उपलब्ध नहीं है')}</h1>
            {catalogState==='error'&&<button className="paper-btn" onClick={()=>location.reload()}>{lang==='en'?'Retry':'दोबारा कोशिश करें'}</button>}
            {catalogState==='ready'?<button className="paper-btn primary" onClick={()=>{setCurrentView('services');setSelectedCategory('all');setSearchQuery('')}}>{lang==='en'?'All services':'सभी सेवाएँ'}</button>:
              <button className="paper-btn" onClick={()=>setCurrentView('contact')}>{lang==='en'?'Contact centre':'केंद्र से संपर्क करें'}</button>}
          </section> : <>
        {useSnapshot && catalogState==='error' && (
          <p role="status" className="paper-wrap">
            {lang==='en'?'Showing saved information. Reconnect to check current fees and apply. ':'सहेजी गई जानकारी दिखाई जा रही है। मौजूदा शुल्क देखने और आवेदन के लिए फिर से जुड़ें। '}
            <button className="underline" onClick={()=>location.reload()}>{lang==='en'?'Retry':'दोबारा कोशिश करें'}</button>
          </p>
        )}
        {(currentView === 'home' ||
          currentView === 'services' ||
          currentView === 'service-detail') && (
          <CatalogViews
            openAccount={openDashboard}
            catalogReady={catalogState === 'ready' || !!path}
            motion={motion}
            mode={currentView}
            lang={lang}
            theme={theme}
            services={displayedServices}
            selectedCategory={selectedCategory}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              if (currentView === 'service-detail') {
                setCurrentView('services');
              }
            }}
            searchQuery={searchQuery}
            onChangeSearch={setSearchQuery}
            selectedService={selectedService}
            onInspectService={(srv) => {
              if (catalogState !== 'ready') {
                const detail = routeUrl('service-detail', srv.id, 'all', lang);
                if (!detail.startsWith('/?')) {
                  window.location.assign(detail);
                  return;
                }
              }
              setServiceId(srv.id);
              setCurrentView('service-detail');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onStartOrder={(srv, task='') => {
              setOrderTask(task);
              setServiceId(srv.id);
              setCurrentView('order-form');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onNavigate={view => {
              if (view === 'services' && currentView !== 'service-detail') {
                // The catalogue sets its own category and search text before navigating.
                setCurrentView(view);
                window.scrollTo({ top: 0, behavior: 'instant' });
              } else navigate(view);
            }}
            onQuickTrackOrder={(ordNum) => {
              setSelectedOrderNumber(ordNum);
              setCurrentView('track-order');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            settings={settings}
            categories={categories}
            documentLibrary={documentLibrary}
            examRadarItems={examRadarItems}
          />
        )}

        {currentView === 'order-form' && !checkoutReady && (
          <section className="paper-wrap paper-catalog">
            <div role="status">
              <h1>{checkoutStatus === 'failed'
                ? (lang === 'en' ? 'Could not open the order form' : 'ऑर्डर फ़ॉर्म नहीं खुल सका')
                : (lang === 'en' ? 'Checking online ordering…' : 'ऑनलाइन ऑर्डर की जाँच जारी है…')}</h1>
              <p className="mt-4">{checkoutStatus === 'failed'
                ? (lang === 'en' ? 'Check your connection and try again. No order was sent.' : 'इंटरनेट जाँचकर फिर कोशिश करें। अभी कोई ऑर्डर नहीं भेजा गया है।')
                : (lang === 'en' ? 'The form will open automatically.' : 'जाँच पूरी होते ही फ़ॉर्म अपने आप खुलेगा।')}</p>
            </div>
            <div className="paper-actions">
              {checkoutStatus === 'failed' && <button className="paper-btn primary" onClick={retryCheckout}>{lang==='en'?'Retry':'फिर कोशिश करें'}</button>}
              <a className="paper-btn" href={selectedService ? serviceOrderUrl(selectedService, lang === 'en') : buildServiceWhatsAppUrl('Service enquiry')}>{rates[serviceId]?.portal ? (lang==='en'?'Official portal':'आधिकारिक पोर्टल') : 'WhatsApp'}</a>
              <button className="paper-btn" onClick={() => navigate('services')}>{lang === 'en' ? 'Browse services' : 'सेवाएँ देखें'}</button>
            </div>
          </section>
        )}

        {checkoutReady && ((currentView === 'order-form') ||
          (currentView === 'order-confirmation' && confirmedOrder)) && (
          <OrderFlowViews key={selectedService?.id} orders={ownRecords(orders,fbUser?.emailVerified?fbUser.uid:undefined)}
            mode={currentView}
            lang={lang}
            service={selectedService}
            initialTask={orderTask}
            documentLibrary={documentLibrary}
            userProfile={userProfile}
            receiptState={receipt && receipt.id===confirmedOrder?.id ? receipt.state : undefined}
            confirmedOrder={orders.find(o=>o.id===confirmedOrder?.id)??confirmedOrder}
            isSubmitting={isSubmittingOrder}
            canSubmitOnline={Boolean(fbUser?.emailVerified)}
            settings={settings}
            onSignInForOrder={openAccount}
            onCreateOrder={handleCreateOrder}
            onNavigate={navigate}
            onTrackSpecificOrder={(ordNum) => {
              setSelectedOrderNumber(ordNum);
              setCurrentView('track-order');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          />
        )}

        </>}
        {(currentView === 'track-order' || currentView === 'dashboard') && (
          !authReady || (signingIn && !fbUser?.emailVerified) ?
          <p role="status" className="route-state route-loading">
            {lang === 'en' ? 'Checking sign-in…' : 'लॉगिन जाँच रहे हैं…'}
          </p> :
          <CustomerPortalViews
            key={fbUser?.uid || 'guest'}
            openAccount={openAccount}
            mode={currentView}
            lang={lang}
            orders={ownRecords(orders,fbUser?.emailVerified?fbUser.uid:undefined)}
            orderFiles={orderFiles}
            orderHistory={orderHistory}
            onReorder={id=>{
              const service=displayedServices.find(s=>s.id===id && s.isActive);
              if(!service){navigate('services');return;}
              setOrderTask('');
              const detail=routeUrl('service-detail',id,'all',lang);
              if(!detail.startsWith('/?')){window.location.assign(detail);return;}
              setServiceId(id);
              setCurrentView('service-detail');
              window.scrollTo(0,0);
            }}
            selectedOrderNumber={selectedOrderNumber}
            onSelectOrderNumber={setSelectedOrderNumber}
            userProfile={userProfile}
            verifiedCustomerId={fbUser?.emailVerified ? fbUser.uid : undefined}
            settings={settings}
            accountName={fbUser?.displayName || fbUser?.email || ''}
            profileFailed={profileFailed}
            onLogout={async () => {
              if (!(await handleSignOut())) return false;
              navigate('home');
              return true;
            }}
            onSaveProfile={handleSaveProfile}
            onSubmitUpiPayment={handleSubmitUpiPayment}
            onSubmitCustomerInfoReply={handleSubmitCustomerInfoReply}
            onCancelOrder={handleCancelOrder}
            onNavigate={navigate}
          />
        )}

        {currentView === 'admin' && (
          <AdminDashboardView key={String(isAuthorizedAdmin)+fbUser?.uid+String(isOwner)}
            lang={lang}
            isAuthorizedAdmin={isAuthorizedAdmin}
            isLiveAdmin={isLiveAdmin}
            userEmail={fbUser?.email || null}
            onEnableSandboxAdmin={() => {
              setSandboxRole('admin');
              if (!fbUser && orders.length === 0) {
                setOrders(DEMO_SAMPLE_ORDERS);
                setOrderFiles(DEMO_SAMPLE_FILES);
                setOrderHistory(DEMO_SAMPLE_HISTORY);
              }
            }}
            onOpenAuthModal={openAccount}
            onOpenBackupModal={() => setBackupModalOpen(true)}
            orders={orders}
            orderFiles={orderFiles}
            orderHistory={orderHistory} onInspectOrder={setSelectedOrderNumber}
            services={services}
            settings={settings}
            categories={categories}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
            documentLibrary={documentLibrary}
            onSaveDocumentLibraryItem={handleSaveDocumentLibraryItem}
            onDeleteDocumentLibraryItem={handleDeleteDocumentLibraryItem}
            onAdminUpdateOrder={handleAdminUpdateOrder}
            onAdminUploadDeliverable={handleAdminUploadDeliverable}
            reorder={async ids=>{
              if(!isLiveAdmin||ids.length>300)throw Error('Check service count')
              await runTransaction(db,async tx=>{
                const refs=ids.map(id=>doc(db,'services',id))
                const snapshots=await Promise.all(refs.map(r=>tx.get(r)))
                snapshots.forEach((snap,i)=>{
                  const row=snap.data(), shown=services.find(s=>s.id===ids[i])
                  if(!row||!shown||formatTimestampField(row.updatedAt)!==shown.updatedAt)throw Error('Services changed')
                  const appearance=JSON.parse(row.appearanceConfigJson||'{}')
                  if(appearance.catalogPosition!==i)tx.update(refs[i],{appearanceConfigJson:JSON.stringify({...appearance,catalogPosition:i}),updatedAt:serverTimestamp()})
                })
              })
            }}
            bulkSave={async(ids,patch)=>{
              if(!ids.length||ids.length>100||!isLiveAdmin)throw Error('Sign in to update services')
              const batch=writeBatch(db)
              for(const id of ids)batch.update(doc(db,'services',id),{...patch,updatedAt:serverTimestamp()})
              await batch.commit()
            }}
            onAdminSaveService={handleAdminSaveService}
            onAdminDeleteService={handleAdminDeleteService}
            onAdminSaveSettings={handleAdminSaveSettings}
            contactMessages={contactMessages}
            onAdminUpdateContactMessageStatus={
              handleAdminUpdateContactMessageStatus
            }
            onAdminDeleteContactMessage={handleAdminDeleteContactMessage}
            examRadarItems={examRadarItems}
            onSaveExamRadarItems={handleSaveExamRadarItems}
          />
        )}

        {(currentView === 'contact' ||
          currentView === 'privacy' ||
          currentView === 'terms') && (
          <InfoPagesView
            mode={currentView}
            lang={lang}
            settings={settings}
            onNavigate={navigate}
            onSubmitContactMessage={handleSubmitContactMessage}
          />
        )}
        </React.Suspense>
      </main>

      {/* Google sign-in and account details */}
      {authModalOpen && (
        <ModalSurface dismiss={()=>setAuthModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          data-testid="account-auth-modal"
          className="fixed inset-0 z-50 bg-[#0A0D12]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FFFDF9] border border-[#E6DFD3] rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] my-auto">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
              <div className="flex items-center gap-2.5">
                <BrandLogo variant="modal" lang={lang} showSubtitle={false} priority />
                <div>
                  <h2
                    id="auth-modal-title"
                    className="text-base sm:text-lg font-extrabold text-[#101014] font-display leading-tight"
                  >
                    {lang === 'en' ? 'My account' : 'मेरा खाता'}
                  </h2>
                  <p className="text-[11px] text-[#6B6459]">
                    {lang === 'en'
                      ? `${BRAND_IDENTITY.displayNameEn} · ${BRAND_IDENTITY.taglineEn}`
                      : 'आदित्य ऑनलाइन सेंटर'}
                  </p>
                </div>
              </div>
              <button
                type="button"
              aria-label={lang==='en'?'Close account':'खाता विंडो बंद करें'}
                onClick={() => setAuthModalOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#4A463E] hover:bg-[#F0EAE0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!fbUser?.emailVerified ? (
              <div className="space-y-4 text-sm leading-relaxed text-[#4A463E]">
                <p>
                  {currentView === 'order-form'
                    ? lang === 'en'
                      ? 'Sign in to send your order. Your form details will stay here while you sign in.'
                      : 'ऑर्डर भेजने के लिए लॉगिन करें। लॉगिन के दौरान आपकी भरी हुई जानकारी यहीं रहेगी।'
                    : lang === 'en'
                    ? 'Sign in to track your orders and access your documents.'
                    : 'अपने ऑर्डर की स्थिति और दस्तावेज़ देखने के लिए लॉगिन करें।'}
                </p>
                {authError && <p role="alert" className="text-[#A52B15]">{authError}</p>}
                <button
                  type="button"
                  data-testid="google-signin-btn"
                  onClick={handleGoogleSignIn}
                  disabled={!authReady || signingIn}
                  aria-busy={!authReady || signingIn}
                  className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#101014] px-4 py-3 font-bold text-white hover:bg-[#272732] disabled:opacity-60"
                >
                  <LogIn aria-hidden="true" className="w-4 h-4 text-[#FFB547]" />
                  {!authReady ? (lang === 'en' ? 'Checking sign-in…' : 'लॉगिन जाँच रहे हैं…') : signingIn
                    ? lang === 'en' ? 'Signing in…' : 'लॉगिन हो रहा है…'
                    : lang === 'en' ? 'Sign in with Google' : 'Google से लॉगिन करें'}
                </button>
                {(currentView === 'order-form' || authError) && (
                  <a href={BUSINESS_INFO.whatsappUrl} className="inline-flex min-h-[44px] items-center font-semibold text-emerald-800 underline">
                    {lang === 'en' ? 'Contact the centre on WhatsApp' : 'WhatsApp पर सेंटर से संपर्क करें'}
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  data-testid="signed-in-account-card"
                  className="p-4 bg-[#F7F3EA] border border-[#E6DFD3] rounded-xl text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B6459] font-mono-tabular uppercase text-[11px]">
                      {lang === 'en' ? 'VERIFIED GOOGLE ACCOUNT' : 'सत्यापित गूगल खाता'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                      {lang === 'en' ? 'ACTIVE' : 'सक्रिय'}
                    </span>
                  </div>
                  <div className="text-base font-extrabold text-[#101014]">
                    {fbUser?.displayName || userProfile?.displayName || 'Customer'}
                  </div>
                  {userProfile?.phone && (
                    <div className="font-mono-tabular text-xs font-bold text-[#101014]">
                      +91 {userProfile.phone} · {userProfile.villageOrTown}
                    </div>
                  )}
                  <div className="font-mono-tabular text-[#4A463E]">
                    {fbUser?.email || userProfile?.email}
                  </div>
                  <div className="pt-1 font-semibold text-[#C83713]">
                    Role:{' '}
                    {isAuthorizedAdmin
                      ? lang === 'en'
                        ? 'Verified Center Admin'
                        : 'सेंटर एडमिन'
                      : lang === 'en'
                      ? 'Verified Customer'
                      : 'सत्यापित ग्राहक'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalOpen(false);
                      setCurrentView('dashboard');
                    }}
                    className="w-full min-h-[42px] px-4 py-2 bg-[#101014] hover:bg-[#272732] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                  >
                    <UserCheck className="w-4 h-4 text-[#FFB547]" />
                    <span>
                      {lang === 'en' ? 'Open Customer Portal' : 'ग्राहक पोर्टल खोलें'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="sign-out-btn"
                    onClick={handleSignOut}
                    className="w-full min-h-[42px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Sign Out' : 'लॉग आउट करें'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </ModalSurface>
      )}

      {/* Server-Authorized Firebase Admin Login Modal */}
      {staffPinModalOpen && (
        <ModalSurface dismiss={()=>setStaffPinModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-pin-modal-title"
          data-testid="staff-pin-modal"
          className="fixed inset-0 z-50 bg-[#07080C]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="my-auto bg-[#121721] border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <BrandLogo variant="badge" lang={lang} showSubtitle={false} priority />
                <div>
                  <h2
                    id="staff-pin-modal-title"
                    className="text-base font-extrabold text-white font-display"
                  >
                    {lang === 'en'
                      ? 'Server-Authorized Admin Access'
                      : 'सर्वर-अधिकृत एडमिन लॉगिन'}
                  </h2>
                  <p className="text-[11px] text-[#9E988E]">
                    {lang === 'en'
                      ? 'Aditya Online Centre · Kateya, Bihar'
                      : 'आदित्य ऑनलाइन सेंटर · Firebase Auth सुरक्षा सत्यापन'}
                  </p>
                </div>
              </div>
              <button
                type="button"
              aria-label={lang==='en'?'Close admin login':'एडमिन लॉगिन बंद करें'}
                onClick={() => setStaffPinModalOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#B8B2A6] hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#D6D1C7] leading-relaxed">
              {lang === 'en'
                ? 'For production security, hardcoded client-side PINs have been removed. Admin operations (payment verification, order status transitions, and catalog edits) require a verified Firebase Admin session enforced by Firestore Security Rules.'
                : 'सुरक्षा नियमों के तहत हार्डकोडेड पिन हटा दिया गया है। पेमेंट सत्यापन और ऑर्डर अपडेट के लिए अपने अधिकृत Firebase Admin Google खाते से साइन-इन करें।'}
            </div>
            {authError && <p role="alert" className="text-sm text-red-200">{authError}</p>}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                data-testid="staff-pin-submit-btn"
                onClick={handleGoogleSignIn}
                disabled={!authReady || signingIn}
                className="flex-1 min-h-[46px] px-5 py-2.5 bg-[#FF5722] hover:bg-[#E04823] text-white text-xs sm:text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-[0_8px_20px_-4px_rgba(255,87,34,0.5)] transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {lang === 'en'
                    ? 'Sign in with Google'
                    : 'Google से लॉगिन करें'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStaffPinModalOpen(false)}
                className="min-h-[46px] px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#EAE6DF] text-xs font-bold rounded-xl"
              >
                {lang === 'en' ? 'Cancel' : 'रद्द करें'}
              </button>
            </div>
          </div>
        </ModalSurface>
      )}

      {/* Project Source Code & Google Drive Cloud Backup Modal */}
      {backupModalOpen && <React.Suspense fallback={null}><ProjectBackupModal
        isOpen={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        lang={lang}
        userEmail={fbUser?.email || null}
      /></React.Suspense>}

      {currentView!=='admin'&&<>
      {/* Mobile Floating Frosted-Glass Bottom Dock (Home, Services, Track Order, Account, WhatsApp) */}
      <nav
        data-testid="mobile-floating-dock"
        aria-label={
          lang === 'en' ? 'Mobile Quick Navigation Dock' : 'मोबाइल त्वरित नेविगेशन'
        }
        className="lg:hidden fixed bottom-2.5 inset-x-3 z-40 glass-mobile-dock rounded-2xl p-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_DOCK_SHORTCUTS.map((item) => {
            if (item.id === 'whatsapp') {
              return (
                <a
                  key={item.id}
                  href={BUSINESS_INFO.whatsappUrl}
                  rel="noopener noreferrer"
                  data-testid="dock-shortcut-whatsapp"
                  className="min-h-[46px] px-0.5 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs sm:text-sm tracking-tight font-bold text-[#4ADE80] hover:bg-white/[0.08] transition-colors"
                >
                  <MessageCircle className="w-5 h-5 text-[#4ADE80]" />
                  <span className="leading-tight">
                    {lang === 'en' ? item.labelEn : item.labelHi}
                  </span>
                </a>
              );
            }

            const isActive =
              (item.id === 'home' && currentView === 'home') ||
              (item.id === 'services' &&
                (currentView === 'services' ||
                  currentView === 'service-detail')) ||
              (item.id === 'track-order' && currentView === 'track-order') ||
              (item.id === 'account' &&
                (currentView === 'dashboard' || authModalOpen));

            const IconComponent =
              item.id === 'home'
                ? Home
                : item.id === 'services'
                ? Layers
                : item.id === 'track-order'
                ? Search
                : User;

            return (
              <button
                key={item.id}
                type="button"
                aria-label={lang === 'en' ? item.labelEn : item.id === 'track-order' ? 'ऑर्डर ट्रैक करें' : item.labelHi}
                data-testid={`dock-shortcut-${item.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  if (item.id === 'account') {
                    openDashboard();
                    return;
                  }
                  if (item.targetView) {
                    navigate(item.targetView);
                  }
                }}
                className={`min-h-[46px] px-0.5 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs sm:text-sm tracking-tight font-bold transition-all ${
                  isActive
                    ? theme === 'royal'
                      ? 'bg-[#2563EB] text-white shadow-[0_0_14px_rgba(37,99,235,0.5)]'
                      : 'bg-[#FF5C35] text-white shadow-[0_0_14px_rgba(255,92,53,0.45)]'
                    : 'text-[#D8D3C8] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <IconComponent className="w-5 h-5" />
                <span className="leading-tight">
                  {lang === 'en' ? item.labelEn : item.labelHi}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <PaperFooter lang={lang} admin={isAuthorizedAdmin} navigate={navigate} onStaff={() => {
        if (isAuthorizedAdmin) {
          setCurrentView('admin');
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          setAuthError(null);
          setStaffPinModalOpen(true);
        }
      }}/>

      {/* WhatsApp quick support */}
      <a
        href={BUSINESS_INFO.whatsappUrl}
        rel="noopener noreferrer"
        data-testid="floating-whatsapp-widget"
        aria-label={
          lang === 'en'
            ? `WhatsApp Quick Support ${BUSINESS_INFO.whatsappDisplay}`
            : `व्हाट्सएप सहायता ${BUSINESS_INFO.whatsappDisplay}`
        }
        title={lang === 'en' ? 'WhatsApp support' : 'WhatsApp सहायता'}
        className="fixed bottom-5 right-4 z-40 items-center justify-center rounded-full"
      >
        <MessageCircle size={25}/>
      </a></>}
    </div>
  );
}
