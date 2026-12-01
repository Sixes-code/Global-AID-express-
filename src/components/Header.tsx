import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Language } from '../types';
import { getTranslations } from '../i18n/translations';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  activeView: 'public' | 'admin';
  onNavigateSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
}

export function Header({
  lang,
  onChangeLang,
  activeView,
  onNavigateSection,
  onOpenAdmin,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getTranslations(lang);

  const handleNav = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNav('top');
          }}
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#2e1065] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ea580c]"
        >
          {t.brand}
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#programs"
            onClick={(e) => {
              e.preventDefault();
              handleNav('programs');
            }}
            className="hover:text-[#2e1065] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#ea580c]"
          >
            {t.nav.programs}
          </a>
          <a
            href="#international"
            onClick={(e) => {
              e.preventDefault();
              handleNav('international');
            }}
            className="hover:text-[#2e1065] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#ea580c]"
          >
            {t.nav.international}
          </a>
          <a
            href="#tracking"
            onClick={(e) => {
              e.preventDefault();
              handleNav('tracking');
            }}
            className="hover:text-[#2e1065] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#ea580c]"
          >
            {t.nav.tracking}
          </a>
          <a
            href="#logistics"
            onClick={(e) => {
              e.preventDefault();
              handleNav('logistics');
            }}
            className="hover:text-[#2e1065] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#ea580c]"
          >
            {t.nav.logistics}
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
              activeView === 'admin'
                ? 'text-[#2e1065] font-semibold border-[#ea580c]'
                : 'text-slate-600 border-transparent hover:text-[#2e1065] hover:border-[#ea580c]'
            }`}
          >
            {t.nav.admin}
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA + Mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('apply')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e1065]"
          >
            {t.nav.applyCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-medium text-slate-500">
              {lang === 'fr' ? 'Langue' : 'Idioma'}
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'fr' ? 'bg-white text-[#2e1065] shadow-xs' : 'text-slate-600'
                }`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'es' ? 'bg-white text-[#2e1065] shadow-xs' : 'text-slate-600'
                }`}
              >
                Español
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-1">
            <button
              type="button"
              onClick={() => handleNav('programs')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {t.nav.programs}
            </button>
            <button
              type="button"
              onClick={() => handleNav('international')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {t.nav.international}
            </button>
            <button
              type="button"
              onClick={() => handleNav('tracking')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {t.nav.tracking}
            </button>
            <button
              type="button"
              onClick={() => handleNav('logistics')}
              className="text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {t.nav.logistics}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#2e1065] hover:bg-slate-50 rounded-lg"
            >
              {t.nav.admin}
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleNav('apply')}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg transition-colors"
          >
            {t.nav.applyCta}
          </button>
        </div>
      )}
    </header>
  );
}
