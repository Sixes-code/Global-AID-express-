import { useCallback, useEffect, useState } from 'react';
import type { AidProgram, Language, SiteSettings } from './types';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProgramsSection } from './components/ProgramsSection';
import { InternationalSection } from './components/InternationalSection';
import { ApplicationFormSection } from './components/ApplicationFormSection';
import { TrackingSection } from './components/TrackingSection';
import { LogisticsSection } from './components/LogisticsSection';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';

const DEFAULT_SETTINGS: SiteSettings = {
  announcementFr:
    'Initiative de Noël 2026–2027 · Aides de 10 000 € à 50 000 €+ pour l’Amérique latine et l’Espagne · Transport transparent (120 € à 200 €).',
  announcementEs:
    'Iniciativa de Navidad 2026–2027 · Ayudas de 10.000 € a 50.000 €+ para América Latina y España · Transporte transparente (120 € a 200 €).',
  supportPhone: '+573159507623',
  supportEmail: 'garcialo4000@gmail.com',
  logisticsFeePolicyFr:
    'Barème officiel du transport physique : 120 € (10 000 €), 140 € (20 000 €), 180 € (30 000 €), 187 € (40 000 €) et 200 € (50 000 € et au-delà). Aucun frais n’est exigé pour débloquer une aide.',
  logisticsFeePolicyEs:
    'Tarifa oficial de transporte físico: 120 € (10.000 €), 140 € (20.000 €), 180 € (30.000 €), 187 € (40.000 €) y 200 € (50.000 € y más). Nunca se exige pago para liberar una ayuda.',
};

export default function App() {
  const [lang, setLang] = useState<Language>('es');
  const [activeView, setActiveView] = useState<'public' | 'admin'>('public');

  const [programs, setPrograms] = useState<AidProgram[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);

  const [preselectedProgramId, setPreselectedProgramId] = useState<number | null>(null);
  const [preselectedCountryCode, setPreselectedCountryCode] = useState<string>('ES');
  const [prefillTrackQuery, setPrefillTrackQuery] = useState<{
    ref: string;
    email: string;
  } | null>(null);
  const [prefillLogisticsTracking, setPrefillLogisticsTracking] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.programs)) setPrograms(data.programs);
      if (data.settings) setSettings(data.settings);
    } catch {
      // Keep graceful defaults if network transient
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const scrollToSection = (sectionId: string) => {
    if (activeView !== 'public') {
      setActiveView('public');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        lang={lang}
        onChangeLang={setLang}
        activeView={activeView}
        onNavigateSection={scrollToSection}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {activeView === 'admin' ? (
          <AdminDashboard
            lang={lang}
            onChangeLang={setLang}
            onBackToSite={() => setActiveView('public')}
            onPublicDataMutated={loadBootstrap}
          />
        ) : (
          <>
            <HeroSection
              lang={lang}
              onChangeLang={setLang}
              settings={settings}
              onNavigateSection={scrollToSection}
            />

            <ProgramsSection
              lang={lang}
              programs={programs}
              onSelectProgramForApply={(programId) => {
                setPreselectedProgramId(programId);
                scrollToSection('apply');
              }}
            />

            <InternationalSection
              lang={lang}
              selectedCountry={preselectedCountryCode}
              onSelectCountryForApply={(code) => {
                setPreselectedCountryCode(code);
                scrollToSection('apply');
              }}
            />

            <ApplicationFormSection
              lang={lang}
              programs={programs}
              preselectedProgramId={preselectedProgramId}
              preselectedCountryCode={preselectedCountryCode}
              onApplicationSubmitted={() => {}}
              onJumpToTrack={(ref, email) => {
                setPrefillTrackQuery({ ref, email });
                scrollToSection('tracking');
              }}
              onJumpToLogistics={(trackingNumber) => {
                setPrefillLogisticsTracking(trackingNumber);
                scrollToSection('logistics');
              }}
            />

            <TrackingSection
              lang={lang}
              prefillQuery={prefillTrackQuery}
              onJumpToLogistics={(trackingNumber) => {
                setPrefillLogisticsTracking(trackingNumber);
                scrollToSection('logistics');
              }}
            />

            <LogisticsSection
              lang={lang}
              settings={settings}
              prefillTracking={prefillLogisticsTracking}
            />
          </>
        )}
      </main>

      <Footer
        lang={lang}
        onChangeLang={setLang}
        settings={settings}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <WhatsAppButton lang={lang} phone={settings.supportPhone} />
    </div>
  );
}
