import { useState } from 'react';
import { ArrowRight, Gift, ShieldCheck, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import type { Language, SiteSettings } from '../types';
import { COUNTRIES } from '../data/countries';
import { getTranslations } from '../i18n/translations';
import { ParcelScene3D } from './ParcelScene3D';

interface HeroSectionProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  settings: SiteSettings;
  onNavigateSection: (id: string) => void;
}

export function HeroSection({
  lang,
  onChangeLang,
  settings,
  onNavigateSection,
}: HeroSectionProps) {
  const t = getTranslations(lang);
  const announcement = lang === 'fr' ? settings.announcementFr : settings.announcementEs;
  const [santaJumpSignal, setSantaJumpSignal] = useState(0);

  const marqueeCountries = [...COUNTRIES, ...COUNTRIES];

  return (
    <section id="top" className="bg-slate-50 border-b border-slate-200">
      {/* Top Christmas Greeting & Solidarity Mission Banner (Large Display Typography) */}
      <div className="bg-[#2e1065] text-white border-b-4 border-[#ea580c]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <p className="font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-extrabold leading-[1.12] tracking-tight text-white [text-wrap:balance]">
            {t.hero.topGreeting}
          </p>
          <p className="mt-2.5 text-sm sm:text-base lg:text-[17px] leading-relaxed text-orange-200 max-w-4xl font-medium">
            {t.hero.topMission}
          </p>
        </div>

        {/* Continuous Moving 24-Country Flag Ticker */}
        <div
          className="marquee-wrapper border-t border-white/15 bg-[#1e0b44] overflow-hidden py-3"
          aria-label={
            lang === 'fr'
              ? 'Drapeaux des 24 pays éligibles d’Amérique latine et d’Espagne'
              : 'Banderas de los 24 países elegibles de América Latina y España'
          }
        >
          <div className="animate-flag-marquee items-center">
            {marqueeCountries.map((country, idx) => (
              <button
                key={`${country.code}-${idx}`}
                type="button"
                onClick={() => onNavigateSection('international')}
                className="flex items-center gap-3 px-4 py-1.5 mx-1.5 rounded-lg bg-[#2e1065]/80 hover:bg-[#4c1d95] border border-white/10 transition-colors shrink-0 cursor-pointer text-left"
              >
                <span className="text-2xl leading-none" aria-hidden="true">
                  {country.flag}
                </span>
                <div className="leading-tight">
                  <div className="text-xs font-bold text-white whitespace-nowrap">
                    {lang === 'fr' ? country.nameFr : country.nameEs}
                  </div>
                  <div className="text-[10px] font-mono text-orange-300 whitespace-nowrap">
                    {country.hubCity} · {country.code}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 lg:pt-8 lg:pb-16">
        {/* Top utility row inside Hero (Language switcher + Official notice) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-slate-600 max-w-3xl">
            <ShieldCheck className="w-4 h-4 text-[#2e1065] shrink-0 mt-0.5 sm:mt-0" />
            <span>{announcement}</span>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto shrink-0"
            role="group"
            aria-label={lang === 'fr' ? 'Sélecteur de langue' : 'Selector de idioma'}
          >
            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'fr'
                  ? 'bg-white text-[#2e1065] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🇫🇷 Français
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('es')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'es'
                  ? 'bg-white text-[#2e1065] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🇪🇸 Español
            </button>
          </div>
        </div>

        {/* 2-Column Balanced Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10"
          >
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#4c1d95] mb-4 flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#ea580c] shrink-0" />
                <span>{t.hero.eyebrow}</span>
              </p>

              <h1 className="font-display text-[clamp(2.05rem,3.45vw,3.2rem)] font-bold leading-[1.08] tracking-tight text-slate-900 [text-wrap:balance] mb-5">
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed text-slate-600 max-w-xl mb-6">
                {t.hero.subtitle}
              </p>

              {/* Financial Aid Grant Tier Preview */}
              <div className="mb-7 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between text-xs font-semibold text-[#2e1065] mb-2.5">
                  <span>
                    {lang === 'fr'
                      ? 'Cadeaux d’aide financière Noël 2026–2027'
                      : 'Tramos de ayuda solidaria Navidad 2026–2027'}
                  </span>
                  <span className="font-mono text-[#ea580c]">EUR (€)</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5 font-mono text-xs tabular-nums">
                  {[
                    { grant: '10 000 €', fee: '120 €' },
                    { grant: '20 000 €', fee: '140 €' },
                    { grant: '30 000 €', fee: '180 €' },
                    { grant: '40 000 €', fee: '187 €' },
                    { grant: '50 000 €+', fee: '200 €' },
                  ].map((item) => (
                    <button
                      key={item.grant}
                      type="button"
                      onClick={() => onNavigateSection('programs')}
                      className="text-center py-2 px-1 bg-white hover:bg-[#2e1065] hover:text-white border border-slate-200 hover:border-[#2e1065] rounded-lg transition-colors cursor-pointer group"
                    >
                      <div className="font-bold text-slate-900 group-hover:text-white">
                        {item.grant}
                      </div>
                      <div className="text-[10px] text-slate-500 group-hover:text-orange-300 mt-0.5">
                        {lang === 'fr' ? `Tr. ${item.fee}` : `Env. ${item.fee}`}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateSection('apply')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e1065]"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('tracking')}
                className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-[#2e1065] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.secondaryCta}
              </button>
            </div>
          </motion.div>

          {/* Right Column: Live Three.js 3D Moving Christmas Aid Gift & Interactive Jumping Santa */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col bg-[#1e0b44] border border-[#3b0764] rounded-xl overflow-hidden min-h-[360px] sm:min-h-[420px] lg:h-full"
          >
            <div className="relative flex-1 min-h-[300px] sm:min-h-[360px]">
              <ParcelScene3D
                mode="hero"
                trackingNumber="LOG-GAE-849201"
                originCode="ES"
                destinationCode="CO"
                deliveryStatus={
                  lang === 'fr' ? 'CADEAU NOËL 2026–2027' : 'REGALO NAVIDAD 2026–2027'
                }
                isPlaying={true}
                santaJumpSignal={santaJumpSignal}
              />
            </div>

            <div className="px-4 sm:px-5 py-3 bg-[#2e1065] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
              <span className="font-medium">{t.hero.sceneCaption}</span>
              <button
                type="button"
                onClick={() => setSantaJumpSignal((n) => n + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.hero.santaJumpBtn}</span>
              </button>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column KPI Strip Below Hero Split */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {t.hero.kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white border border-slate-200 rounded-xl px-5 py-4"
            >
              <div className="font-display text-xl sm:text-2xl font-bold text-[#2e1065] tabular-nums">
                {kpi.value}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">{kpi.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
