import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Package,
  Search,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getCountryByCode } from '../data/countries';
import type { ApplicationRecord, ApplicationStatus, Language } from '../types';
import { getTranslations } from '../i18n/translations';

interface TrackingSectionProps {
  lang: Language;
  prefillQuery: { ref: string; email: string } | null;
  onJumpToLogistics: (trackingNumber: string) => void;
}

const DEMO_DOSSIERS = [
  { ref: 'GAE-2026-849201', email: 'mateo.rodriguez@ejemplo.co' },
  { ref: 'GAE-2026-512094', email: 'camila.fernandez@ejemplo.es' },
  { ref: 'GAE-2026-309412', email: 'lucas.oliveira@ejemplo.br' },
];

const ORDERED_STEPS: ApplicationStatus[] = [
  'Candidature reçue',
  "Dossier en cours d'examen",
  'Informations complémentaires nécessaires',
  'Candidature approuvée',
  'Candidature refusée',
];

export function TrackingSection({
  lang,
  prefillQuery,
  onJumpToLogistics,
}: TrackingSectionProps) {
  const t = getTranslations(lang);
  const [refCode, setRefCode] = useState(DEMO_DOSSIERS[0].ref);
  const [email, setEmail] = useState(DEMO_DOSSIERS[0].email);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [application, setApplication] = useState<ApplicationRecord | null>(null);

  const [complementText, setComplementText] = useState('');
  const [complementSending, setComplementSending] = useState(false);
  const [complementDone, setComplementDone] = useState(false);

  const lookupApplication = async (refToFind: string, emailToFind: string) => {
    setLoading(true);
    setNotFound(false);
    setComplementDone(false);
    try {
      const params = new URLSearchParams({
        ref: refToFind.trim(),
        email: emailToFind.trim(),
      });
      const res = await fetch(`/api/applications/track?${params.toString()}`);
      if (!res.ok) {
        setApplication(null);
        setNotFound(true);
        return;
      }
      const data = await res.json();
      setApplication(data.application as ApplicationRecord);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (prefillQuery) {
      setRefCode(prefillQuery.ref);
      setEmail(prefillQuery.email);
      lookupApplication(prefillQuery.ref, prefillQuery.email);
    }
  }, [prefillQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!refCode.trim() || !email.trim()) return;
    lookupApplication(refCode, email);
  };

  const handleComplementSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!application || !complementText.trim()) return;
    setComplementSending(true);
    try {
      const res = await fetch('/api/applications/complement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode: application.referenceCode,
          email: application.email,
          details: complementText.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setApplication(data.application as ApplicationRecord);
        setComplementText('');
        setComplementDone(true);
      }
    } finally {
      setComplementSending(false);
    }
  };

  const renderStatusIcon = (status: ApplicationStatus) => {
    switch (status) {
      case 'Candidature reçue':
        return <FileText className="w-5 h-5 text-[#2e1065]" />;
      case "Dossier en cours d'examen":
        return <Clock className="w-5 h-5 text-amber-600" />;
      case 'Informations complémentaires nécessaires':
        return <AlertCircle className="w-5 h-5 text-[#ea580c]" />;
      case 'Candidature approuvée':
        return <CheckCircle2 className="w-5 h-5 text-emerald-700" />;
      case 'Candidature refusée':
        return <XCircle className="w-5 h-5 text-red-700" />;
    }
  };

  const statusToneClass = (status: ApplicationStatus) => {
    switch (status) {
      case 'Candidature reçue':
        return 'bg-slate-100 text-[#2e1065] border-slate-300';
      case "Dossier en cours d'examen":
        return 'bg-amber-50 text-amber-900 border-amber-300';
      case 'Informations complémentaires nécessaires':
        return 'bg-orange-50 text-orange-900 border-orange-300';
      case 'Candidature approuvée':
        return 'bg-emerald-50 text-emerald-900 border-emerald-300';
      case 'Candidature refusée':
        return 'bg-red-50 text-red-900 border-red-300';
    }
  };

  const country = application ? getCountryByCode(application.countryCode) : undefined;

  return (
    <section id="tracking" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          className="max-w-3xl mb-10"
        >
          <p className="text-xs font-semibold text-[#ea580c] mb-2">{t.tracking.eyebrow}</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] mb-3">
            {t.tracking.title}
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">{t.tracking.subtitle}</p>
        </motion.div>

        {/* Search Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="track-ref"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {t.tracking.refLabel}
              </label>
              <input
                id="track-ref"
                type="text"
                required
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
                placeholder="GAE-2026-849201"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
              />
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="track-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {t.tracking.emailLabel}
              </label>
              <input
                id="track-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@domaine.com"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{loading ? t.tracking.searching : t.tracking.searchBtn}</span>
              </button>
            </div>
          </form>

          {/* Sample dossier quick selectors */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{t.tracking.demoHint}</span>
            {DEMO_DOSSIERS.map((d) => (
              <button
                key={d.ref}
                type="button"
                onClick={() => {
                  setRefCode(d.ref);
                  setEmail(d.email);
                  lookupApplication(d.ref, d.email);
                }}
                className="font-mono px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-[#2e1065] rounded-md transition-colors cursor-pointer"
              >
                {d.ref}
              </button>
            ))}
          </div>
        </div>

        {notFound && (
          <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-red-700">
            {t.tracking.notFound}
          </div>
        )}

        {application && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {application.referenceCode} ·{' '}
                  {new Date(application.createdAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'es-ES')}
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                  {application.firstName} {application.lastName}
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  {country ? `${country.flag} ${lang === 'fr' ? country.nameFr : country.nameEs}` : application.countryCode}{' '}
                  · {application.programTitle}
                </p>
              </div>

              <div
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold self-start ${statusToneClass(
                  application.status,
                )}`}
              >
                {renderStatusIcon(application.status)}
                <span>{t.tracking.statuses[application.status]}</span>
              </div>
            </div>

            {/* 5 Official Statuses Reference Matrix */}
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {ORDERED_STEPS.map((st) => {
                  const isCurrent = application.status === st;
                  return (
                    <div
                      key={st}
                      className={`p-3.5 rounded-lg border text-xs flex items-start gap-2 ${
                        isCurrent
                          ? 'border-[#2e1065] bg-[#2e1065] text-white font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isCurrent ? (
                          <CheckCircle2 className="w-4 h-4 text-orange-300" />
                        ) : (
                          <span className="inline-block w-2 h-2 rounded-full bg-slate-300 mt-1" />
                        )}
                      </span>
                      <span>{t.tracking.statuses[st]}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Officer Note */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-2">
              <div className="text-xs font-semibold text-slate-500">{t.tracking.officerNoteTitle}</div>
              <p className="text-sm text-slate-800 leading-relaxed">
                {lang === 'fr' ? application.officerNoteFr : application.officerNoteEs}
              </p>
              {application.additionalInfoSubmitted && (
                <div className="pt-2 mt-2 border-t border-slate-200 text-xs text-slate-600">
                  <span className="font-semibold">
                    {lang === 'fr' ? 'Complément transmis : ' : 'Información enviada: '}
                  </span>
                  {application.additionalInfoSubmitted}
                </div>
              )}
            </div>

            {/* Complementary Info Form when requested */}
            {application.status === 'Informations complémentaires nécessaires' && (
              <form
                onSubmit={handleComplementSubmit}
                className="bg-orange-50/60 border border-orange-200 rounded-lg p-5 space-y-3"
              >
                <label
                  htmlFor="complement-input"
                  className="block text-sm font-semibold text-slate-900"
                >
                  {t.tracking.complementTitle}
                </label>
                <textarea
                  id="complement-input"
                  rows={3}
                  required
                  value={complementText}
                  onChange={(e) => setComplementText(e.target.value)}
                  placeholder={t.tracking.complementPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#ea580c]"
                />
                <button
                  type="submit"
                  disabled={complementSending}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg cursor-pointer"
                >
                  {t.tracking.complementSubmit}
                </button>
              </form>
            )}

            {complementDone && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {t.tracking.complementSuccess}
              </div>
            )}

            <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
              <div className="text-xs font-mono text-slate-500">
                {t.application.trackingLabel}:{' '}
                <span className="font-bold text-slate-900">{application.trackingNumber}</span>
              </div>
              <button
                type="button"
                onClick={() => onJumpToLogistics(application.trackingNumber)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#2e1065] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Package className="w-4 h-4 text-[#ea580c]" />
                <span>{t.tracking.linkedParcel}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
