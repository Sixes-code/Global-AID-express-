import { Phone, Mail } from 'lucide-react';
import type { Language, SiteSettings } from '../types';
import { getTranslations } from '../i18n/translations';

interface FooterProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  settings: SiteSettings;
  onOpenAdmin: () => void;
}

export function Footer({ lang, onChangeLang, settings, onOpenAdmin }: FooterProps) {
  const t = getTranslations(lang);

  return (
    <footer className="bg-[#1e0b44] text-slate-200 border-t border-white/10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/10">
          <div>
            <div className="font-display text-lg font-extrabold text-white tracking-tight">
              {t.brand}
            </div>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>
            <div className="mt-4 inline-flex items-center gap-1 p-1 bg-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'fr' ? 'bg-[#ea580c] text-white' : 'text-slate-200'
                }`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'es' ? 'bg-[#ea580c] text-white' : 'text-slate-200'
                }`}
              >
                Español
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-orange-300 mb-3">{t.footer.chartTitle}</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              {t.footer.chartItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-orange-300 mb-3">{t.footer.contactTitle}</h3>
            <div className="space-y-2.5 text-sm">
              <a
                href={`https://wa.me/${settings.supportPhone.replace(/[^0-9]/g, '') || '573159507623'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white hover:text-orange-300 font-mono tabular-nums"
              >
                <Phone className="w-4 h-4 text-orange-400" />
                <span>{settings.supportPhone}</span>
              </a>
              <a
                href={`mailto:${settings.supportEmail}`}
                className="flex items-center gap-2 text-slate-300 hover:text-orange-300"
              >
                <Mail className="w-4 h-4 text-orange-400" />
                <span>{settings.supportEmail}</span>
              </a>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="mt-2 text-xs font-semibold text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer"
              >
                {t.nav.admin}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>{t.footer.rights}</span>
          <span>Europe · España · América Latina & Caribe</span>
        </div>
      </div>
    </footer>
  );
}
