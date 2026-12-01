import { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, ExternalLink, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { AidProgram, Language } from '../types';
import { getTranslations } from '../i18n/translations';
import { ProgramParcelVisual } from './ProgramParcelVisual';

interface ProgramsSectionProps {
  lang: Language;
  programs: AidProgram[];
  onSelectProgramForApply: (programId: number) => void;
}

function getProgramTransportFee(amountMin: number): number {
  if (amountMin >= 50000) return 200;
  if (amountMin >= 40000) return 187;
  if (amountMin >= 30000) return 180;
  if (amountMin >= 20000) return 140;
  return 120;
}

export function ProgramsSection({
  lang,
  programs,
  onSelectProgramForApply,
}: ProgramsSectionProps) {
  const t = getTranslations(lang);
  const [categoryFilter, setCategoryFilter] = useState<'all' | AidProgram['category']>('all');
  const [currencyFilter, setCurrencyFilter] = useState<'all' | 'EUR' | 'USD'>('all');
  const [selectedProgram, setSelectedProgram] = useState<AidProgram | null>(null);

  const filtered = useMemo(() => {
    return programs.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (currencyFilter !== 'all' && p.currency !== currencyFilter) return false;
      return true;
    });
  }, [programs, categoryFilter, currencyFilter]);

  return (
    <section id="programs" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          className="max-w-3xl mb-10"
        >
          <p className="text-xs font-semibold text-[#ea580c] mb-2">{t.programs.eyebrow}</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] mb-3">
            {t.programs.title}
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">{t.programs.subtitle}</p>
        </motion.div>

        {/* 4-Step Financial Aid Allocation Process */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {(lang === 'fr'
            ? [
                {
                  step: '01',
                  title: 'Choix de la dotation',
                  desc: 'Sélectionnez le palier adapté (10 000 € à 50 000 €+) selon votre profil et pays.',
                },
                {
                  step: '02',
                  title: 'Dépôt du dossier financier',
                  desc: 'Remplissez le formulaire officiel et recevez immédiatement votre référence GAE.',
                },
                {
                  step: '03',
                  title: 'Instruction par le comité',
                  desc: 'Vérification transparente des pièces et suivi en ligne sur 5 statuts officiels.',
                },
                {
                  step: '04',
                  title: 'Attribution & remise certifiée',
                  desc: 'Déblocage de l’aide sans frais cachés et expédition suivie du kit officiel.',
                },
              ]
            : [
                {
                  step: '01',
                  title: 'Elección de la dotación',
                  desc: 'Seleccione el tramo adecuado (10.000 € a 50.000 €+) según su perfil y país.',
                },
                {
                  step: '02',
                  title: 'Registro del expediente',
                  desc: 'Complete el formulario oficial y reciba de inmediato su código de referencia GAE.',
                },
                {
                  step: '03',
                  title: 'Evaluación del comité',
                  desc: 'Revisión transparente de requisitos con seguimiento en línea en 5 estados.',
                },
                {
                  step: '04',
                  title: 'Asignación y entrega',
                  desc: 'Liberación de la ayuda sin costos ocultos y envío certificado del expediente.',
                },
              ]
          ).map((item) => (
            <div
              key={item.step}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4"
            >
              <div className="font-mono text-xs font-bold text-[#ea580c] mb-1">{item.step}.</div>
              <div className="font-display font-bold text-sm text-[#2e1065] mb-1">
                {item.title}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Interactive Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(['all', 'micro_pme', 'development', 'institutional'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#2e1065] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.programs.filters[cat]}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'EUR', 'USD'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrencyFilter(cur)}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currencyFilter === cur
                    ? 'bg-white text-[#2e1065] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cur === 'all'
                  ? lang === 'fr'
                    ? 'Toutes devises'
                    : 'Todas divisas'
                  : cur === 'EUR'
                    ? t.programs.filters.eur
                    : t.programs.filters.usd}
              </button>
            ))}
          </div>
        </div>

        {/* Programs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((program, idx) => {
            const title = lang === 'fr' ? program.titleFr : program.titleEs;
            const amount = lang === 'fr' ? program.amountDisplayFr : program.amountDisplayEs;
            const funder = lang === 'fr' ? program.funderFr : program.funderEs;
            const eligibility = lang === 'fr' ? program.eligibilityFr : program.eligibilityEs;
            const availability = lang === 'fr' ? program.availabilityFr : program.availabilityEs;
            const modalities = lang === 'fr' ? program.modalitiesFr : program.modalitiesEs;

            return (
              <motion.article
                key={program.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.2) }}
                className="group bg-slate-50 border border-slate-200 hover:border-[#4c1d95]/50 rounded-xl p-6 flex flex-col justify-between transition-colors"
              >
                <div>
                  {/* Quiet metadata text line (zero pills) */}
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-3 font-mono tabular-nums">
                    <span>0{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{program.currency}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{availability}</span>
                  </div>

                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-2">
                        {title}
                      </h3>
                      <div className="text-[11px] font-semibold text-slate-500 mb-0.5">
                        {lang === 'fr'
                          ? 'Dotation / Aide financière directe'
                          : 'Dotación / Ayuda financiera directa'}
                      </div>
                      <div className="font-mono text-xl sm:text-2xl font-bold text-[#ea580c] tabular-nums">
                        {amount}
                      </div>
                      <div className="text-xs font-mono text-[#2e1065] font-semibold mt-1 tabular-nums">
                        {lang === 'fr'
                          ? `Frais de transport physique assuré : ${getProgramTransportFee(program.amountMin)} €`
                          : `Tarifa de transporte físico asegurado: ${getProgramTransportFee(program.amountMin)} €`}
                      </div>
                    </div>

                    <ProgramParcelVisual category={program.category} currency={program.currency} />
                  </div>

                  <dl className="space-y-3 text-sm border-t border-slate-200 pt-4">
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">
                        {t.programs.labels.funder}
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5">{funder}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">
                        {t.programs.labels.eligibility}
                      </dt>
                      <dd className="text-slate-700 leading-relaxed mt-0.5">{eligibility}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">
                        {t.programs.labels.modalities}
                      </dt>
                      <dd className="text-slate-700 leading-relaxed mt-0.5">{modalities}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectProgramForApply(program.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.programs.labels.selectProgram}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedProgram(program)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#2e1065] bg-white border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.programs.labels.viewDetails}</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Program Official Details Modal */}
      {selectedProgram && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono text-[#ea580c] mb-1">
                  {selectedProgram.currency} ·{' '}
                  {lang === 'fr' ? selectedProgram.availabilityFr : selectedProgram.availabilityEs}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  {lang === 'fr' ? selectedProgram.titleFr : selectedProgram.titleEs}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProgram(null)}
                aria-label={t.programs.labels.close}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-5 space-y-4 text-sm">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">{t.programs.labels.amount}</div>
                  <div className="font-mono text-2xl font-bold text-[#ea580c] tabular-nums">
                    {lang === 'fr'
                      ? selectedProgram.amountDisplayFr
                      : selectedProgram.amountDisplayEs}
                  </div>
                  <div className="text-xs font-mono font-semibold text-[#2e1065] mt-1 tabular-nums">
                    {lang === 'fr'
                      ? `Frais de transport physique : ${getProgramTransportFee(selectedProgram.amountMin)} €`
                      : `Tarifa de transporte físico: ${getProgramTransportFee(selectedProgram.amountMin)} €`}
                  </div>
                </div>
                <ProgramParcelVisual
                  category={selectedProgram.category}
                  currency={selectedProgram.currency}
                />
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500">{t.programs.labels.funder}</h4>
                <p className="text-slate-900 font-medium mt-1">
                  {lang === 'fr' ? selectedProgram.funderFr : selectedProgram.funderEs}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-500">
                  {t.programs.labels.eligibility}
                </h4>
                <p className="text-slate-700 leading-relaxed mt-1">
                  {lang === 'fr' ? selectedProgram.eligibilityFr : selectedProgram.eligibilityEs}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-500">
                  {t.programs.labels.modalities}
                </h4>
                <p className="text-slate-700 leading-relaxed mt-1">
                  {lang === 'fr' ? selectedProgram.modalitiesFr : selectedProgram.modalitiesEs}
                </p>
              </div>

              <div className="pt-2 flex items-center gap-2 text-xs text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-[#2e1065] shrink-0" />
                <span>
                  {lang === 'fr'
                    ? 'Aucun frais privé requis pour candidater ou percevoir une subvention officielle.'
                    : 'No se exige ningún pago privado para postular ni recibir una subvención oficial.'}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <a
                href={selectedProgram.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2e1065] hover:underline"
              >
                <span>{t.programs.labels.officialPortal}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedProgram(null)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {t.programs.labels.close}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedProgram.id;
                    setSelectedProgram(null);
                    onSelectProgramForApply(id);
                  }}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg cursor-pointer"
                >
                  {t.programs.labels.selectProgram}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
