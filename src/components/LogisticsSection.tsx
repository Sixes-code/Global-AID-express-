import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Pause,
  Play,
  Search,
  Send,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { COUNTRIES, getCountryByCode } from '../data/countries';
import type { Language, ShipmentRecord, SiteSettings } from '../types';
import { getTranslations } from '../i18n/translations';
import { ParcelScene3D } from './ParcelScene3D';

interface LogisticsSectionProps {
  lang: Language;
  settings: SiteSettings;
  prefillTracking: string | null;
}

const DEMO_TRACKING_IDS = ['LOG-GAE-849201', 'LOG-GAE-512094', 'LOG-GAE-309412'];

export function LogisticsSection({
  lang,
  settings,
  prefillTracking,
}: LogisticsSectionProps) {
  const t = getTranslations(lang);
  const [trackingQuery, setTrackingQuery] = useState(DEMO_TRACKING_IDS[0]);
  const [shipment, setShipment] = useState<ShipmentRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  // 3D viewport dock state
  const [cameraPreset, setCameraPreset] = useState<'orbit' | 'label' | 'route'>('orbit');
  const [isPlaying, setIsPlaying] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Contact / Assistance form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCountry, setContactCountry] = useState('ES');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState('');

  const fetchShipment = async (code: string) => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetch(`/api/shipments/${encodeURIComponent(code.trim())}`);
      if (!res.ok) {
        setShipment(null);
        setNotFound(true);
        return;
      }
      const data = await res.json();
      setShipment(data.shipment as ShipmentRecord);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipment(prefillTracking || DEMO_TRACKING_IDS[0]);
    if (prefillTracking) {
      setTrackingQuery(prefillTracking);
    }
  }, [prefillTracking]);

  const handleTrackingSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!trackingQuery.trim()) return;
    fetchShipment(trackingQuery);
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactError('');
    setContactSent(false);
    setContactSending(true);
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          countryCode: contactCountry,
          phone: contactPhone.trim(),
          subject: contactSubject.trim(),
          message: contactMessage.trim(),
        }),
      });
      if (!res.ok) {
        setContactError(
          lang === 'fr'
            ? 'Veuillez remplir tous les champs requis avec un e-mail valide.'
            : 'Complete todos los campos requeridos con un correo válido.',
        );
        return;
      }
      setContactSent(true);
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactSubject('');
      setContactMessage('');
    } catch {
      setContactError('Network error');
    } finally {
      setContactSending(false);
    }
  };

  const originCountry = shipment ? getCountryByCode(shipment.originCountry) : undefined;
  const destCountry = shipment ? getCountryByCode(shipment.destinationCountry) : undefined;
  const feePolicy = lang === 'fr' ? settings.logisticsFeePolicyFr : settings.logisticsFeePolicyEs;

  return (
    <section id="logistics" className="py-16 lg:py-20 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Heading + Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-semibold text-[#ea580c] mb-2">{t.logistics.eyebrow}</p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] mb-3">
              {t.logistics.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{t.logistics.subtitle}</p>
          </motion.div>

          <div className="w-full lg:w-auto lg:min-w-[420px]">
            <form onSubmit={handleTrackingSubmit} className="flex gap-2">
              <input
                type="text"
                value={trackingQuery}
                onChange={(e) => setTrackingQuery(e.target.value)}
                placeholder={t.logistics.searchPlaceholder}
                aria-label={t.logistics.searchPlaceholder}
                className="flex-1 px-4 py-2.5 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#2e1065]"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{t.logistics.searchBtn}</span>
              </button>
            </form>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{t.logistics.demoLabel}</span>
              {DEMO_TRACKING_IDS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setTrackingQuery(code);
                    fetchShipment(code);
                  }}
                  className="font-mono px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-[#2e1065] rounded cursor-pointer"
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3D Interactive Parcel Inspection + Live Shipment Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Interactive Three.js Parcel Viewport with bottom control dock */}
          <div className="lg:col-span-6 relative bg-[#180938] border border-[#3b0764] rounded-xl overflow-hidden min-h-[380px] sm:min-h-[450px]">
            <ParcelScene3D
              mode="tracker"
              trackingNumber={shipment?.trackingNumber || trackingQuery}
              originCode={shipment?.originCountry || 'ES'}
              destinationCode={shipment?.destinationCountry || 'CO'}
              deliveryStatus={shipment?.deliveryStatus || 'En transit international'}
              cameraPreset={cameraPreset}
              isPlaying={isPlaying}
            />

            {/* Minimal Top-Left Tracking Identifier */}
            <div className="pointer-events-none absolute top-4 left-4 bg-[#1e0b44]/90 border border-white/15 rounded-lg px-3.5 py-2 text-xs text-white">
              <div className="font-mono font-bold text-orange-300 tabular-nums">
                {shipment?.trackingNumber || trackingQuery}
              </div>
              <div className="text-slate-300 mt-0.5">
                {shipment?.originCountry || 'ES'} → {shipment?.destinationCountry || 'CO'}
              </div>
            </div>

            {/* Bottom Center Collapsible Control Dock (solid/rgba without backdrop-blur over WebGL) */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[94%] z-10">
              <button
                type="button"
                onClick={() => setDockCollapsed((v) => !v)}
                className="px-3 py-1 text-[11px] font-semibold text-white bg-[#2e1065]/95 border border-white/15 rounded-t-md cursor-pointer"
              >
                {dockCollapsed ? '▴' : '▾'}
              </button>
              {!dockCollapsed && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 bg-[#1e0b44]/95 border border-white/15 rounded-lg">
                  {(['orbit', 'label', 'route'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPreset(preset)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                        cameraPreset === preset
                          ? 'bg-[#ea580c] text-white'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {t.logistics.cameraPresets[preset]}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#4c1d95] hover:bg-[#5b21b6] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{t.logistics.cameraPresets.togglePlay}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Shipment Metadata & Checkpoints */}
          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            {notFound && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {t.logistics.notFound}
              </div>
            )}

            {shipment && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <div className="text-xs font-mono text-slate-500">
                      {shipment.carrierCode} · {shipment.trackingNumber}
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                      {originCountry ? `${originCountry.flag} ${lang === 'fr' ? originCountry.nameFr : originCountry.nameEs}` : shipment.originCountry}{' '}
                      →{' '}
                      {destCountry ? `${destCountry.flag} ${lang === 'fr' ? destCountry.nameFr : destCountry.nameEs}` : shipment.destinationCountry}
                    </h3>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#2e1065] text-white text-xs font-semibold rounded-lg">
                    <Truck className="w-4 h-4 text-orange-300" />
                    <span>{t.logistics.deliveryStatuses[shipment.deliveryStatus]}</span>
                  </div>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">{t.logistics.originLabel}</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {originCountry
                        ? lang === 'fr'
                          ? originCountry.nameFr
                          : originCountry.nameEs
                        : shipment.originCountry}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t.logistics.destinationLabel}</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {destCountry
                        ? lang === 'fr'
                          ? destCountry.nameFr
                          : destCountry.nameEs
                        : shipment.destinationCountry}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t.logistics.etaLabel}</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {shipment.estimatedDelivery}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">{t.logistics.transportLabel}</dt>
                    <dd className="font-medium text-slate-800 mt-0.5">{shipment.transportMode}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{t.logistics.weightLabel}</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {shipment.weightKg.toFixed(1)} kg
                    </dd>
                  </div>
                </dl>

                {/* Checkpoints */}
                <div className="pt-2 border-t border-slate-200">
                  <h4 className="text-xs font-semibold text-slate-500 mb-3">
                    {t.logistics.checkpointsTitle}
                  </h4>
                  <ol className="space-y-3">
                    {shipment.checkpoints.map((cp, index) => (
                      <li key={index} className="flex items-start gap-3 text-sm">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            cp.completed ? 'text-[#ea580c]' : 'text-slate-300'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-slate-900">{cp.location}</div>
                          <div className="text-slate-600 text-xs mt-0.5">
                            {lang === 'fr' ? cp.statusFr : cp.statusEs}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                          {cp.timestamp}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Transparent Fee Breakdown & 5-Tier Tariff Schedule */}
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
                  <div className="font-semibold text-[#2e1065]">{t.logistics.feeTitle}</div>
                  <div className="font-semibold text-emerald-700">{t.logistics.feeZeroAid}</div>
                  <div className="text-slate-700">
                    <span className="font-semibold">{t.logistics.feeLogisticsLabel}: </span>
                    <span className="font-mono font-bold tabular-nums">
                      {shipment.serviceFeeEur.toFixed(2)} €
                    </span>{' '}
                    —{' '}
                    {lang === 'fr'
                      ? shipment.serviceFeeJustificationFr
                      : shipment.serviceFeeJustificationEs}
                  </div>

                  <div className="pt-2 border-t border-slate-200">
                    <div className="font-semibold text-slate-700 mb-2">
                      {lang === 'fr'
                        ? 'Barème officiel du transport physique (colis assuré) :'
                        : 'Tarifa oficial de transporte físico (paquete asegurado):'}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono tabular-nums">
                      {[
                        { tierFr: '10 000 €', tierEs: '10.000 €', fee: '120 €' },
                        { tierFr: '20 000 €', tierEs: '20.000 €', fee: '140 €' },
                        { tierFr: '30 000 €', tierEs: '30.000 €', fee: '180 €' },
                        { tierFr: '40 000 €', tierEs: '40.000 €', fee: '187 €' },
                        { tierFr: '50 000 €+', tierEs: '50.000 €+', fee: '200 €' },
                      ].map((row) => (
                        <div
                          key={row.fee}
                          className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-center"
                        >
                          <div className="text-[11px] text-slate-500">
                            {lang === 'fr' ? row.tierFr : row.tierEs}
                          </div>
                          <div className="font-bold text-[#ea580c]">{row.fee}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Security, Future Payment Architecture & Written Assistance Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 bg-[#2e1065] text-white rounded-xl overflow-hidden flex flex-col justify-between">
            <div className="h-44 sm:h-52 overflow-hidden relative">
              <img
                src="/src/assets/images/logistics_air_cargo_hub_1796156150398.jpg"
                alt="Hub logistique aérien international"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85"
              />
            </div>

            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-orange-300 text-xs font-semibold">
                <CreditCard className="w-4 h-4" />
                <span>{t.logistics.paymentArchTitle}</span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{t.logistics.paymentArchBody}</p>
              <p className="text-xs text-slate-300 leading-relaxed">{feePolicy}</p>

              <div className="p-4 rounded-lg bg-[#1e0b44] border border-orange-400/40 flex items-start gap-3 text-xs text-orange-100 leading-relaxed">
                <ShieldAlert className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                <span>{t.logistics.antiFraudRule}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8">
            <p className="text-xs font-semibold text-[#ea580c] mb-1">{t.contact.eyebrow}</p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mb-2">
              {t.contact.title}
            </h3>
            <p className="text-sm text-slate-600 mb-5">{t.contact.subtitle}</p>

            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.contact.name} *
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.contact.email} *
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-country" className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.contact.country} *
                  </label>
                  <select
                    id="c-country"
                    value={contactCountry}
                    onChange={(e) => setContactCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {lang === 'fr' ? c.nameFr : c.nameEs}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.contact.phone}
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.contact.subject} *
                </label>
                <input
                  id="c-subject"
                  type="text"
                  required
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                />
              </div>

              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.contact.message} *
                </label>
                <textarea
                  id="c-msg"
                  rows={3}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                />
              </div>

              {contactError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {contactError}
                </div>
              )}

              {contactSent && (
                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                  {t.contact.sentSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={contactSending}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{contactSending ? t.contact.sending : t.contact.send}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
