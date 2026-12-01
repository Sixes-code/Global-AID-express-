import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Edit3,
  FileText,
  Lock,
  LogOut,
  Mail,
  Package,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { COUNTRIES, getCountryByCode } from '../data/countries';
import type {
  AdminOverview,
  AidProgram,
  ApplicationRecord,
  ApplicationStatus,
  ContactStatus,
  DeliveryStatus,
  Language,
  ShipmentRecord,
  SiteSettings,
} from '../types';
import { getTranslations } from '../i18n/translations';

interface AdminDashboardProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onBackToSite: () => void;
  onPublicDataMutated: () => void;
}

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Candidature reçue',
  "Dossier en cours d'examen",
  'Informations complémentaires nécessaires',
  'Candidature approuvée',
  'Candidature refusée',
];

const DELIVERY_STATUSES: DeliveryStatus[] = [
  'En préparation',
  'En transit international',
  'Dédouanement en cours',
  'En livraison locale',
  'Livré',
];

export function AdminDashboard({
  lang,
  onChangeLang,
  onBackToSite,
  onPublicDataMutated,
}: AdminDashboardProps) {
  const t = getTranslations(lang);

  // Bearer token strictly held in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [activeTab, setActiveTab] = useState<
    'stats' | 'applications' | 'programs' | 'shipments' | 'contacts'
  >('stats');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState('');

  // Editable modals / drawers
  const [editingApp, setEditingApp] = useState<ApplicationRecord | null>(null);
  const [editingShipment, setEditingShipment] = useState<ShipmentRecord | null>(null);
  const [editingProgram, setEditingProgram] = useState<Partial<AidProgram> | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((d) => {
        setNeedsSetup(Boolean(d.needsSetup));
      })
      .catch(() => {})
      .finally(() => setAuthStatusLoading(false));
  }, []);

  const fetchOverview = useCallback(
    async (bearer: string) => {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (res.status === 401) {
        setToken(null);
        setOverview(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as AdminOverview;
        setOverview(data);
        setSettingsDraft(data.settings);
      }
    },
    [],
  );

  useEffect(() => {
    if (token) {
      fetchOverview(token);
    }
  }, [token, fetchOverview]);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 8) {
      setAuthError(
        lang === 'fr'
          ? 'Le mot de passe doit contenir au moins 8 caractères.'
          : 'La contraseña debe tener al menos 8 caracteres.',
      );
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(
        lang === 'fr'
          ? 'Les mots de passe ne correspondent pas.'
          : 'Las contraseñas no coinciden.',
      );
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Setup error');
        return;
      }
      setNeedsSetup(false);
      setPassword('');
      setConfirmPassword('');
      setToken(data.token);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(
          lang === 'fr' ? 'Mot de passe administrateur invalide.' : 'Contraseña de administrador inválida.',
        );
        return;
      }
      setPassword('');
      setToken(data.token);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateApplication = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingApp) return;
    const res = await fetch(`/api/admin/applications/${editingApp.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status: editingApp.status,
        officerNoteFr: editingApp.officerNoteFr,
        officerNoteEs: editingApp.officerNoteEs,
      }),
    });
    if (res.ok) {
      setEditingApp(null);
      await fetchOverview(token);
      onPublicDataMutated();
      showToast(lang === 'fr' ? 'Dossier mis à jour.' : 'Expediente actualizado.');
    }
  };

  const handleUpdateShipment = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingShipment) return;
    const res = await fetch(`/api/admin/shipments/${editingShipment.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        deliveryStatus: editingShipment.deliveryStatus,
        originCountry: editingShipment.originCountry,
        destinationCountry: editingShipment.destinationCountry,
        transportMode: editingShipment.transportMode,
        estimatedDelivery: editingShipment.estimatedDelivery,
        serviceFeeEur: Number(editingShipment.serviceFeeEur),
        serviceFeeJustificationFr: editingShipment.serviceFeeJustificationFr,
        serviceFeeJustificationEs: editingShipment.serviceFeeJustificationEs,
        checkpoints: editingShipment.checkpoints,
      }),
    });
    if (res.ok) {
      setEditingShipment(null);
      await fetchOverview(token);
      showToast(lang === 'fr' ? 'Suivi logistique actualisé.' : 'Seguimiento logístico actualizado.');
    }
  };

  const handleSaveProgram = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingProgram) return;
    const isEdit = Boolean(editingProgram.id);
    const url = isEdit
      ? `/api/admin/programs/${editingProgram.id}`
      : '/api/admin/programs';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(editingProgram),
    });
    if (res.ok) {
      setEditingProgram(null);
      await fetchOverview(token);
      onPublicDataMutated();
      showToast(lang === 'fr' ? 'Programme enregistré.' : 'Programa guardado.');
    } else {
      const err = await res.json();
      showToast(err.error || 'Error');
    }
  };

  const handleDeleteProgram = async (id: number) => {
    if (!token) return;
    const res = await fetch(`/api/admin/programs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchOverview(token);
      onPublicDataMutated();
      showToast(lang === 'fr' ? 'Programme supprimé.' : 'Programa eliminado.');
    }
  };

  const handleContactStatus = async (id: number, status: ContactStatus) => {
    if (!token) return;
    const res = await fetch(`/api/admin/contacts/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchOverview(token);
      showToast(lang === 'fr' ? 'Demande mise à jour.' : 'Consulta actualizada.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !settingsDraft) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      await fetchOverview(token);
      onPublicDataMutated();
      showToast(lang === 'fr' ? 'Informations du site mises à jour.' : 'Información del sitio actualizada.');
    }
  };

  if (!token) {
    return (
      <section className="min-h-[calc(100vh-4rem)] bg-slate-50 py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#2e1065] hover:text-[#ea580c] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.admin.backToSite}</span>
          </button>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="w-11 h-11 rounded-lg bg-[#2e1065] text-white flex items-center justify-center mb-5">
              <Lock className="w-5 h-5" />
            </div>

            {authStatusLoading ? (
              <p className="text-sm text-slate-600">Loading...</p>
            ) : needsSetup ? (
              <form onSubmit={handleSetup} className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#ea580c] mb-1">{t.admin.eyebrow}</p>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    {t.admin.setupTitle}
                  </h1>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {t.admin.setupSubtitle}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.admin.passwordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.admin.confirmPasswordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg cursor-pointer"
                >
                  {t.admin.setupBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#ea580c] mb-1">{t.admin.eyebrow}</p>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    {t.admin.loginTitle}
                  </h1>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {t.admin.loginSubtitle}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.admin.passwordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg cursor-pointer"
                >
                  {t.admin.loginBtn}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  const filteredApplications = (overview?.applications || []).filter((app) => {
    if (statusFilter !== 'all' && app.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        app.referenceCode.toLowerCase().includes(q) ||
        app.firstName.toLowerCase().includes(q) ||
        app.lastName.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1280px] mx-auto space-y-6">
        {/* Top Admin Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ea580c] hover:underline mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.admin.backToSite}</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.admin.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'fr' ? 'bg-white text-[#2e1065]' : 'text-slate-600'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'es' ? 'bg-white text-[#2e1065]' : 'text-slate-600'
                }`}
              >
                ES
              </button>
            </div>

            <button
              type="button"
              onClick={() => fetchOverview(token)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'fr' ? 'Actualiser' : 'Actualizar'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setToken(null);
                setOverview(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.admin.logoutBtn}</span>
            </button>
          </div>
        </div>

        {toast && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl">
          {(
            [
              { id: 'stats', icon: BarChart3, label: t.admin.tabs.stats },
              { id: 'applications', icon: FileText, label: t.admin.tabs.applications },
              { id: 'programs', icon: Plus, label: t.admin.tabs.programs },
              { id: 'shipments', icon: Package, label: t.admin.tabs.shipments },
              { id: 'contacts', icon: Mail, label: t.admin.tabs.contacts },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#2e1065] text-white'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {!overview ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
            {lang === 'fr' ? 'Chargement des données...' : 'Cargando datos...'}
          </div>
        ) : (
          <>
            {/* TAB 1: STATISTICS */}
            {activeTab === 'stats' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">
                      {lang === 'fr' ? 'Total candidatures' : 'Total solicitudes'}
                    </div>
                    <div className="font-display text-3xl font-bold text-[#2e1065] mt-1 tabular-nums">
                      {overview.stats.totalApplications}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">
                      {lang === 'fr' ? 'Programmes actifs' : 'Programas activos'}
                    </div>
                    <div className="font-display text-3xl font-bold text-[#ea580c] mt-1 tabular-nums">
                      {overview.stats.activePrograms} / {overview.stats.totalPrograms}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">
                      {lang === 'fr' ? 'Dossiers logistiques' : 'Envíos logísticos'}
                    </div>
                    <div className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                      {overview.stats.totalShipments}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">
                      {lang === 'fr' ? 'Demandes de contact ouvertes' : 'Consultas abiertas'}
                    </div>
                    <div className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                      {overview.stats.openContacts} / {overview.stats.totalContacts}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {lang === 'fr' ? 'Répartition par statut' : 'Distribución por estado'}
                    </h2>
                    <div className="space-y-3">
                      {APPLICATION_STATUSES.map((st) => {
                        const count = overview.stats.byStatus[st] || 0;
                        const pct =
                          overview.stats.totalApplications > 0
                            ? Math.round((count / overview.stats.totalApplications) * 100)
                            : 0;
                        return (
                          <div key={st} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium text-slate-700">
                              <span>{t.tracking.statuses[st]}</span>
                              <span className="font-mono tabular-nums">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#2e1065]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {lang === 'fr' ? 'Candidatures par pays' : 'Solicitudes por país'}
                    </h2>
                    <div className="space-y-2.5">
                      {overview.stats.byCountry.map((row) => {
                        const c = getCountryByCode(row.countryCode);
                        return (
                          <div
                            key={row.countryCode}
                            className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-none"
                          >
                            <span>
                              {c ? `${c.flag} ${lang === 'fr' ? c.nameFr : c.nameEs}` : row.countryCode}
                            </span>
                            <span className="font-mono font-bold text-[#2e1065] tabular-nums">
                              {row.count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: APPLICATIONS */}
            {activeTab === 'applications' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row gap-3 justify-between">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={
                      lang === 'fr'
                        ? 'Rechercher par référence, nom ou e-mail...'
                        : 'Buscar por referencia, nombre o correo...'
                    }
                    className="sm:w-80 px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#2e1065]"
                  />

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value="all">
                      {lang === 'fr' ? 'Tous les statuts' : 'Todos los estados'}
                    </option>
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.tracking.statuses[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-3 pr-4">
                          {lang === 'fr' ? 'Réf. / Colis' : 'Ref. / Paquete'}
                        </th>
                        <th className="py-3 pr-4">{lang === 'fr' ? 'Candidat' : 'Solicitante'}</th>
                        <th className="py-3 pr-4">{lang === 'fr' ? 'Pays' : 'País'}</th>
                        <th className="py-3 pr-4">{lang === 'fr' ? 'Programme' : 'Programa'}</th>
                        <th className="py-3 pr-4">{lang === 'fr' ? 'Statut' : 'Estado'}</th>
                        <th className="py-3 text-right">{lang === 'fr' ? 'Action' : 'Acción'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredApplications.map((app) => {
                        const c = getCountryByCode(app.countryCode);
                        return (
                          <tr key={app.id} className="hover:bg-slate-50">
                            <td className="py-3.5 pr-4 font-mono text-xs tabular-nums">
                              <div className="font-bold text-[#2e1065]">{app.referenceCode}</div>
                              <div className="text-slate-500">{app.trackingNumber}</div>
                            </td>
                            <td className="py-3.5 pr-4">
                              <div className="font-semibold text-slate-900">
                                {app.firstName} {app.lastName}
                              </div>
                              <div className="text-xs text-slate-500">
                                {app.email} · {app.phone}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4 text-xs">
                              {c ? `${c.flag} ${c.code}` : app.countryCode}
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-slate-700 max-w-xs truncate">
                              {app.programTitle}
                            </td>
                            <td className="py-3.5 pr-4 text-xs font-semibold text-[#2e1065]">
                              {t.tracking.statuses[app.status]}
                            </td>
                            <td className="py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setEditingApp({ ...app })}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-md cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{lang === 'fr' ? 'Gérer' : 'Gestionar'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: PROGRAMS */}
            {activeTab === 'programs' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProgram({
                        titleFr: '',
                        titleEs: '',
                        amountMin: 10000,
                        amountMax: 50000,
                        amountDisplayFr: '10 000 € à 50 000 €',
                        amountDisplayEs: '10.000 € a 50.000 €',
                        currency: 'EUR',
                        funderFr: '',
                        funderEs: '',
                        eligibilityFr: '',
                        eligibilityEs: '',
                        availabilityFr: 'Ouvert',
                        availabilityEs: 'Abierto',
                        modalitiesFr: '',
                        modalitiesEs: '',
                        officialUrl: 'https://',
                        category: 'development',
                        active: true,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#ea580c] hover:bg-[#c2410c] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{lang === 'fr' ? 'Nouveau programme' : 'Nuevo programa'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {overview.programs.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1">
                          <span>
                            {p.currency} · {p.active ? 'ACTIF' : 'INACTIF'}
                          </span>
                          <span>{lang === 'fr' ? p.amountDisplayFr : p.amountDisplayEs}</span>
                        </div>
                        <h3 className="font-display font-bold text-slate-900">
                          {lang === 'fr' ? p.titleFr : p.titleEs}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                          {lang === 'fr' ? p.funderFr : p.funderEs}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setEditingProgram({ ...p })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#2e1065] bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{lang === 'fr' ? 'Modifier' : 'Editar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProgram(p.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'fr' ? 'Supprimer' : 'Eliminar'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: SHIPMENTS */}
            {activeTab === 'shipments' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 pr-4">Tracking</th>
                      <th className="py-3 pr-4">{lang === 'fr' ? 'Trajet' : 'Ruta'}</th>
                      <th className="py-3 pr-4">{lang === 'fr' ? 'Statut' : 'Estado'}</th>
                      <th className="py-3 pr-4">{lang === 'fr' ? 'Frais logistiques' : 'Tarifa logística'}</th>
                      <th className="py-3 text-right">{lang === 'fr' ? 'Action' : 'Acción'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.shipments.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#2e1065]">
                          {s.trackingNumber}
                          <div className="text-slate-400 font-normal">{s.applicationRef}</div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-mono">
                          {s.originCountry} → {s.destinationCountry}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-[#ea580c]">
                          {t.logistics.deliveryStatuses[s.deliveryStatus]}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs tabular-nums">
                          {s.serviceFeeEur.toFixed(2)} €
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setEditingShipment({ ...s })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{lang === 'fr' ? 'Mettre à jour' : 'Actualizar'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 5: CONTACTS & SITE SETTINGS */}
            {activeTab === 'contacts' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {lang === 'fr' ? 'Demandes de contact reçues' : 'Consultas de contacto recibidas'}
                  </h2>
                  <div className="space-y-3">
                    {overview.contacts.map((c) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-semibold text-slate-900">
                            {c.name} · <span className="font-normal text-slate-600">{c.email}</span>
                          </div>
                          <select
                            value={c.status}
                            onChange={(e) =>
                              handleContactStatus(c.id, e.target.value as ContactStatus)
                            }
                            className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded"
                          >
                            <option value="new">{lang === 'fr' ? 'Nouveau' : 'Nuevo'}</option>
                            <option value="in_progress">
                              {lang === 'fr' ? 'En cours' : 'En proceso'}
                            </option>
                            <option value="resolved">
                              {lang === 'fr' ? 'Traité' : 'Resuelto'}
                            </option>
                          </select>
                        </div>
                        <div className="text-xs font-semibold text-[#2e1065]">{c.subject}</div>
                        <p className="text-xs text-slate-700 leading-relaxed">{c.message}</p>
                        <div className="text-[11px] font-mono text-slate-400">
                          {c.countryCode} · {c.phone || '—'} ·{' '}
                          {new Date(c.createdAt).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {settingsDraft && (
                  <form
                    onSubmit={handleSaveSettings}
                    className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {lang === 'fr' ? 'Informations publiques du site' : 'Información pública del sitio'}
                    </h2>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Annonce officielle (FR)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsDraft.announcementFr}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, announcementFr: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Anuncio oficial (ES)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsDraft.announcementEs}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, announcementEs: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Téléphone / WhatsApp support
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.supportPhone}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        E-mail support
                      </label>
                      <input
                        type="email"
                        value={settingsDraft.supportEmail}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#2e1065] hover:bg-[#4c1d95] rounded-lg cursor-pointer"
                    >
                      {lang === 'fr' ? 'Enregistrer les informations' : 'Guardar información'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal: Edit Application */}
      {editingApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateApplication}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingApp.referenceCode} — {editingApp.firstName} {editingApp.lastName}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'fr' ? 'Statut du dossier' : 'Estado del expediente'}
              </label>
              <select
                value={editingApp.status}
                onChange={(e) =>
                  setEditingApp({ ...editingApp, status: e.target.value as ApplicationStatus })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                {APPLICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.tracking.statuses[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Note officielle (FR)
              </label>
              <textarea
                rows={2}
                value={editingApp.officerNoteFr}
                onChange={(e) => setEditingApp({ ...editingApp, officerNoteFr: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nota oficial (ES)
              </label>
              <textarea
                rows={2}
                value={editingApp.officerNoteEs}
                onChange={(e) => setEditingApp({ ...editingApp, officerNoteEs: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancelar'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-[#ea580c] rounded-lg cursor-pointer"
              >
                {lang === 'fr' ? 'Enregistrer' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Shipment */}
      {editingShipment && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateShipment}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingShipment.trackingNumber}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Départ</label>
                <select
                  value={editingShipment.originCountry}
                  onChange={(e) =>
                    setEditingShipment({ ...editingShipment, originCountry: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.nameFr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Destination</label>
                <select
                  value={editingShipment.destinationCountry}
                  onChange={(e) =>
                    setEditingShipment({ ...editingShipment, destinationCountry: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.nameFr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Statut de livraison
              </label>
              <select
                value={editingShipment.deliveryStatus}
                onChange={(e) =>
                  setEditingShipment({
                    ...editingShipment,
                    deliveryStatus: e.target.value as DeliveryStatus,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                {DELIVERY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.logistics.deliveryStatuses[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Informations transport
              </label>
              <input
                type="text"
                value={editingShipment.transportMode}
                onChange={(e) =>
                  setEditingShipment({ ...editingShipment, transportMode: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Livraison estimée
                </label>
                <input
                  type="text"
                  value={editingShipment.estimatedDelivery}
                  onChange={(e) =>
                    setEditingShipment({ ...editingShipment, estimatedDelivery: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Frais logistiques (€)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={editingShipment.serviceFeeEur}
                  onChange={(e) =>
                    setEditingShipment({
                      ...editingShipment,
                      serviceFeeEur: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingShipment(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancelar'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-[#ea580c] rounded-lg cursor-pointer"
              >
                {lang === 'fr' ? 'Enregistrer' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create/Edit Program */}
      {editingProgram && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProgram}
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-3 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingProgram.id
                ? lang === 'fr'
                  ? 'Modifier le programme'
                  : 'Editar programa'
                : lang === 'fr'
                  ? 'Créer un programme documenté'
                  : 'Crear programa documentado'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Titre (FR)"
                value={editingProgram.titleFr || ''}
                onChange={(e) => setEditingProgram({ ...editingProgram, titleFr: e.target.value })}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Título (ES)"
                value={editingProgram.titleEs || ''}
                onChange={(e) => setEditingProgram({ ...editingProgram, titleEs: e.target.value })}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Montant affiché (FR)"
                value={editingProgram.amountDisplayFr || ''}
                onChange={(e) =>
                  setEditingProgram({ ...editingProgram, amountDisplayFr: e.target.value })
                }
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Monto mostrado (ES)"
                value={editingProgram.amountDisplayEs || ''}
                onChange={(e) =>
                  setEditingProgram({ ...editingProgram, amountDisplayEs: e.target.value })
                }
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
              <select
                value={editingProgram.currency || 'EUR'}
                onChange={(e) =>
                  setEditingProgram({
                    ...editingProgram,
                    currency: e.target.value as 'EUR' | 'USD',
                  })
                }
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
              </select>
              <select
                value={editingProgram.category || 'development'}
                onChange={(e) =>
                  setEditingProgram({
                    ...editingProgram,
                    category: e.target.value as AidProgram['category'],
                  })
                }
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              >
                <option value="micro_pme">Micro & PME</option>
                <option value="development">Développement</option>
                <option value="institutional">Institutionnel</option>
              </select>
              <input
                type="text"
                required
                placeholder="Organisme financeur (FR)"
                value={editingProgram.funderFr || ''}
                onChange={(e) => setEditingProgram({ ...editingProgram, funderFr: e.target.value })}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Organismo financiador (ES)"
                value={editingProgram.funderEs || ''}
                onChange={(e) => setEditingProgram({ ...editingProgram, funderEs: e.target.value })}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <textarea
              rows={2}
              required
              placeholder="Conditions d'éligibilité (FR)"
              value={editingProgram.eligibilityFr || ''}
              onChange={(e) =>
                setEditingProgram({ ...editingProgram, eligibilityFr: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
            />
            <textarea
              rows={2}
              required
              placeholder="Condiciones de elegibilidad (ES)"
              value={editingProgram.eligibilityEs || ''}
              onChange={(e) =>
                setEditingProgram({ ...editingProgram, eligibilityEs: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
            />
            <input
              type="url"
              required
              placeholder="https://..."
              value={editingProgram.officialUrl || ''}
              onChange={(e) =>
                setEditingProgram({ ...editingProgram, officialUrl: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
            />

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={editingProgram.active !== false}
                onChange={(e) =>
                  setEditingProgram({ ...editingProgram, active: e.target.checked })
                }
              />
              <span>{lang === 'fr' ? 'Programme actif sur le site public' : 'Programa activo en el sitio público'}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProgram(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancelar'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-[#ea580c] rounded-lg cursor-pointer"
              >
                {lang === 'fr' ? 'Enregistrer' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
