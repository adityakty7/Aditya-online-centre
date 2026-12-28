import { label as totalLabel, needsQuote, rates } from '../../api/_pricing.js';
import { guides, guidePath } from '../data/guides';
import { popularGroups } from '../data/popularServices';
import { intakeFields, question as intakeQuestion } from '../utils/orderQuestions';
import { FinderButton, SmartFinder } from './SmartFinder';
import { conversational } from '../utils/serviceFinder';
import {ProjectPreview, CategoryHint} from './ProjectPreview';
import {choices,fieldsFor} from '../utils/orderOptions';
import { ServicePolicy } from './ServicePolicy';
import { rankMatch } from '../utils/serviceSearch';
import { routeUrl } from '../utils/routes';
import { PaperPal } from './StudioLooks';
import type { MotionSetting } from './Motion';
import { catalogIcon } from './CatalogIcon';
import React from 'react';
import { GovernmentForms, matchingForms } from './GovernmentForms';
import {
  AppView,
  CategoryMeta,
  CenterSettings,
  DigitalService,
  DocumentLibraryItem,
  Language,
  ServiceCategoryKey,
  ServiceCustomField,
  VisualTheme,
} from '../types';
import { INITIAL_SERVICES, SERVICE_CATEGORIES } from '../data/initialCatalog';
import { BUSINESS_INFO } from '../config/businessInfo';
import { catalogueCounts, isOnlineForm, browseCategory, browseLabels, certificateKey, enquiries, startingFee, type Enquiry } from '../data/studioServices';
import { PaperStudioHome } from './PaperStudioHome';
import { catalogueCategoryPriority, orderCatalogServices } from '../utils/catalogArtwork';
import {
  BEFORE_AFTER_SHOWCASE_TABS,
  ExamRadarItemConfig,
  normalizeServiceId,
  INITIAL_EXAM_RADAR_ITEMS,
  LiveDraftTemplateId,
  serviceOrderUrl,
  calculateBundleEstimate,
  clampComparisonSlider,
  cleanDocumentLabel,
  getServiceDocumentRequirements,
} from '../utils/rules';
const ExamRadarSection=React.lazy(()=>import('./ExamRadarSection').then(m=>({default:m.ExamRadarSection})));
const LiveDraftPreviewModal=React.lazy(()=>import('./LiveDraftPreviewModal').then(m=>({default:m.LiveDraftPreviewModal})));
import { Service3DVisualStage } from './Service3DVisualStage';
import {
  Search,
  X,
  ArrowUp,
  Clock,
  ArrowRight,
  ChevronDown,
  SlidersHorizontal,
  Settings2,
  ArrowLeft,
  MessageCircle,
} from 'lucide-react';

interface CatalogViewsProps {
  openAccount: () => void;
  catalogReady: boolean;
  quickOrders: ReadonlySet<string>;
  motion: MotionSetting;
  mode: 'home' | 'services' | 'service-detail';
  lang: Language;
  theme?: VisualTheme;
  services: DigitalService[];
  selectedCategory: ServiceCategoryKey | 'all';
  onSelectCategory: (cat: ServiceCategoryKey | 'all') => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  selectedService: DigitalService | null;
  onInspectService: (service: DigitalService) => void;
  onStartOrder: (service: DigitalService, task?: string) => void;
  onNavigate: (view: AppView) => void;
  onQuickTrackOrder?: (orderNumber: string) => void;
  settings: CenterSettings;
  checkoutReady: boolean;
  categories?: CategoryMeta[];
  documentLibrary?: DocumentLibraryItem[];
  examRadarItems?: ExamRadarItemConfig[];
}

function formatCatalogDocLabel(raw: string): string {
  const cleaned = cleanDocumentLabel(raw);
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * 01.C — INTERACTIVE BEFORE & AFTER DOCUMENT TRANSFORMATION STUDIO
 * Showcases both Job Resume (ATS-Ready) and Marriage Biodata tabs with an interactive
 * comparison slider (0% to 100%) and direct 1-click Order action.
 */
const BeforeAfterTransformationStudio: React.FC<{
  lang: Language;
  services: DigitalService[];
  onStartOrder: (service: DigitalService) => void;
  onInspectService: (service: DigitalService) => void;
}> = ({ lang, services, onStartOrder, onInspectService }) => {
  const [activeTab, setActiveTab] = React.useState<'resume' | 'biodata'>('resume');
  const [sliderPos, setSliderPos] = React.useState<number>(62);

  const tabMeta =
    BEFORE_AFTER_SHOWCASE_TABS.find((t) => t.key === activeTab) ||
    BEFORE_AFTER_SHOWCASE_TABS[0];

  const matchedService =
    services.find((s) => s.id === tabMeta.serviceId) || services[0];

  return (
    <section
      data-testid="before-after-studio"
      className="editorial-dark-grid text-[#F7F3EA] border-t border-white/15 py-14 sm:py-20 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 relative z-10">
        {/* Header & Dual-Tab Switcher (Job Resume vs Marriage Biodata) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/15 pb-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5C35]/15 border border-[#FF5C35]/40 font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-[#FFB547]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF5C35]" />
              <span>01.C — INTERACTIVE BEFORE & AFTER STUDIO</span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-[1.08]">
              {lang === 'en'
                ? 'From Rough Handwritten Notes to Print-Ready Studio PDF.'
                : 'सादे कागज़ के नोट्स से प्रीमियम प्रिंट-रेडी PDF तक का अंतर देखें।'}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8D3C8] max-w-2xl">
              {lang === 'en'
                ? 'Slide to compare what customers photograph on their phone (Before) versus the formatted deliverable prepared at Aditya Online Centre (After).'
                : 'स्लाइडर को बाएं-दाएं खिसकाकर देखें कि ग्राहक द्वारा भेजे गए साधारण नोट्स (Before) को हम कैसे आकर्षक PDF (After) में बदलते हैं।'}
            </p>
          </div>

          {/* Tab Switcher: Job Resume & Marriage Biodata */}
          <div
            role="tablist"
            aria-label={
              lang === 'en'
                ? 'Before and After Document Type Tabs'
                : 'दस्तावेज़ प्रकार टैब'
            }
            className="flex flex-wrap items-center gap-2 bg-white/[0.05] p-1.5 rounded-2xl border border-white/15 shrink-0"
          >
            {BEFORE_AFTER_SHOWCASE_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  data-testid={`before-after-tab-${tab.key}`}
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#FF5C35] to-[#E54922] text-white shadow-[0_6px_20px_rgba(255,92,53,0.4)]'
                      : 'text-[#D8D3C8] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span>{lang === 'en' ? tab.labelEn : tab.labelHi}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Split Comparison Stage with Restrained 3D Perspective */}
        <div className="perspective-stage grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left 8 Columns: Interactive 3D Comparison Viewport */}
          <div className="lg:col-span-8 rounded-3xl glass-obsidian-panel stage-3d-card p-4 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
              <span className="text-[#FFB547] font-bold">
                {lang === 'en' ? tabMeta.badgeEn : tabMeta.badgeHi}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSliderPos(clampComparisonSlider(15))}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-[11px] text-[#D8D3C8] transition-colors"
                >
                  {lang === 'en' ? 'Raw Input' : 'कच्चा ड्राफ्ट'}
                </button>
                <button
                  type="button"
                  onClick={() => setSliderPos(clampComparisonSlider(50))}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-[11px] text-[#FFB547] font-bold transition-colors"
                >
                  50 / 50
                </button>
                <button
                  type="button"
                  onClick={() => setSliderPos(clampComparisonSlider(88))}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-[11px] text-white font-bold transition-colors"
                >
                  {lang === 'en' ? 'Final Studio PDF' : 'तैयार PDF'}
                </button>
              </div>
            </div>

            {/* Layered Visual Comparison Box (Clip-Path Based — Zero Mobile Horizontal Clipping) */}
            <div className="relative w-full min-h-[330px] sm:min-h-[350px] rounded-2xl overflow-hidden border border-white/20 bg-[#14141D] select-none shadow-[0_24px_48px_-12px_rgba(0,0,0,0.7)]">
              {/* BASE LAYER (RIGHT / AFTER): Final Formatted Studio Deliverable */}
              <div className="absolute inset-0 bg-[#FFFDF9] text-[#101014] p-4 sm:p-7 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2 border-b-2 border-[#101014] pb-3">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#101014] text-[#FFB547] font-mono-tabular text-[11px] font-bold uppercase">
                      {lang === 'en'
                        ? 'AFTER · STUDIO DELIVERABLE PDF'
                        : 'बाद में · तैयार स्टूडियो PDF'}
                    </div>
                    <h3 className="font-display text-base sm:text-2xl font-extrabold text-[#101014] mt-1.5 truncate">
                      {activeTab === 'resume'
                        ? 'RAHUL KUMAR SHARMA'
                        : lang === 'en'
                          ? 'MATRIMONIAL BIODATA · KUNWAR ADITYA RAJ'
                          : 'विवाह बायोडाटा · कुंवर आदित्य राज'}
                    </h3>
                    <p className="text-xs font-sans font-medium text-[#4A463E] line-clamp-2">
                      {activeTab === 'resume'
                        ? 'Computer Operator & Tally Executive · Kateya, Gopalganj (Bihar) · +91 98765 XXXXX'
                        : lang === 'en'
                          ? 'DOB: 14/08/1999 · Height: 5 ft 9 in · Gotra: Kashyap · Native: Kateya, Dist. Gopalganj (Bihar)'
                          : 'जन्म तिथि: 14/08/1999 · कद: 5 फुट 9 इंच · गोत्र: कश्यप · ग्राम/पोस्ट: कटेया, जिला: गोपालगंज'}
                    </p>
                  </div>
                  <div className="w-11 h-13 sm:w-12 sm:h-14 rounded-lg bg-[#F7F3EA] border-2 border-[#FF5C35] flex flex-col items-center justify-center text-[11px] font-mono-tabular font-bold text-[#C83713] shrink-0">
                    <span>PHOTO</span>
                    <span>300 DPI</span>
                  </div>
                </div>

                {activeTab === 'resume' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 my-2.5 text-xs">
                    <div className="p-2.5 sm:p-3 rounded-xl bg-[#F7F3EA] border border-[#DCD4C6] space-y-1">
                      <div className="font-mono-tabular text-[11px] font-bold uppercase text-[#C83713]">
                        01. ACADEMIC QUALIFICATION
                      </div>
                      <div className="font-bold text-[#101014]">
                        B.Com Honours (JPU Chapra · 2024) — 68.4%
                      </div>
                      <div className="text-[#4A463E]">
                        12th BSEB Patna (2021) · 10th BSEB (2019)
                      </div>
                    </div>
                    <div className="p-2.5 sm:p-3 rounded-xl bg-[#F7F3EA] border border-[#DCD4C6] space-y-1">
                      <div className="font-mono-tabular text-[11px] font-bold uppercase text-[#C83713]">
                        02. TECHNICAL SKILLS (ATS KEYWORDS)
                      </div>
                      <div className="font-bold text-[#101014]">
                        ADCA Diploma · Tally Prime with GST
                      </div>
                      <div className="text-[#4A463E]">
                        Hindi/English Typing (40 WPM) · MS Excel
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 my-2.5 text-xs">
                    <div className="p-2.5 sm:p-3 rounded-xl bg-[#F7F3EA] border border-[#DCD4C6] space-y-1">
                      <div className="font-mono-tabular text-[11px] font-bold uppercase text-[#C83713]">
                        {lang === 'en'
                          ? '01. EDUCATION & PROFESSION'
                          : '01. शैक्षणिक और व्यावसायिक विवरण'}
                      </div>
                      <div className="font-bold text-[#101014]">
                        {lang === 'en'
                          ? 'B.Tech (Civil Engineering) · First Class Honours'
                          : 'बी.टेक (सिविल इंजीनियरिंग) · प्रथम श्रेणी'}
                      </div>
                      <div className="text-[#4A463E]">
                        {lang === 'en'
                          ? 'Role: Site Engineer · Private Infrastructure Corp, Noida'
                          : 'कार्यरत: प्राइवेट कंस्ट्रक्शन कंपनी, नोएडा'}
                      </div>
                    </div>
                    <div className="p-2.5 sm:p-3 rounded-xl bg-[#F7F3EA] border border-[#DCD4C6] space-y-1">
                      <div className="font-mono-tabular text-[11px] font-bold uppercase text-[#C83713]">
                        {lang === 'en'
                          ? '02. FAMILY BACKGROUND (KATEYA, GOPALGANJ)'
                          : '02. पारिवारिक विवरण (कटेया, गोपालगंज)'}
                      </div>
                      <div className="font-bold text-[#101014]">
                        {lang === 'en'
                          ? 'Father: Shri Surendra Prasad (Govt. Teacher)'
                          : 'पिता: श्री सुरेन्द्र प्रसाद (शिक्षक)'}
                      </div>
                      <div className="text-[#4A463E]">
                        {lang === 'en'
                          ? 'Mother: Smt. Meena Devi · Brother: 1 (Married)'
                          : 'माता: श्रीमती मीना देवी · भाई: 1 (विवाहित)'}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCD4C6] pt-2 text-[11px] sm:text-[11px] font-mono-tabular text-[#4A463E]">
                  <span className="font-bold text-[#16A34A]">
                    ✓ A4 PRINT-READY + WHATSAPP PDF
                  </span>
                  <span>PREPARED BY ADITYA ONLINE CENTRE</span>
                </div>
              </div>

              {/* FOREGROUND CLIPPED LAYER (LEFT / BEFORE): Uses clipPath so mobile & desktop widths match 100% without text clipping */}
              <div
                style={{
                  clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                  transition: 'clip-path 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="absolute inset-0 bg-[#1C1B18] text-[#D8D3C8]"
              >
                <div className="w-full h-full p-4 sm:p-7 flex flex-col justify-between bg-[radial-gradient(#35322B_1px,transparent_1px)] [background-size:16px_16px]">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#FF5C35]/20 border border-[#FF5C35]/50 text-[#FFB547] font-mono-tabular text-[11px] font-bold uppercase">
                      {lang === 'en'
                        ? 'BEFORE · RAW PHONE PHOTO / NOTES'
                        : 'पहले · सादे कागज़ पर लिखे नोट्स'}
                    </div>
                    <div className="font-sans text-xs sm:text-base text-[#E5E0D5] leading-relaxed space-y-1.5 pt-1.5">
                      {activeTab === 'resume' ? (
                        <>
                          <p className="line-through decoration-[#FF5C35]/60 text-[#A09B90]">
                            Name - rahul kr sharma (vill kateya)
                          </p>
                          <p>mob: 98765xxxxx, dob - 12-5-2003</p>
                          <p>
                            matric pass 2019 bseb 1st div, inter 2021, bcom pass
                            2024
                          </p>
                          <p>
                            computer knowledge: tally gst, adca course, hindi
                            typing
                          </p>
                          <p className="text-xs text-[#FFB547] pt-1.5">
                            * Uneven phone camera shadow, no ATS headings,
                            informal layout
                          </p>
                        </>
                      ) : (
                        <>
                          <p>
                            {lang === 'en'
                              ? "Name - Aditya Raj, DOB - 14/8/99, Height 5'9\""
                              : 'नाम - आदित्य राज, जन्म - 14/8/99, कद 5\'9"'}
                          </p>
                          <p>
                            {lang === 'en'
                              ? 'Education - B.Tech Civil, Job - Site Engg Noida'
                              : 'पढ़ाई - B.Tech Civil, नौकरी - Noida'}
                          </p>
                          <p>
                            {lang === 'en'
                              ? 'Father - Surendra Prasad (Vill. Kateya, Gopalganj)'
                              : 'पिता का नाम - सुरेन्द्र प्रसाद (ग्राम कटेया)'}
                          </p>
                          <p>
                            {lang === 'en'
                              ? 'Gotra - Kashyap, Brother - 1, Sister - 1'
                              : 'गोत्र - कश्यप, भाई - 1, बहन - 1'}
                          </p>
                          <p className="text-xs text-[#FFB547] pt-1.5">
                            {lang === 'en'
                              ? '* Plain notebook photo, no traditional border, unaligned text'
                              : '* सादे कागज़ की धुंधली फोटो, बिना बॉर्डर और अव्यवस्थित क्रम'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] sm:text-[11px] font-mono-tabular text-[#FFB547] border-t border-white/10 pt-2">
                    {lang === 'en'
                      ? '← DRAG SLIDER TO TRANSFORM INTO STUDIO PDF →'
                      : '← स्लाइडर खिसकाकर तैयार PDF देखें →'}
                  </div>
                </div>
              </div>

              {/* 3D Dimensional Split Divider Line & Tactile Handle */}
              <div
                data-testid="before-after-divider"
                aria-hidden="true"
                style={{
                  left: `${sliderPos}%`,
                  transition: 'left 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-gradient-to-b from-[#FFB547] via-[#FF5C35] to-[#FFB547] shadow-[0_0_16px_rgba(255,92,53,0.9)] pointer-events-none z-20 flex items-center justify-center"
              >
                <div className="w-8 h-8 rounded-full bg-[#101014] border-2 border-[#FF5C35] shadow-[0_4px_16px_rgba(0,0,0,0.85)] flex items-center justify-center text-[#FFB547]">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Accessible Range Control for Comparison Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-[#D8D3C8]">
                <label htmlFor="before-after-range">
                  {lang === 'en'
                    ? 'INTERACTIVE COMPARISON SLIDER'
                    : 'तुलना स्लाइडर (बाएं-दाएं खिसकाएं)'}
                </label>
                <span className="text-[#FFB547] font-bold">
                  {sliderPos}% {lang === 'en' ? 'REVEAL' : 'दृश्य'}
                </span>
              </div>
              <input
                id="before-after-range"
                type="range"
                min={5}
                max={95}
                value={sliderPos}
                onChange={(e) =>
                  setSliderPos(clampComparisonSlider(e.target.value))
                }
                aria-label={
                  lang === 'en'
                    ? 'Before and after document transformation slider'
                    : 'दस्तावेज़ परिवर्तन तुलना स्लाइडर'
                }
                className="w-full h-3 rounded-lg accent-[#FF5C35] bg-white/15 cursor-pointer"
              />
            </div>
          </div>

          {/* Right 4 Columns: Direct Service Conversion Panel */}
          <div className="lg:col-span-4 rounded-3xl glass-obsidian-panel p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#FFB547]">
                {activeTab === 'resume'
                  ? lang === 'en'
                    ? 'FEATURED STUDIO SERVICE · 01'
                    : 'प्रमुख स्टूडियो सेवा · 01'
                  : lang === 'en'
                  ? 'FEATURED STUDIO SERVICE · 02'
                  : 'प्रमुख स्टूडियो सेवा · 02'}
              </div>
              <h3 className="font-display text-2xl font-extrabold text-white leading-tight">
                {lang === 'en'
                  ? matchedService.titleEn
                  : matchedService.titleHi}
              </h3>
              <p className="text-xs sm:text-sm text-[#D8D3C8] leading-relaxed">
                {lang === 'en' ? matchedService.descEn : matchedService.descHi}
              </p>

              <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/15 flex items-center justify-between">
                <div>
                  <div className="font-mono-tabular text-[11px] uppercase text-[#D8D3C8]">
                    {lang === 'en' ? 'STANDARD STUDIO FEE' : 'निर्धारित शुल्क'}
                  </div>
                  <div className="font-mono-tabular text-3xl font-extrabold text-[#FFB547]">
                    {totalLabel(matchedService,lang==='en')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-tabular text-[11px] uppercase text-[#D8D3C8]">
                    {lang === 'en' ? 'DELIVERY' : 'वितरण समय'}
                  </div>
                  <div className="font-mono-tabular text-xs font-bold text-white mt-1">
                    {lang === 'en'
                      ? matchedService.estimatedTimeEn
                      : matchedService.estimatedTimeHi}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onStartOrder(matchedService)}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF5C35] to-[#E54922] hover:from-[#FF6B47] hover:to-[#FF5C35] text-white font-bold text-sm shadow-[0_8px_28px_rgba(255,92,53,0.4)] transition-all flex items-center justify-center gap-2"
              >
                <span>
                  {lang === 'en'
                    ? `Order ${tabMeta.labelEn} (${totalLabel(matchedService,true)})`
                    : `${tabMeta.labelHi} ऑर्डर करें (${totalLabel(matchedService,false)})`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onInspectService(matchedService)}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-white/20 hover:border-white text-xs font-mono-tabular uppercase tracking-wider text-[#E5E0D5] hover:text-white transition-colors"
              >
                {lang === 'en'
                  ? 'View Required Document Checklist'
                  : 'आवश्यक दस्तावेज़ सूची देखें'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/**
 * 01.D — INTERACTIVE MULTI-SERVICE FEE & CHECKLIST ESTIMATOR
 * Allows customers to toggle multiple services and immediately see the combined fee
 * and deduplicated required documents list.
 */
const InteractiveBundleEstimator: React.FC<{
  lang: Language;
  services: DigitalService[];
  onStartOrder: (service: DigitalService) => void;
}> = ({ lang, services, onStartOrder }) => {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(() =>
    services.length > 0 ? [services[0].id] : []
  );

  const toggleServiceId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const estimate = React.useMemo(
    () => calculateBundleEstimate(selectedIds, services),
    [selectedIds, services]
  );

  const primarySelectedService =
    services.find((s) => selectedIds.includes(s.id)) || services[0];

  return (
    <section
      data-testid="bundle-estimator-section"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16"
    >
      <div className="rounded-3xl glass-cream-panel p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DCD4C6] pb-5">
          <div>
            <div className="font-mono-tabular text-xs font-bold uppercase tracking-[0.18em] text-[#C83713]">
              01.D — INSTANT FEE & DOCUMENT CHECKLIST ESTIMATOR
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#101014] mt-1 tracking-tight">
              {lang === 'en'
                ? 'Calculate Your Total Fee & Required Documents'
                : 'अपना कुल शुल्क और आवश्यक दस्तावेज़ तुरंत जानें'}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#4A463E] max-w-md">
            {lang === 'en'
              ? 'Select one or more services below to see the total price and the full document checklist.'
              : 'नीचे दी गई सेवाओं को चुनें और कुल शुल्क व आवश्यक दस्तावेज़ों की संयुक्त सूची देखें।'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Selectable Service Pills */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {services.slice(0, 6).map((srv) => {
              const isChecked = selectedIds.includes(srv.id);
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => toggleServiceId(srv.id)}
                  aria-pressed={isChecked}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 ${
                    isChecked
                      ? 'bg-[#101014] text-white border-[#FF5C35] shadow-md'
                      : 'bg-white/80 text-[#101014] border-[#DCD4C6] hover:border-[#FF5C35]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-display text-sm font-bold leading-snug">
                      {lang === 'en' ? srv.titleEn : srv.titleHi}
                    </div>
                    <div
                      className={`font-mono-tabular text-[11px] ${
                        isChecked ? 'text-[#D8D3C8]' : 'text-[#5C5852]'
                      }`}
                    >
                      {lang === 'en' ? srv.estimatedTimeEn : srv.estimatedTimeHi}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono-tabular text-base font-extrabold ${
                        isChecked ? 'text-[#FFB547]' : 'text-[#101014]'
                      }`}
                    >
                      {totalLabel(srv,lang==='en')}
                    </div>
                    <span
                      className={`inline-block font-mono-tabular text-[11px] uppercase px-2 py-0.5 rounded mt-1 ${
                        isChecked
                          ? 'bg-[#FF5C35] text-white font-bold'
                          : 'bg-[#EFE9DC] text-[#5C5852]'
                      }`}
                    >
                      {isChecked
                        ? lang === 'en'
                          ? 'Selected'
                          : 'चयनित'
                        : lang === 'en'
                        ? '+ Select'
                        : '+ चुनें'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 5 Cols: Live Combined Estimate Summary */}
          <div className="lg:col-span-5 rounded-2xl bg-[#101014] text-[#F7F3EA] p-6 space-y-4">
            <div className="flex items-baseline justify-between border-b border-white/15 pb-3">
              <div>
                <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#D8D3C8]">
                  {lang === 'en'
                    ? `ESTIMATED TOTAL (${estimate.serviceCount} SERVICE${
                        estimate.serviceCount === 1 ? '' : 'S'
                      })`
                    : `अनुमानित कुल शुल्क (${estimate.serviceCount} सेवाएं)`}
                </div>
                <div className="font-mono-tabular text-3xl font-extrabold text-[#FFB547] mt-1">
                  ₹{estimate.totalFeeInr}
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#D8D3C8]">
                  {lang === 'en' ? 'TIME NEEDED' : 'अनुमानित समय'}
                </div>
                <div className="font-mono-tabular text-xs font-bold text-white mt-1">
                  {lang === 'en'
                    ? estimate.estimatedTurnaroundEn
                    : estimate.estimatedTurnaroundHi}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#FF5C35]">
                {lang === 'en'
                  ? `COMBINED REQUIRED DOCUMENTS (${estimate.uniqueRequiredDocsEn.length})`
                  : `संयुक्त आवश्यक दस्तावेज़ (${estimate.uniqueRequiredDocsHi.length})`}
              </div>
              {estimate.uniqueRequiredDocsEn.length === 0 ? (
                <p className="text-xs text-[#D8D3C8]">
                  {lang === 'en'
                    ? 'Select at least one service on the left to view required documents.'
                    : 'आवश्यक दस्तावेज़ देखने के लिए बाईं ओर से कोई सेवा चुनें।'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {(lang === 'en'
                    ? estimate.uniqueRequiredDocsEn
                    : estimate.uniqueRequiredDocsHi
                  ).map((docLabel) => (
                    <span
                      key={docLabel}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-white"
                    >
                      {docLabel}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {primarySelectedService && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onStartOrder(primarySelectedService)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FF5C35] hover:bg-[#E54922] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {lang === 'en'
                      ? `Start Order with ${primarySelectedService.titleEn}`
                      : `${primarySelectedService.titleHi} का ऑर्डर शुरू करें`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export const CatalogViews: React.FC<CatalogViewsProps> = ({
  openAccount,
  catalogReady,
  quickOrders,
  mode,
  motion,
  checkoutReady,
  lang,
  services,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onChangeSearch,
  selectedService,
  onInspectService,
  onStartOrder,
  onNavigate,
  categories = SERVICE_CATEGORIES,
  documentLibrary = [],
  examRadarItems = INITIAL_EXAM_RADAR_ITEMS,
}) => {
  const [finderQuery, setFinderQuery] = React.useState<string | null>(null);
  const [previewId, setPreviewId] = React.useState('');
  React.useEffect(() => { setPreviewId(''); },[mode]);
  const [tool, setTool] = React.useState('');
  const [livePreviewOpen, setLivePreviewOpen] = React.useState(false);
  const [livePreviewTemplateId, setLivePreviewTemplateId] =
    React.useState<LiveDraftTemplateId>('bank-unfreeze');
  const {off:globalDisable3D,toggle:handleToggleGlobal3D} = motion;
  const activeServices = React.useMemo(
    () => services.filter((s) => s.isActive),
    [services]
  );

  const categoriesToDisplay = React.useMemo(() => {
    const entries = new Map((categories?.length ? categories : SERVICE_CATEGORIES).map(item => [item.key, item]));
    for (const label of browseLabels) {
      entries.set(label.key, { summaryEn: '', summaryHi: '', ...label });
    }
    for (const service of activeServices) {
      if (!entries.has(service.category)) {
        const label = service.category.replaceAll('_', ' ');
        entries.set(service.category, { key: service.category, labelEn: label, labelHi: label, summaryEn: '', summaryHi: '' });
      }
    }
    const priority = (key: string) => {
      if (key === 'all') return -1;
      const rank = catalogueCategoryPriority.indexOf(key);
      return rank === -1 ? catalogueCategoryPriority.length : rank;
    };
    const labels: Record<string,[string,string]> = {
      voter_id:['Voter ID','वोटर कार्ड'], pan:['PAN Card','पैन कार्ड'],
      driving_licence_vehicle_rc:['Driving licence & vehicle RC','ड्राइविंग लाइसेंस और गाड़ी की आरसी']
    };
    return [...entries.values()].map(c=>{
      const label=labels[c.key] || labels[c.labelEn.toLowerCase().replaceAll(' ','_')];
      return label ? {...c,labelEn:label[0],labelHi:label[1]} : c;
    }).sort((a, b) => priority(a.key) - priority(b.key));
  }, [categories, activeServices]);

  const selectedGroup = popularGroups.get(selectedCategory);
  const ranked = React.useMemo(()=>{
    const scores=new Map<DigitalService,number>();
    if(mode!=='services')return {items:[],scores};
    const labels=new Map(categoriesToDisplay.map(c=>[c.key,c]));
    const items=orderCatalogServices(activeServices).filter(s=>{
      const key=browseCategory(s);
      if(!(selectedCategory==='all'||key===selectedCategory||selectedGroup?.categories.includes(key)||
           (selectedCategory==='online_forms'&&isOnlineForm(s))))return false;
      const label=labels.get(key);
      const group=s.category==='passport_utilities' && /^(passport|पासपोर्ट)$/i.test(searchQuery.trim())
        ? '' : [label?.labelEn,label?.labelHi].join(' ');
      const rank=rankMatch(searchQuery,s.id,[s.titleEn,s.titleHi],[s.descEn,s.descHi],group);
      scores.set(s,rank);
      return rank>0;
    });
    if(searchQuery.trim())items.sort((a,b)=>scores.get(b)!-scores.get(a)!);
    return {items,scores};
  },[mode,activeServices,selectedCategory,selectedGroup,searchQuery,categoriesToDisplay]);
  const filteredServices=ranked.items;
  const en = lang === 'en';
  const [copied,setCopied]=React.useState(false);

  const [selection, setSelection] = React.useState({ id: '', index: 0 });
  if (mode === 'service-detail' && selectedService) {
    const rule = rates[selectedService.id];
    const index = selection.id === selectedService.id ? selection.index : 0;
    const option = rule?.choices?.[index];
    const contact = serviceOrderUrl(selectedService, en, index);
    const portal = rule?.portal;
    const quickOrder = quickOrders.has(selectedService.id);
    const customFields: ServiceCustomField[] = (() => {
      try {
        const tasks=choices[selectedService.id];
        const fields=JSON.parse(selectedService.customFieldsJson || '[]');
        if(!tasks)return intakeFields(fields);
        return [{id:'request',type:'select',required:true,labelEn:tasks.map(t=>t[1]).join(' / '),labelHi:tasks.map(t=>t[2]).join(' / ')},
          ...fieldsFor(selectedService.id,tasks[0][0],fields)];
      } catch {
        return [];
      }
    })();

    const structuredDocs = getServiceDocumentRequirements(
      selectedService,
      documentLibrary
    );

    const categoryMeta = categoriesToDisplay.find(
      (c) => c.key === browseCategory(selectedService)
    );

    return (
      <div className="editorial-cream-grid min-h-screen studio-detail" data-category={browseCategory(selectedService)}>
        {/* Dramatic Dark 3D Glass Monograph Header */}
        <section className="detail-banner text-[#F7F3EA] border-b border-white/15 relative overflow-hidden">

          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative z-10">
            {/* Top Navigation & Editorial Index */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/15">
              <a
                href={routeUrl('services','','all',lang)}
                onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onNavigate('services')}}}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/20 hover:border-[#FF5C35] bg-white/[0.06] backdrop-blur-xl text-xs font-mono-tabular uppercase tracking-wider text-[#F7F3EA] flex items-center gap-2 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#FF5C35]" />
                <span>
                  {lang === 'en' ? 'All services' : 'सभी सेवाओं पर वापस जाएं'}
                </span>
              </a>

              <button type="button" className="copy-service" onClick={async()=>{
                try {await navigator.clipboard.writeText(location.href);setCopied(true);setTimeout(()=>setCopied(false),2000);}
                catch { window.prompt(en?'Copy link':'लिंक कॉपी करें',location.href); }
              }}>{copied?(en?'Copied':'कॉपी हो गया'):(en?'Copy link':'लिंक कॉपी करें')}</button>
              <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 font-mono-tabular text-xs text-[#D8D3C8]">
                <span>
                  {lang === 'en'
                    ? categoryMeta?.labelEn || selectedService.category
                    : categoryMeta?.labelHi || selectedService.category}
                </span>
              </div>
            </div>

            {/* Asymmetric Monograph Title & Glass Price Block */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.06]">
                  {lang === 'en'
                    ? selectedService.titleEn
                    : selectedService.titleHi}
                </h1>

                <p className="text-sm sm:text-base text-[#E5E0D5] leading-relaxed max-w-2xl">
                  {lang === 'en'
                    ? selectedService.descEn
                    : selectedService.descHi}
                </p>
              </div>

              {/* Price & Turnaround 3D Frosted Glass Block + 3D Visual Stage */}
              <div className="lg:col-span-4 rounded-3xl glass-obsidian-panel p-6 flex flex-col justify-between space-y-5">
                <div className="detail-art">
                <Service3DVisualStage
                  service={selectedService}
                  lang={lang}
                  globalDisableAnimation={globalDisable3D}
                  variant="detail"
                  isDarkCard
                />
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/15 pb-4">
                  <div>
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#D8D3C8]">
                      {lang === 'en' ? 'TOTAL' : 'कुल शुल्क'}
                    </div>
                    <div className="font-mono-tabular text-3xl sm:text-4xl font-extrabold text-[#FFB547] mt-1">
                      {option ? '₹' + option[2] : totalLabel(selectedService, en)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#D8D3C8]">
                      {lang === 'en' ? 'TIME NEEDED' : 'अनुमानित समय'}
                    </div>
                    <div className="font-mono-tabular text-xs sm:text-sm font-bold text-white mt-1 flex items-center justify-end gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#FF5C35]" />
                      <span>
                        {lang === 'en'
                          ? selectedService.estimatedTimeEn
                          : selectedService.estimatedTimeHi}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 w-full">
                  {option && <label className="block text-sm text-white">
                    {en ? 'Application type' : 'आवेदन का प्रकार'}
                    <select className="mt-2 block w-full rounded-lg border border-white/25 bg-slate-900 p-3 text-base text-white"
                      value={index} onChange={e=>setSelection({id:selectedService.id,index:Number(e.target.value)})}>
                      {rule.choices?.map((entry, i)=><option key={i} value={i}>{entry[en ? 0 : 1]}</option>)}
                    </select>
                    <span className="mt-2 block">{en ? 'For a different category or exemption, confirm your total before payment.' : 'दूसरी श्रेणी या छूट होने पर भुगतान से पहले कुल राशि पूछें।'}</span>
                  </label>}
                  {rule?.standard && <p className="text-sm">{en ? 'Standard application total. If your case needs a different process, confirm the total before ordering.' : 'सामान्य आवेदन की कुल राशि। अलग प्रक्रिया होने पर ऑर्डर से पहले कुल शुल्क पूछें।'}</p>}
                  {!quickOrder && <button
                    type="button"
                    onClick={() => onStartOrder(selectedService)}
                    className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#FF5C35] to-[#E54922] hover:from-[#FF6B47] hover:to-[#FF5C35] text-white font-bold text-sm shadow-[0_8px_28px_rgba(255,92,53,0.4)] transition-all flex items-center justify-center gap-2"
                  >
                    <span>
                      {lang === 'en'
                        ? 'Start order'
                        : 'ऑर्डर शुरू करें और दस्तावेज़ जोड़ें'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>}
                  {!quickOrder && <p className="text-sm">{en?'You’ll need your Google account to send and track this order.':'ऑर्डर भेजने और उसकी स्थिति देखने के लिए अपना Google खाता चाहिए।'}</p>}
                  <CategoryHint id={browseCategory(selectedService)} en={en}/>
                  {!portal && <ServicePolicy en={en}/>}
                  <a
                    href={contact}
                    rel="noopener noreferrer"
                    data-testid={`detail-whatsapp-order-${selectedService.id}`}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-400/50 text-emerald-200 hover:text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                    <span>
                      {portal ? (en ? 'Official portal' : 'आधिकारिक पोर्टल') : lang === 'en'
                        ? 'Order on WhatsApp'
                        : 'WhatsApp पर ऑर्डर करें'}
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric 12-Column Glassmorphic Specification Ledger */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left 7 Columns: Structured Document Requirements & Form Preview */}
            <div className="lg:col-span-7 space-y-10">
              {/* 01. Document Requirements Ledger */}
              <div className="glass-cream-panel rounded-3xl p-6 sm:p-8 space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#DCD4C6] pb-3">
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#101014] flex items-center gap-2.5">
                    <span className="font-mono-tabular text-xs text-[#C83713]">
                      01.
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'Document Checklist & Upload Specifications'
                        : 'आवश्यक दस्तावेज़ और अपलोड विवरण'}
                    </span>
                  </h2>
                  <span className="font-mono-tabular text-xs text-[#5C5852]">
                    {structuredDocs.length}{' '}
                    {lang === 'en' ? 'ITEMS' : 'दस्तावेज़'}
                  </span>
                </div>

                <div className="divide-y divide-[#DCD4C6]">
                  {structuredDocs.map((docItem, idx) => {
                    const cleanName = formatCatalogDocLabel(
                      lang === 'en'
                        ? docItem.labelEn
                        : docItem.labelHi || docItem.labelEn
                    );
                    return (
                      <div
                        key={docItem.docId}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-start gap-3">
                          <span className="font-mono-tabular text-xs font-bold text-[#C83713] pt-0.5">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <div>
                            <div className="font-semibold text-sm sm:text-base text-[#101014] flex flex-wrap items-center gap-2">
                              <span>{cleanName}</span>
                              <span aria-hidden="true" className="text-[#8C857B]">
                                ·
                              </span>
                              <span
                                className={`font-mono-tabular text-xs uppercase tracking-wider ${
                                  docItem.required
                                    ? 'text-[#C83713] font-bold'
                                    : 'text-[#5C5852]'
                                }`}
                              >
                                {docItem.required
                                  ? lang === 'en'
                                    ? 'Required'
                                    : 'अनिवार्य'
                                  : lang === 'en'
                                  ? 'Optional'
                                  : 'वैकल्पिक'}
                              </span>
                            </div>
                            {(docItem.instructionsEn || docItem.instructionsHi) && (
                              <p className="text-xs text-[#5C5852] mt-1">
                                {lang === 'en'
                                  ? docItem.instructionsEn
                                  : docItem.instructionsHi}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="sm:text-right font-mono-tabular text-xs text-[#5C5852] pl-7 sm:pl-0 shrink-0">
                          <div>
                            {docItem.allowedFormats
                              .map((f) => f.toUpperCase())
                              .join(' / ')}
                          </div>
                          <div className="text-[11px] text-[#6B6459]">
                            MAX {docItem.maxSizeKb} KB
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 02. Dynamic Form Fields Preview */}
              {customFields.length > 0 && (
                <div className="glass-cream-panel rounded-3xl p-6 sm:p-8 space-y-4">
                  <div className="flex items-baseline justify-between border-b border-[#DCD4C6] pb-3">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#101014] flex items-center gap-2.5">
                      <span className="font-mono-tabular text-xs text-[#C83713]">
                        02.
                      </span>
                      <span>
                        {lang === 'en'
                          ? 'Information to have ready'
                          : 'ये जानकारी तैयार रखें'}
                      </span>
                    </h2>
                  </div>

                  <div className="divide-y divide-[#DCD4C6]">
                    {customFields.map((field, idx) => (
                      <div
                        key={field.id}
                        className="py-3.5 flex items-center justify-between gap-4 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular text-xs text-[#6B6459]">
                            0{idx + 1}.
                          </span>
                          <span className="font-semibold text-[#101014]">
                            {intakeQuestion(field,en)}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#5C5852] uppercase">
                          {field.required
                            ? lang === 'en'
                              ? 'Mandatory'
                              : 'अनिवार्य'
                            : lang === 'en'
                            ? 'Optional'
                            : 'वैकल्पिक'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right 5 Columns: Execution & Security Dossier */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div className="glass-bento-flagship rounded-3xl text-[#F7F3EA] p-6 sm:p-8 space-y-6">
                <div className="space-y-2 border-b border-white/15 pb-5">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#FFB547]">
                    {lang === 'en' ? 'How it works' : 'काम कैसे होता है'}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#F7F3EA]">
                    {lang === 'en'
                      ? 'How Your Order Is Processed'
                      : 'आपका ऑर्डर कैसे तैयार किया जाता है'}
                  </h3>
                </div>

                {portal ? <a className="paper-btn primary" href={portal}>{en?'Open official portal':'आधिकारिक पोर्टल खोलें'}</a> : quickOrder ? <>
                  <p>{en ? 'Message the centre on WhatsApp to confirm the fee, time and next steps.' : 'शुल्क, समय और आगे की प्रक्रिया की पुष्टि के लिए केंद्र को WhatsApp पर संदेश भेजें।'}</p>
                  <p>{en ? selectedService.instructionsEn : selectedService.instructionsHi}</p>
                  <a className="paper-btn primary" href={contact}>
                    {en ? 'Order on WhatsApp' : 'WhatsApp पर ऑर्डर करें'}
                  </a>
                </> : <>
                <ol className="space-y-4 text-xs sm:text-sm text-[#D8D3C8]">
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs font-bold text-[#FFCE99] pt-0.5">
                      01.
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'Upload each required document in its dedicated slot and receive a unique Order ID (AOC-YYYYMMDD-XXXX).'
                        : 'प्रत्येक आवश्यक दस्तावेज़ को उसके निर्धारित स्थान पर अपलोड करें और यूनिक ऑर्डर आईडी प्राप्त करें।'}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs font-bold text-[#FFCE99] pt-0.5">
                      02.
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'For UPI, open Track order and enter your transaction ID after paying. We check the bank credit manually.'
                        : 'UPI से भुगतान के बाद ऑर्डर ट्रैक करें और ट्रांजेक्शन आईडी लिखें। हम बैंक में पैसे आने की जाँच करेंगे।'}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs font-bold text-[#FFCE99] pt-0.5">
                      03.
                    </span>
                    <span>
                      {lang === 'en'
                        ? 'Download your finalized PDF, resume, or application acknowledgment directly from your private portal.'
                        : 'तैयार होने पर अपना फाइनल PDF, रिज़्यूमे या रसीद सीधे पोर्टल से डाउनलोड करें।'}
                    </span>
                  </li>
                </ol>

                <div className="pt-2 space-y-3">
                  <button
                    type="button"
                    onClick={() => onStartOrder(selectedService)}
                    className="w-full min-h-[48px] px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF5C35] to-[#E54922] hover:from-[#FF6B47] hover:to-[#FF5C35] text-white font-bold text-sm shadow-[0_8px_28px_rgba(255,92,53,0.4)] transition-all flex items-center justify-center gap-2"
                  >
                    <span>
                      {lang === 'en'
                        ? 'Proceed to Order Form'
                        : 'ऑर्डर फॉर्म पर आगे बढ़ें'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-[11px] font-mono-tabular text-[#D8D3C8] text-center">
                    {lang === 'en'
                      ? 'ZERO BANKING PINS OR OTPS EVER REQUESTED'
                      : 'बैंक पासवर्ड, पिन या OTP कभी नहीं मांगा जाता'}
                  </p>
                </div>
                </>}
              </div>
            </aside>
          </div>
        </section>
        {guides.filter(g => g.services.includes(selectedService.id)).map(g =>
          <aside className="paper-wrap py-4" key={g.slug}>
            <a className="underline underline-offset-4" href={guidePath(g, en)}>
              {en ? 'Practical guide · ' : 'आसान गाइड · '}{g.title[en ? 0 : 1]} →
            </a>
          </aside>
        )}
        {activeServices.some(s=>s.id!==selectedService.id && s.category===selectedService.category) && (
          <nav className="paper-wrap py-8" aria-label={en?'Related services':'संबंधित सेवाएँ'}>
            <h2 className="text-xl font-bold">{en?'Related services':'संबंधित सेवाएँ'}</h2>
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3">
              {activeServices.filter(s=>s.id!==selectedService.id && s.category===selectedService.category).slice(0,4).map(s=>
                <a key={s.id} className="underline underline-offset-4 py-2" href={routeUrl('service-detail',s.id,'all',lang)}
                  onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onInspectService(s)}}}>
                  {en?s.titleEn:s.titleHi}
                </a>)}
            </div>
          </nav>
        )}
      </div>
    );
  }


  const browse = (category: string, query = '') => {
    if (mode === 'home' && !catalogReady && !query) {
      window.location.assign(routeUrl('services', '', category, lang));
      return;
    }
    onSelectCategory(category);
    onChangeSearch(query);
    onNavigate('services');
  };
  const finder = finderQuery !== null && (
    <SmartFinder quickOrders={quickOrders} initial={finderQuery} lang={lang} services={activeServices} catalogReady={catalogReady}
      checkoutReady={checkoutReady} library={documentLibrary} close={()=>setFinderQuery(null)}
      start={onStartOrder} inspect={onInspectService} browse={()=>browse('all')} contact={()=>onNavigate('contact')}/>
  );
  if (mode === 'home') {
    const tools = [
      ['fees', en ? 'Estimate service fees' : 'सेवाओं का शुल्क जोड़ें'],
      ['compare', en ? 'Compare document layouts' : 'दस्तावेज़ के डिज़ाइन की तुलना करें'],
      ['radar', en ? 'Exam & scholarship notices' : 'परीक्षा और छात्रवृत्ति सूचनाएँ'],
    ];
    return <>{finder}<PaperStudioHome openAccount={openAccount} find={setFinderQuery} catalogReady={catalogReady} lang={lang} services={activeServices} browse={browse} navigate={onNavigate} inspect={onInspectService} motionOff={globalDisable3D}
      start={onStartOrder} radar={examRadarItems} tools={
      <section className="paper-section paper-tools">
        <div className="paper-section-heading"><h2>{en ? 'Tools & help' : 'टूल और सहायता'}</h2><span aria-hidden="true"/></div>
        {tools.map(([key, title]) => <div key={key} className="paper-tool">
          <button aria-expanded={tool === key} aria-controls={'panel-' + key} onClick={() => setTool(tool === key ? '' : key)}>{title}<ChevronDown size={19}/></button>
          <div id={'panel-' + key} hidden={tool !== key}>{tool === key && <>
            {key === 'fees' && <InteractiveBundleEstimator lang={lang} services={activeServices.filter(s=>!needsQuote(s.id))} onStartOrder={onStartOrder}/>}
            {key === 'compare' && <BeforeAfterTransformationStudio lang={lang} services={activeServices} onStartOrder={onStartOrder} onInspectService={onInspectService}/>}
            {key === 'radar' && <React.Suspense fallback={<p role="status">{en?'Loading notices…':'सूचनाएँ लोड हो रही हैं…'}</p>}><ExamRadarSection lang={lang} items={examRadarItems} services={activeServices} onBookSlot={onStartOrder}/></React.Suspense>}
          </>}</div>
        </div>)}
      </section>
      }>
      <section className="paper-section paper-faq">
        <h2>{en ? 'Common questions' : 'सामान्य प्रश्न'}</h2>
        <div>{questions.map(q => (
          <details key={q.num}>
            <summary>{en ? q.qEn : q.qHi}</summary>
            <p>{en ? q.aEn : q.aHi}</p>
          </details>
        ))}</div>
      </section>
    </PaperStudioHome></>;
  }

  const counts = catalogueCounts(activeServices);
  const officialForms = matchingForms(selectedCategory, searchQuery);
  const visibleCategories = categoriesToDisplay.filter(c =>
    c.key === 'all' || activeServices.some(s => browseCategory(s) === c.key) || enquiries.some(item => item.category === c.key)
  );
  const query = searchQuery.trim().toLowerCase();
  const epfo=(['all','worker_welfare','online_forms'].includes(selectedCategory) || selectedGroup?.categories.includes('worker_welfare')) && ['epfo','pf','ईपीएफओ','पीएफ'].includes(query);
  const enquiryScore=(item:Enquiry)=>rankMatch(query,item.id,item.title,[...item.description,item.keywords],item.category);
  const visibleEnquiries = enquiries.filter(item => {
    const matches = selectedCategory === 'all' || selectedCategory === item.category || selectedGroup?.categories.includes(item.category) ||
      (selectedCategory === 'online_forms' && item.category === certificateKey);
    return matches && enquiryScore(item)>0;
  });
  const ranks=new Map<string,number>();
  const record=(key:string,rank:number)=>ranks.set(key,Math.max(ranks.get(key)??0,rank));
  if(query){
    for(const srv of filteredServices)record(browseCategory(srv),ranked.scores.get(srv)??0);
    for(const item of visibleEnquiries)record(item.category,enquiryScore(item));
  }
  const best=(key:string)=>ranks.get(key)??0;
  visibleEnquiries.sort((a,b)=>enquiryScore(b)-enquiryScore(a));
  if(query)visibleCategories.sort((a,b)=>best(b.key)-best(a.key));
  const quickCategories = [
    { key: 'all', en: 'All', hi: 'सभी' },
    { key: 'aadhaar', en: 'Aadhaar', hi: 'आधार' },
    { key: 'pan', en: 'PAN', hi: 'पैन' },
    { key: 'scholarship_admission', en: 'Scholarships', hi: 'छात्रवृत्ति' },
    { key: 'pdf_tools', en: 'PDF / Photo', hi: 'PDF / फ़ोटो' },
    { key: 'bihar_certificates_ration', en: 'Bihar Certificates', hi: 'बिहार प्रमाणपत्र' },
    { key: 'govt_job_assistance', en: 'Job / Exam', hi: 'नौकरी / परीक्षा' },
    { key: 'voter_id', en: 'Voter ID', hi: 'वोटर आईडी' },
  ].filter(category => category.key === 'all' || visibleCategories.some(item => item.key === category.key));
  const preview = filteredServices.find(service => service.id === previewId);
  const groupedServices = new Map<string, DigitalService[]>();
  for (const service of filteredServices) {
    const category = browseCategory(service);
    const group = groupedServices.get(category) ?? [];
    group.push(service);
    groupedServices.set(category, group);
  }
  return <section id="service-catalog-section" className="paper-catalog paper-wrap" data-motion={globalDisable3D ? 'off' : 'on'}>
    {finder}
    <div className="catalog-top">
    <div className="directory-illustration"><PaperPal happy/></div>
    <h1>{en ? 'Find a service' : 'सेवा खोजें'}</h1>
    <p className="directory-intro">{en ? 'Compare fees, check documents and start your application.' : 'शुल्क और ज़रूरी दस्तावेज़ देखें, फिर आवेदन शुरू करें।'}</p>
    <div className="paper-filters">
      <label className="search-entry"><span className="sr-only">{en ? 'Search services' : 'सेवाएँ खोजें'}</span><Search size={19}/><input type="search" maxLength={120} onKeyDown={e=>{
        if (e.key==='Enter' && !e.nativeEvent.isComposing && conversational(searchQuery)) {
          e.preventDefault();
          setFinderQuery(searchQuery);
          onChangeSearch('');
        }
      }} value={searchQuery} onChange={e => onChangeSearch(e.target.value)} placeholder={en ? 'Search Aadhaar, PAN, income…' : 'आधार, पैन, आय प्रमाणपत्र…'}/></label>
      <label><span className="sr-only">{en ? 'Category' : 'श्रेणी'}</span><select value={selectedCategory} onChange={e => onSelectCategory(e.target.value)}>
        {!visibleCategories.some(c => c.key === 'all') && <option value="all">{en ? 'All services' : 'सभी सेवाएँ'}</option>}
        {selectedGroup && <option value={selectedGroup.key}>{selectedGroup.title[en ? 0 : 1]}</option>}
        {visibleCategories.map(c => <option key={c.key} value={c.key}>{en ? c.labelEn : c.labelHi}</option>)}
        <option value="government_forms">{en ? 'Government forms & scholarships' : 'सरकारी फ़ॉर्म और छात्रवृत्तियाँ'}</option>
        <option value="online_forms">{en ? 'All online forms' : 'सभी ऑनलाइन फ़ॉर्म'}</option>
      </select></label>
      <button className="paper-btn" title={en ? '3D motion' : '3D एनीमेशन'} aria-pressed={!globalDisable3D} disabled={motion.reduce} onClick={handleToggleGlobal3D}><Settings2 size={17}/>{en ? '3D motion' : '3D एनीमेशन'} · {globalDisable3D ? (en ? 'Off' : 'बंद') : (en ? 'On' : 'चालू')}</button>
    </div>
    <FinderButton en={en} open={()=>setFinderQuery(searchQuery)}/>
    </div>
    <div className="paper-quick-filters" role="group" aria-label={en ? 'Quick category filters' : 'त्वरित श्रेणी फ़िल्टर'}>
      {quickCategories.map(category => (
        <button
          key={category.key}
          type="button"
          aria-pressed={selectedCategory === category.key}
          onClick={event => {
            onSelectCategory(category.key);
            event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }}
        >
          {en ? category.en : category.hi}
        </button>
      ))}
    </div>
    {!searchQuery && selectedCategory==='all' && <details className="jump-catalog">
      <summary>{counts.categories} {en?'categories':'श्रेणियाँ'} · {counts.services} {en?'services':'सेवाएँ'} · {counts.enquiries} {en?'enquiries':'पूछताछ'}</summary>
      <div>{visibleCategories.filter(c=>c.key!=='all').map(c=>
        <button key={c.key} onClick={()=>onSelectCategory(c.key)}>{en?c.labelEn:c.labelHi} <b>{(groupedServices.get(c.key)?.length||0)+visibleEnquiries.filter(i=>i.category===c.key).length}</b></button>)}
        <button onClick={()=>onSelectCategory('government_forms')}>{en?'Official portals':'आधिकारिक पोर्टल'} <b>{officialForms.length}</b></button>
      </div></details>}
    {(searchQuery || selectedCategory !== 'all') && <div className="search-results">
      <span role="status">{filteredServices.length + visibleEnquiries.length + officialForms.length + Number(epfo)} {en ? 'results' : 'परिणाम'}</span>
      <button onClick={() => browse('all')}>{en ? 'Clear filters' : 'फ़िल्टर हटाएँ'}</button>
    </div>}
    {filteredServices.length === 0 && !visibleEnquiries.length && !officialForms.length && !epfo && <div className="paper-empty"><p>{en ? 'No services match your search.' : 'इस खोज से कोई सेवा नहीं मिली।'}</p><button className="paper-btn" onClick={() => browse('all')}>{en ? 'Show all services' : 'सभी सेवाएँ देखें'}</button></div>}
    {query && officialForms.some(f=>f.name.some(name=>name.toLowerCase().startsWith(query))) && <GovernmentForms items={officialForms} en={en}/>}
    {epfo && <a className="paper-btn" target="_blank" rel="noopener noreferrer" href="https://www.epfindia.gov.in/">{en?'EPFO official portal ↗':'ईपीएफओ आधिकारिक पोर्टल ↗'}</a>}
    {visibleCategories.map(category => {
      const cards = groupedServices.get(category.key) ?? [];
      const requests = visibleEnquiries.filter(item => item.category === category.key);
      const count = cards.length + requests.length;
      if (!count) return null;
      const headingId = 'category-heading-' + category.key;
      return <section key={category.key} className="paper-service-group" aria-labelledby={headingId}>
        <div className="paper-group-heading">
          <h2 id={headingId}>{en ? category.labelEn : category.labelHi}</h2>
          <span>{count} {en ? (count === 1 ? 'service' : 'services') : 'सेवाएँ'}</span>
        </div>
        <CategoryHint id={category.key} en={en}/>
        <div className="paper-service-list">{cards.map(srv => {
          const id = normalizeServiceId(srv.id);
          const original = INITIAL_SERVICES.find(service => service.id === id);
          const title = en ? srv.titleEn : srv.titleHi;
          const shortTitle = title === (en ? original?.titleEn : original?.titleHi) ? cardTitles[id]?.[en ? 0 : 1] : undefined;
          const estimate = en ? srv.estimatedTimeEn : srv.estimatedTimeHi;
          const requiredCount = getServiceDocumentRequirements(srv, documentLibrary).filter(document => document.required).length;
          const draft = id === 'srv-marriage-biodata' || id === 'srv-hindi-english-typing';
          const actionTitle=rates[srv.id]?.portal ? (en?'Official portal':'आधिकारिक पोर्टल') : rates[srv.id]?.choices ? (en?'Choose option':'विकल्प चुनें') : quickOrders.has(srv.id) ? 'WhatsApp' : checkoutReady ? (en?'Apply':'आवेदन करें') : (en?'Request service':'सेवा के लिए संपर्क');
          return <article key={srv.id} data-testid={'service-card-' + srv.id} data-category={browseCategory(srv)} className="paper-service paper-orderable-card"
            onClick={event=>{
              if ((event.target as Element).closest('button,a,input') || window.getSelection()?.toString()) return;
              setPreviewId(srv.id);
            }}>
            <Service3DVisualStage service={srv} lang={lang} globalDisableAnimation={globalDisable3D} variant="card"/>
            <div className="paper-service-body">
              <h3><button className="preview-trigger" aria-haspopup="dialog" onClick={()=>setPreviewId(srv.id)}>
                {shortTitle || title}
              </button></h3>
              <div className="paper-service-meta"><strong>{totalLabel(srv,lang==='en')}</strong>{estimate && <span><Clock size={14} aria-hidden/>{srv.estimatedTimeEn?.toLowerCase().includes('review') ? (en?'First reply in 30–60 min during opening hours':'काम के समय जवाब 30–60 मिनट में') : estimate}</span>}</div>
              {requiredCount > 0 && <p className="paper-required-count">
                {en ? `${requiredCount} ${requiredCount === 1 ? 'document' : 'documents'} required` : `${requiredCount} आवश्यक दस्तावेज़`}
              </p>}
              <p className="paper-card-description">{en ? srv.descEn : srv.descHi}</p>
              <div className="paper-service-actions"><button aria-label={actionTitle+' · '+title} className="paper-btn primary" onClick={() => rates[srv.id]?.choices ? onInspectService(srv) : onStartOrder(srv)}>{actionTitle}</button><a className="paper-details-link" href={routeUrl('service-detail',srv.id,'all',lang)} aria-label={(en?'Service details for ':'सेवा विवरण ')+title} onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onInspectService(srv)}}}>{en ? 'Service details' : 'सेवा विवरण'}</a></div>
            <div className="paper-service-links"><a href={serviceOrderUrl(srv, en)} data-testid={'whatsapp-order-' + srv.id} title={rates[srv.id]?.portal ? 'Official portal' : 'WhatsApp'} aria-label={(rates[srv.id]?.portal ? 'Official portal · ' : 'WhatsApp · ') + title}>{rates[srv.id]?.portal ? <ArrowRight size={19}/> : <MessageCircle size={19}/>}</a>
            {draft && <button aria-haspopup="dialog" aria-label={(en?'Preview a draft':'ड्राफ़्ट देखें')+' · '+title} onClick={() => { setLivePreviewTemplateId(id === 'srv-marriage-biodata' ? 'marriage-biodata' : 'bank-unfreeze'); setLivePreviewOpen(true); }}>{en ? 'Preview a draft' : 'ड्राफ़्ट देखें'}</button>}</div>
            </div></article>;
        })}
          {requests.map(item => <EnquiryCard key={item.id} item={item} en={en}/>)}
        </div>
      </section>;
    })}
    {preview && <ServiceSheet quickOrder={quickOrders.has(preview.id)} service={preview} lang={lang} library={documentLibrary} motionOff={globalDisable3D}
      close={()=>setPreviewId('')} checkoutReady={checkoutReady}
      details={()=>{setPreviewId('');onInspectService(preview);}}
      apply={()=>{setPreviewId('');onStartOrder(preview);}}/>}
    <SearchShortcut en={en}/>
    {(!query || !officialForms.some(f=>f.name.some(name=>name.toLowerCase().startsWith(query)))) && <GovernmentForms items={officialForms} en={en}/>}
      {livePreviewOpen&&<React.Suspense fallback={<p role="status">{en?'Loading draft…':'ड्राफ़्ट लोड हो रहा है…'}</p>}>
        <LiveDraftPreviewModal isOpen={livePreviewOpen} initialTemplateId={livePreviewTemplateId} lang={lang} services={activeServices} onClose={() => setLivePreviewOpen(false)} onOrderService={onStartOrder}/>
      </React.Suspense>}
  </section>;
};

function ServiceSheet({service,lang,library,motionOff,checkoutReady,quickOrder,close,apply,details}:{
  quickOrder:boolean;
  service:DigitalService; lang:Language; library:DocumentLibraryItem[]; motionOff:boolean;
  checkoutReady:boolean; close:()=>void; apply:()=>void; details:()=>void;
}) {
  const en=lang==='en';
  const ref=React.useRef<HTMLDialogElement>(null);
  const origin=React.useRef<number|null>(null);
  const docs=getServiceDocumentRequirements(service,library);
  const fields: ServiceCustomField[] = React.useMemo(() => {
    if (!quickOrder) return [];
    try {
      const items = JSON.parse(service.customFieldsJson || '[]');
      return Array.isArray(items) ? intakeFields(items) : [];
    } catch { return []; }
  }, [service.customFieldsJson, quickOrder]);
  React.useLayoutEffect(()=>{
    const element=ref.current!;
    element.showModal();
    return ()=>element.close();
  },[]);
  return <dialog data-category={browseCategory(service)} className="service-sheet" aria-labelledby="sheet-title" ref={ref}
    onCancel={close} onClick={e=>{ if(e.target===ref.current)close(); }}>
    <div>
      <header onTouchStart={e=>{origin.current=e.touches[0].clientY;}}
        onTouchCancel={()=>{origin.current=null;}}
        onTouchEnd={e=>{
          const start=origin.current;
          origin.current=null;
          if(start!==null && e.changedTouches[0].clientY-start>65){
            if(e.cancelable)e.preventDefault();
            close();
          }
        }}>
        <span>{en?'Service preview':'सेवा की जानकारी'}</span>
        <button autoFocus aria-label={en?'Close preview':'बंद करें'} onClick={close}><X size={20}/></button>
      </header>
      <div className="sheet-scroll">
        <div className="sheet-intro">
          <Service3DVisualStage service={service} lang={lang} globalDisableAnimation={motionOff} variant="detail"/>
          <div>
            <h2 id="sheet-title">{en?service.titleEn:service.titleHi}</h2>
            <strong>{totalLabel(service,en)}</strong>
            <span><Clock size={15}/>{en?service.estimatedTimeEn:service.estimatedTimeHi}</span>
          </div>
        </div>
        <p>{en?service.descEn:service.descHi}</p>
        {!rates[service.id]?.portal && <ServicePolicy en={en}/>}
        <h3>{en?'Documents':'दस्तावेज़'}</h3>
        {docs.length ? <ul>{docs.map(item=><li key={item.docId}>
          <b>{formatCatalogDocLabel(en?item.labelEn:item.labelHi||item.labelEn)}
            {!item.required && (en?' (optional)':' (वैकल्पिक)')}</b>
          <span>{item.allowedFormats.join(', ').toUpperCase()} · {en?"Max":"अधिकतम"} {item.maxSizeKb} KB</span>
        </li>)}</ul> : <p>{en?'No uploads listed.':'कोई फ़ाइल सूचीबद्ध नहीं है।'}</p>}
        {fields.length > 0 && <>
          <h3>{en ? 'Information to have ready' : 'ये जानकारी तैयार रखें'}</h3>
          <ul>{fields.map(field => <li key={field.id}>{intakeQuestion(field,en)}{!field.required && (en?' (optional)':' (छोड़ सकते हैं)')}</li>)}</ul>
        </>}
        {quickOrder && <p>{en ? service.instructionsEn : service.instructionsHi}</p>}
      </div>
      <div className="sheet-actions">
        <button className="paper-btn" onClick={details}>{en?'Full details':'पूरा विवरण'}</button>
        <button className="paper-btn primary" onClick={rates[service.id]?.choices ? details : apply}>{rates[service.id]?.portal ? (en?'Official portal':'आधिकारिक पोर्टल') : rates[service.id]?.choices ? (en?'Choose option':'विकल्प चुनें') : quickOrder ? 'WhatsApp' : checkoutReady?(en?'Apply':'आवेदन करें'):(en?'Request service':'संपर्क करें')} <ArrowRight size={16}/></button>
      </div>
    </div>
  </dialog>;
}

function SearchShortcut({ en }: { en: boolean }) {
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const header = document.querySelector('.catalog-top');
    if (!header) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.boundingClientRect.bottom < 0);
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  if (!visible) return null;
  return <button className="directory-return" onClick={() => {
    document.querySelector('.catalog-top')?.scrollIntoView({ block: 'start' });
    document.querySelector<HTMLInputElement>('.search-entry input')?.focus({ preventScroll: true });
  }}><ArrowUp size={16}/>{en ? 'Back to search' : 'खोज पर वापस जाएँ'}</button>;
}

function EnquiryCard({ item, en }: { item: Enquiry; en: boolean }) {
  const title = item.title[en ? 0 : 1];
  const message = en
    ? 'Hi Aditya, I would like a quote for ' + title + '. Please share the next steps.'
    : 'नमस्ते आदित्य, मुझे ' + title + ' के लिए शुल्क और प्रक्रिया की जानकारी चाहिए।';
  return <article className="paper-service studio-enquiry" data-enquiry={item.id}>
    {item.artworkPosition
      ? <div className="studio-cover" data-identity-art="true" style={{ backgroundPosition: item.artworkPosition }} aria-hidden="true"/>
      : catalogIcon(item.id)}
    <div className="paper-service-body">
      <h3>{title}</h3>
      <div className="paper-service-meta">
        <strong>{item.startingPrice ? startingFee(item.startingPrice, en) : (en ? 'Fee on enquiry' : 'शुल्क पूछें')}</strong>
      </div>
      <p>{item.description[en ? 0 : 1]}</p>
      <ProjectPreview id={item.id} en={en}/>
      <div className="paper-service-actions">
        <a className="paper-btn primary" href={BUSINESS_INFO.whatsappUrl + '?text=' + encodeURIComponent(message+(item.artworkPosition?(en?" Please include delivery dates, revisions, support and recurring charges.":" डिलीवरी, संशोधन, सपोर्ट और नियमित खर्च भी बताएँ।"):""))}>
          {en ? 'Get a WhatsApp quote' : 'WhatsApp पर शुल्क पूछें'}
        </a>
      </div>
    </div>
  </article>;
}

const cardTitles: Record<string, [string, string]> = {
  'srv-govt-job-form': ['Job & exam forms', 'नौकरी और परीक्षा फ़ॉर्म'],
  'srv-scholarship-admission': ['Scholarship & admission forms', 'छात्रवृत्ति और प्रवेश फ़ॉर्म'],
  'srv-modern-resume': ['Professional resume', 'नौकरी का रिज़्यूमे'],
  'srv-marriage-biodata': ['Marriage biodata', 'विवाह बायोडाटा'],
  'srv-hindi-english-typing': ['Letters & typing', 'आवेदन पत्र और टाइपिंग'],
  'srv-pdf-resize-merge': ['PDF & photo resizing', 'PDF और फ़ोटो रीसाइज़'],
  'srv-citizen-form-support': ['Certificate applications', 'प्रमाणपत्र आवेदन'],
  'srv-aadhaar-pan-update': ['Aadhaar & PAN corrections', 'आधार और पैन सुधार'],
};

const questions = [
{
  num: '01.',
  qEn: 'How do I submit documents from my phone in Kateya?',
  qHi: 'मैं कटेया में अपने मोबाइल से दस्तावेज़ कैसे भेजूं?',
  aEn: 'Open the order form and choose a file for each document. We try to resize photos on your device. Check the final size and format shown for each document.',
  aHi: 'कोई भी सेवा चुनें और "आवेदन शुरू करें" पर क्लिक करें। आपको प्रत्येक आवश्यक दस्तावेज़ के लिए अलग अपलोड बटन मिलेगा जहाँ आप साफ फोटो या PDF जोड़ सकते हैं।',
},
{
  num: '02.',
  qEn: 'Does uploading a payment screenshot mark my order as paid?',
  qHi: 'क्या भुगतान का स्क्रीनशॉट अपलोड करने से भुगतान तुरंत सफल मान लिया जाता है?',
  aEn: 'No. Enter the UPI transaction ID in Track order. A receipt is optional. We verify the bank credit before marking the order paid.',
  aHi: 'नहीं। ऑर्डर ट्रैक करें में UPI ट्रांजेक्शन आईडी लिखें। रसीद जोड़ना ज़रूरी नहीं है। बैंक में पैसे आने की जाँच के बाद ही भुगतान की पुष्टि होगी।',
},
{
  num: '03.',
  qEn: 'Where do I download my completed resume, biodata, or PDF?',
  qHi: 'मेरा तैयार रिज़्यूमे, बायोडाटा या फॉर्म रसीद कहाँ से डाउनलोड होगा?',
  aEn: 'Open Track Order or Customer Portal, select your Order ID, and click "Download PDF" inside the Completed Deliverables section.',
  aHi: '"ऑर्डर ट्रैक करें" या "ग्राहक पोर्टल" में जाकर अपना ऑर्डर नंबर चुनें और सीधे तैयार PDF डाउनलोड करें।',
},
{
  num: '04.',
  qEn: 'What if the centre needs an extra certificate or correction?',
  qHi: 'यदि फॉर्म भरते समय किसी अतिरिक्त जानकारी की आवश्यकता हो तो क्या होगा?',
  aEn: 'The administrator will set your order status to "Needs Customer Information" with a specific note. You can reply directly inside the Track Order screen.',
  aHi: 'एडमिन आपके ऑर्डर की स्थिति को "अतिरिक्त जानकारी आवश्यक" पर अपडेट करेंगे और आप सीधे ऑर्डर ट्रैकिंग पेज से अपना उत्तर भेज सकेंगे।',
},
];
