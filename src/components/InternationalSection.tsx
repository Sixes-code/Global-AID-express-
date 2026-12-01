import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { COUNTRIES, type CountryInfo } from '../data/countries';
import type { Language } from '../types';
import { getTranslations } from '../i18n/translations';

interface InternationalSectionProps {
  lang: Language;
  selectedCountry: string;
  onSelectCountryForApply: (countryCode: string) => void;
}

export function InternationalSection({
  lang,
  selectedCountry,
  onSelectCountryForApply,
}: InternationalSectionProps) {
  const t = getTranslations(lang);
  const [region, setRegion] = useState<'all' | CountryInfo['region']>('all');

  const filteredCountries = useMemo(() => {
    if (region === 'all') return COUNTRIES;
    return COUNTRIES.filter((c) => c.region === region);
  }, [region]);

  return (
    <section id="international" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <p className="text-xs font-semibold text-[#ea580c] mb-2">{t.international.eyebrow}</p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] mb-3">
              {t.international.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl mb-6">
              {t.international.subtitle}
            </p>

            {/* Region Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg self-start">
              {(['all', 'south_america', 'central_mexico', 'caribbean', 'europe'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegion(r)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    region === r
                      ? 'bg-[#2e1065] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.international.regions[r]}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-white min-h-[220px]">
            <img
              src="/src/assets/images/international_cooperation_forum_1796156151742.jpg"
              alt={
                lang === 'fr'
                  ? 'Centre international de coopération financière et logistique'
                  : 'Centro internacional de cooperación financiera y logística'
              }
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* 24 Countries Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {filteredCountries.map((country) => {
            const isSelected = selectedCountry === country.code;
            const countryName = lang === 'fr' ? country.nameFr : country.nameEs;
            return (
              <button
                key={country.code}
                type="button"
                onClick={() => onSelectCountryForApply(country.code)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#2e1065] text-white border-[#2e1065]'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-[#ea580c]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl leading-none" role="img" aria-label={countryName}>
                    {country.flag}
                  </span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isSelected ? 'text-orange-300' : 'text-slate-400'
                    }`}
                  >
                    {country.code}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-sm leading-tight truncate">{countryName}</div>
                  <div
                    className={`text-[11px] mt-1 flex items-center gap-1 truncate ${
                      isSelected ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{country.hubCity}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
