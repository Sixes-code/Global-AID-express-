import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, FileCheck2, PackageSearch } from 'lucide-react';
import { motion } from 'motion/react';
import { COUNTRIES } from '../data/countries';
import type { AidProgram, Language } from '../types';
import { getTranslations } from '../i18n/translations';

interface ApplicationFormSectionProps {
  lang: Language;
  programs: AidProgram[];
  preselectedProgramId: number | null;
  preselectedCountryCode: string;
  onApplicationSubmitted: (result: {
    referenceCode: string;
    trackingNumber: string;
    email: string;
  }) => void;
  onJumpToTrack: (ref: string, email: string) => void;
  onJumpToLogistics: (trackingNumber: string) => void;
}

export function ApplicationFormSection({
  lang,
  programs,
  preselectedProgramId,
  preselectedCountryCode,
  onApplicationSubmitted,
  onJumpToTrack,
  onJumpToLogistics,
}: ApplicationFormSectionProps) {
  const t = getTranslations(lang);

  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [countryCode, setCountryCode] = useState(preselectedCountryCode || 'ES');
  const [email, setEmail] = useState('');
  const [profession, setProfession] = useState('');
  const [phone, setPhone] = useState('');
  const [programId, setProgramId] = useState<string>(
    preselectedProgramId ? String(preselectedProgramId) : '',
  );
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{
    referenceCode: string;
    trackingNumber: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedProgramId) {
      setProgramId(String(preselectedProgramId));
    }
  }, [preselectedProgramId]);

  useEffect(() => {
    if (preselectedCountryCode) {
      setCountryCode(preselectedCountryCode);
    }
  }, [preselectedCountryCode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      !lastName.trim() ||
      !firstName.trim() ||
      !countryCode ||
      !email.trim() ||
      !profession.trim() ||
      !phone.trim() ||
      !programId ||
      !consentAccepted
    ) {
      setErrorMsg(t.application.errorGeneric);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lastName: lastName.trim(),
          firstName: firstName.trim(),
          countryCode,
          email: email.trim(),
          profession: profession.trim(),
          phone: phone.trim(),
          programId: Number(programId),
          consentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || t.application.errorGeneric);
        return;
      }

      const result = {
        referenceCode: String(data.referenceCode),
        trackingNumber: String(data.trackingNumber),
        email: email.trim(),
      };
      setSubmittedResult(result);
      onApplicationSubmitted(result);
    } catch {
      setErrorMsg(t.application.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedResult(null);
    setLastName('');
    setFirstName('');
    setEmail('');
    setProfession('');
    setPhone('');
    setConsentAccepted(false);
    setErrorMsg('');
  };

  return (
    <section id="apply" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-5 space-y-6"
          >
            <div>
              <p className="text-xs font-semibold text-[#ea580c] mb-2">{t.application.eyebrow}</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] mb-3">
                {t.application.title}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">{t.application.subtitle}</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4 text-sm">
              <h3 className="font-display font-bold text-slate-900">
                {lang === 'fr' ? 'Garanties de traitement' : 'Garantías de procesamiento'}
              </h3>
              <ul className="space-y-3 text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2e1065] shrink-0 mt-0.5" />
                  <span>
                    {lang === 'fr'
                      ? 'Dépôt gratuit : aucun frais administratif ni virement privé requis.'
                      : 'Registro gratuito: no se requiere ningún pago ni transferencia privada.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2e1065] shrink-0 mt-0.5" />
                  <span>
                    {lang === 'fr'
                      ? 'Génération immédiate de votre code dossier GAE et numéro logistique.'
                      : 'Generación inmediata de su código de expediente GAE y guía logística.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2e1065] shrink-0 mt-0.5" />
                  <span>
                    {lang === 'fr'
                      ? 'Données chiffrées et strictement réservées à l’instruction du programme.'
                      : 'Datos protegidos y estrictamente reservados para la evaluación del programa.'}
                  </span>
                </li>
              </ul>
            </div>
          </motion.div>

          <div className="lg:col-span-7">
            {submittedResult ? (
              <div className="bg-slate-50 border border-[#2e1065]/30 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-lg bg-[#2e1065] text-white flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                      {t.application.successTitle}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {t.application.successBody}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-semibold text-slate-500">
                      {t.application.refLabel}
                    </div>
                    <div className="font-mono text-lg font-bold text-[#2e1065] mt-1 tabular-nums">
                      {submittedResult.referenceCode}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs font-semibold text-slate-500">
                      {t.application.trackingLabel}
                    </div>
                    <div className="font-mono text-lg font-bold text-[#ea580c] mt-1 tabular-nums">
                      {submittedResult.trackingNumber}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToTrack(submittedResult.referenceCode, submittedResult.email)
                    }
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg transition-colors cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>{t.application.goToTrack}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToLogistics(submittedResult.trackingNumber)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#2e1065] bg-white border border-slate-200 hover:border-[#ea580c] rounded-lg transition-colors cursor-pointer"
                  >
                    <PackageSearch className="w-4 h-4" />
                    <span>{t.tracking.linkedParcel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {t.application.newApplication}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="app-lastName"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.application.fields.lastName} *
                    </label>
                    <input
                      id="app-lastName"
                      type="text"
                      required
                      maxLength={80}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder={t.application.placeholders.lastName}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="app-firstName"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.application.fields.firstName} *
                    </label>
                    <input
                      id="app-firstName"
                      type="text"
                      required
                      maxLength={80}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder={t.application.placeholders.firstName}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="app-country"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.application.fields.countryCode} *
                    </label>
                    <select
                      id="app-country"
                      required
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                    >
                      <option value="">{t.application.placeholders.selectCountry}</option>
                      {COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {lang === 'fr' ? c.nameFr : c.nameEs}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="app-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.application.fields.email} *
                    </label>
                    <input
                      id="app-email"
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.application.placeholders.email}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="app-profession"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.application.fields.profession} *
                    </label>
                    <input
                      id="app-profession"
                      type="text"
                      required
                      maxLength={120}
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      placeholder={t.application.placeholders.profession}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="app-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {t.application.fields.phone} *
                    </label>
                    <input
                      id="app-phone"
                      type="tel"
                      required
                      maxLength={32}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.application.placeholders.phone}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="app-program"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {t.application.fields.programId} *
                  </label>
                  <select
                    id="app-program"
                    required
                    value={programId}
                    onChange={(e) => setProgramId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
                  >
                    <option value="">{t.application.placeholders.selectProgram}</option>
                    {programs.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {lang === 'fr' ? p.titleFr : p.titleEs} (
                        {lang === 'fr' ? p.amountDisplayFr : p.amountDisplayEs})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-start gap-3 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#2e1065] rounded shrink-0"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    {t.application.fields.consent}
                  </span>
                </label>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-7 py-3.5 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting ? t.application.submitting : t.application.submit}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
