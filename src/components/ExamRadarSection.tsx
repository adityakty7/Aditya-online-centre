import React from 'react';
import { DigitalService, Language } from '../types';
import {
  EXAM_RADAR_CATEGORY_PILLS,
  ExamRadarCategoryKey,
  ExamRadarItemConfig,
  EXAM_RADAR_PORTALS,
  getExamRadarAvailability,
  normalizeServiceId,
  filterExamRadarItems,
} from '../utils/rules';
import {
  Radio,
  Calendar,
  Clock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  FileCheck2,
  ExternalLink,
  IndianRupee,
} from 'lucide-react';

interface ExamRadarSectionProps {
  lang: Language;
  items: ExamRadarItemConfig[];
  services: DigitalService[];
  onBookSlot: (service: DigitalService) => void;
}

export const ExamRadarSection: React.FC<ExamRadarSectionProps> = ({
  lang,
  items,
  services,
  onBookSlot,
}) => {
  const [selectedCat, setSelectedCat] =
    React.useState<ExamRadarCategoryKey>('all');

  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const update = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(update);
  }, []);

  const filteredItems = filterExamRadarItems(items, selectedCat)
    .filter(item => getExamRadarAvailability(item, now).status !== 'expired');

  return (
    <section
      id="bihar-exam-radar-section"
      data-testid="bihar-exam-radar-section"
      className="editorial-dark-grid text-[#F7F3EA] border-t border-b border-white/15 py-12 sm:py-20 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 space-y-8">
        {/* Live Glowing Portal Ticker Bar */}
        <div
          data-testid="exam-radar-live-ticker"
          className="rounded-2xl bg-[#10131C]/90 border border-[#FF5C35]/45 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_28px_rgba(255,92,53,0.22)]"
        >
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <Radio className="w-4 h-4 text-[#FF5C35]" />
            <span className="font-mono-tabular text-xs font-extrabold uppercase tracking-wider text-[#FFB547]">
              {lang === 'en'
                ? 'BIHAR & CENTRAL PORTALS'
                : 'बिहार और केंद्रीय पोर्टल'}
            </span>
          </div>

          <div className="text-xs sm:text-sm text-[#EAE5DA] font-medium truncate">
            {lang === 'en'
              ? 'Scholarships, recruitment, Bihar Board and RTPS'
              : 'छात्रवृत्ति, भर्ती, बिहार बोर्ड और RTPS'}
          </div>
        </div>

        {/* Section Heading & Category Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/15 pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5C35]/15 border border-[#FF5C35]/40 font-mono-tabular text-xs font-bold uppercase tracking-[0.16em] text-[#FFB547]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF5C35]" />
              <span>
                {lang === 'en'
                  ? 'EXAM & FORM RADAR'
                  : 'परीक्षा और फॉर्म की जानकारी'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-[1.06]">
              {lang === 'en'
                ? 'Application dates and official notices'
                : 'आवेदन की तारीखें और आधिकारिक सूचनाएँ'}
            </h2>
          </div>

          {/* Filter Pills */}
          <div
            role="tablist"
            aria-label={
              lang === 'en' ? 'Exam Radar Categories' : 'फॉर्म रडार श्रेणियां'
            }
            className="flex flex-wrap items-center gap-2"
          >
            {EXAM_RADAR_CATEGORY_PILLS.map((pill) => {
              const isSelected = selectedCat === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`exam-radar-filter-${pill.key}`}
                  onClick={() => setSelectedCat(pill.key)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#FF5C35] to-[#E54922] text-white border-[#FFB547]/60 shadow-[0_4px_16px_rgba(255,92,53,0.4)]'
                      : 'bg-white/[0.06] text-[#D8D3C8] border-white/15 hover:text-white hover:border-white/30'
                  }`}
                >
                  {lang === 'en' ? pill.labelEn : pill.labelHi}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filterable Radar Card Grid */}
        <div
          data-testid="exam-radar-card-grid"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {filteredItems.length === 0 && (
            <p className="text-sm text-[#EAE5DA]">
              {lang === 'en' ? 'No listings in this category.' : 'इस श्रेणी में अभी कोई सूचना नहीं है।'}
            </p>
          )}
          {filteredItems.map((item) => {
            const countdown = getExamRadarAvailability(item, now);
            const service = services.find((candidate) => candidate.id === normalizeServiceId(item.linkedServiceId || item.matchedServiceId || '') && candidate.isActive);
            const portals = EXAM_RADAR_PORTALS[item.category] || [];
            const docs =
              lang === 'en' ? item.requiredDocsEn : item.requiredDocsHi;

            return (
              <article
                key={item.id}
                data-testid={`exam-radar-card-${item.id}`}
                className="rounded-3xl glass-obsidian-panel p-6 sm:p-7 flex flex-col justify-between gap-5 border border-white/15 hover:border-[#FF5C35]/60 transition-all editorial-lift"
              >
                <div className="space-y-4">
                  {/* Top Row: Portal Badge + Live Countdown Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#FFB547]">
                      {lang === 'en' ? item.portalBadgeEn : item.portalBadgeHi}
                    </span>

                    <span
                      data-testid={`exam-radar-countdown-${item.id}`}
                      className={`px-3 py-1 rounded-full font-mono-tabular text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
                        countdown.status === 'closing_soon'
                          ? 'bg-red-500/20 border border-red-400/50 text-red-300'
                          : countdown.status === 'open_rolling'
                          ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-300'
                          : countdown.status === 'active'
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                          : 'bg-white/10 border border-white/25 text-[#EAE5DA]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'en' ? countdown.badgeEn : countdown.badgeHi}
                      </span>
                    </span>
                  </div>

                  {/* Form Title */}
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">
                    {lang === 'en' ? item.titleEn : item.titleHi}
                  </h3>

                  {/* Official Start Date, Last Date & Center Assistance Fee */}
                  <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-black/45 border border-white/10 font-mono-tabular text-xs">
                    <div>
                      <div className="text-[10px] uppercase text-[#A09D96]">
                        {lang === 'en' ? 'START DATE' : 'प्रारंभ तिथि'}
                      </div>
                      <div className="text-white font-bold mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{item.startDate}</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase text-[#A09D96]">
                        {lang === 'en' ? 'LAST DATE' : 'अंतिम तिथि'}
                      </div>
                      <div className="text-[#FFB547] font-bold mt-0.5">
                        {item.isRolling
                          ? lang === 'en'
                            ? 'Open 24×7'
                            : 'सदैव चालू'
                          : item.lastDate}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase text-[#A09D96]">
                        {lang === 'en' ? 'CENTER FEE' : 'सहायता शुल्क'}
                      </div>
                      <div className="text-emerald-400 font-extrabold mt-0.5 flex items-center">
                        <IndianRupee className="w-3 h-3" />
                        <span>{service?.priceInr ?? item.feeInr}</span>
                      </div>
                    </div>
                  </div>

                  {/* Required Documents List */}
                  <div className="space-y-2">
                    <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#D8D3C8] flex items-center gap-1.5">
                      <FileCheck2 className="w-3.5 h-3.5 text-[#FF5C35]" />
                      <span>
                        {lang === 'en'
                          ? 'Required Documents Checklist:'
                          : 'आवश्यक दस्तावेज़ सूची:'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {docs.map((docLabel, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/12 text-xs text-[#EAE5DA]"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{docLabel}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#FFB547]">
                    {countdown.officialNoticeUrl && (
                      <a href={countdown.officialNoticeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
                        {lang === 'en' ? 'Official notice' : 'आधिकारिक सूचना'}
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                    {portals.map(({ name, url }) => (
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
                        {name}<ExternalLink className="size-3" />
                      </a>
                    ))}
                  </div>
                  {countdown.canBook && item.verifiedOn && (
                    <p className="text-xs text-[#EAE5DA]">
                      {lang === 'en' ? 'Notice checked on' : 'सूचना जाँच की तारीख'} {item.verifiedOn}
                    </p>
                  )}
                  {countdown.canBook && service && (
                    <button
                      type="button"
                      data-testid={`exam-radar-book-${item.id}`}
                      onClick={() => {
                        const currentTime = new Date();
                        if (getExamRadarAvailability(item, currentTime).canBook) onBookSlot(service);
                        else setNow(currentTime);
                      }}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#BB3A20] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#A3311A] sm:text-sm"
                    >
                      {lang === 'en' ? `Request form assistance (₹${service.priceInr})` : `फॉर्म सहायता लें (₹${service.priceInr})`}
                      <ArrowRight className="size-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
