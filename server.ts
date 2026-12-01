import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { db, getTransportFeeForAmount } from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const ALLOWED_APPLICATION_STATUSES = [
  'Candidature reçue',
  "Dossier en cours d'examen",
  'Informations complémentaires nécessaires',
  'Candidature approuvée',
  'Candidature refusée',
] as const;

const ALLOWED_DELIVERY_STATUSES = [
  'En préparation',
  'En transit international',
  'Dédouanement en cours',
  'En livraison locale',
  'Livré',
] as const;

const ALLOWED_CONTACT_STATUSES = ['new', 'in_progress', 'resolved'] as const;

const ALLOWED_COUNTRIES = new Set([
  'BR', 'AR', 'MX', 'CO', 'CL', 'PE', 'VE', 'UY', 'PY', 'BO', 'EC', 'GY',
  'SR', 'PA', 'CR', 'NI', 'HN', 'SV', 'GT', 'BZ', 'CU', 'DO', 'HT', 'ES',
]);

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function isValidPhone(phone: string): boolean {
  return /^[+\d\s().-]{7,28}$/.test(phone);
}

function signToken(payload: { role: 'admin'; exp: number; nonce: string }): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    if (parsed.role !== 'admin' || typeof parsed.exp !== 'number') return false;
    return parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifySecretEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

function mapProgramRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    titleFr: String(row.title_fr),
    titleEs: String(row.title_es),
    amountMin: Number(row.amount_min),
    amountMax: Number(row.amount_max),
    amountDisplayFr: String(row.amount_display_fr),
    amountDisplayEs: String(row.amount_display_es),
    currency: String(row.currency) as 'EUR' | 'USD',
    funderFr: String(row.funder_fr),
    funderEs: String(row.funder_es),
    eligibilityFr: String(row.eligibility_fr),
    eligibilityEs: String(row.eligibility_es),
    availabilityFr: String(row.availability_fr),
    availabilityEs: String(row.availability_es),
    modalitiesFr: String(row.modalities_fr),
    modalitiesEs: String(row.modalities_es),
    officialUrl: String(row.official_url),
    category: String(row.category) as 'micro_pme' | 'development' | 'institutional',
    active: Boolean(row.active),
    sortOrder: Number(row.sort_order),
    updatedAt: String(row.updated_at),
  };
}

function mapApplicationRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    referenceCode: String(row.reference_code),
    trackingNumber: String(row.tracking_number),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    countryCode: String(row.country_code),
    email: String(row.email),
    profession: String(row.profession),
    phone: String(row.phone),
    programId: Number(row.program_id),
    programTitle: String(row.program_title),
    consentAccepted: Boolean(row.consent_accepted),
    status: String(row.status),
    officerNoteFr: String(row.officer_note_fr || ''),
    officerNoteEs: String(row.officer_note_es || ''),
    additionalInfoSubmitted: String(row.additional_info_submitted || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapShipmentRow(row: Record<string, unknown>) {
  let checkpoints: unknown[] = [];
  try {
    checkpoints = JSON.parse(String(row.checkpoints_json || '[]'));
  } catch {
    checkpoints = [];
  }
  return {
    id: Number(row.id),
    trackingNumber: String(row.tracking_number),
    applicationRef: String(row.application_ref),
    originCountry: String(row.origin_country),
    destinationCountry: String(row.destination_country),
    deliveryStatus: String(row.delivery_status),
    transportMode: String(row.transport_mode),
    carrierCode: String(row.carrier_code),
    weightKg: Number(row.weight_kg),
    serviceFeeEur: Number(row.service_fee_eur),
    serviceFeeJustificationFr: String(row.service_fee_justification_fr),
    serviceFeeJustificationEs: String(row.service_fee_justification_es),
    estimatedDelivery: String(row.estimated_delivery),
    checkpoints,
    updatedAt: String(row.updated_at),
  };
}

function getSettingsObject() {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    announcementFr: map.announcementFr || '',
    announcementEs: map.announcementEs || '',
    supportPhone: map.supportPhone || '+573159507623',
    supportEmail: map.supportEmail || 'garcialo4000@gmail.com',
    logisticsFeePolicyFr: map.logisticsFeePolicyFr || '',
    logisticsFeePolicyEs: map.logisticsFeePolicyEs || '',
  };
}

function generateCodes(): { referenceCode: string; trackingNumber: string } {
  const digits = String(crypto.randomInt(100000, 999999));
  return {
    referenceCode: `GAE-2026-${digits}`,
    trackingNumber: `LOG-GAE-${digits}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/public/bootstrap', (_req, res) => {
    const programRows = db
      .prepare('SELECT * FROM programs WHERE active = 1 ORDER BY sort_order ASC, id ASC')
      .all() as Record<string, unknown>[];
    const totalApps = (db.prepare('SELECT COUNT(*) as c FROM applications').get() as { c: number }).c;
    const totalShipments = (db.prepare('SELECT COUNT(*) as c FROM shipments').get() as { c: number }).c;
    res.json({
      programs: programRows.map(mapProgramRow),
      settings: getSettingsObject(),
      stats: {
        totalPrograms: programRows.length,
        totalCountries: ALLOWED_COUNTRIES.size,
        totalApplications: totalApps,
        activeShipments: totalShipments,
      },
    });
  });

  app.post('/api/applications', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const firstName = cleanString(body.firstName, 80);
    const lastName = cleanString(body.lastName, 80);
    const countryCode = cleanString(body.countryCode, 4).toUpperCase();
    const email = cleanString(body.email, 160).toLowerCase();
    const profession = cleanString(body.profession, 120);
    const phone = cleanString(body.phone, 32);
    const programId = Number(body.programId);
    const consentAccepted = body.consentAccepted === true;

    if (!firstName || !lastName || !profession) {
      res.status(400).json({ error: 'Missing required personal details' });
      return;
    }
    if (!ALLOWED_COUNTRIES.has(countryCode)) {
      res.status(400).json({ error: 'Unsupported country code' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }
    if (!Number.isInteger(programId) || programId <= 0) {
      res.status(400).json({ error: 'Invalid aid program' });
      return;
    }
    if (!consentAccepted) {
      res.status(400).json({ error: 'Consent is required' });
      return;
    }

    const programRow = db
      .prepare('SELECT id, title_fr, amount_min, amount_display_fr, amount_display_es FROM programs WHERE id = ? AND active = 1')
      .get(programId) as
      | {
          id: number;
          title_fr: string;
          amount_min: number;
          amount_display_fr: string;
          amount_display_es: string;
        }
      | undefined;

    if (!programRow) {
      res.status(404).json({ error: 'Selected program not found' });
      return;
    }

    const transportFeeEur = getTransportFeeForAmount(programRow.amount_min);

    const now = new Date().toISOString();
    let codes = generateCodes();
    for (let i = 0; i < 5; i++) {
      const exists = db
        .prepare('SELECT 1 FROM applications WHERE reference_code = ? OR tracking_number = ?')
        .get(codes.referenceCode, codes.trackingNumber);
      if (!exists) break;
      codes = generateCodes();
    }

    const estimatedDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const initialCheckpoints = [
      {
        location: 'Plateforme Centrale — Madrid / Panama',
        statusFr: 'Dossier enregistré et numéro de suivi logistique réservé',
        statusEs: 'Expediente registrado y número de seguimiento logístico reservado',
        timestamp: now.slice(0, 16).replace('T', ' ') + ' UTC',
        completed: true,
      },
      {
        location: `Destination (${countryCode})`,
        statusFr: 'En attente de validation du comité d’examen avant expédition physique',
        statusEs: 'En espera de validación del comité antes del envío físico',
        timestamp: `Estimé ${estimatedDate}`,
        completed: false,
      },
    ];

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO applications (
          reference_code, tracking_number, first_name, last_name, country_code,
          email, profession, phone, program_id, program_title, consent_accepted,
          status, officer_note_fr, officer_note_es, additional_info_submitted, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        codes.referenceCode,
        codes.trackingNumber,
        firstName,
        lastName,
        countryCode,
        email,
        profession,
        phone,
        programRow.id,
        programRow.title_fr,
        1,
        'Candidature reçue',
        'Votre candidature a bien été enregistrée. Elle sera examinée par un chargé de programme sous 48 heures ouvrées.',
        'Su solicitud ha sido registrada correctamente. Será revisada por un gestor de programas en un plazo de 48 horas hábiles.',
        '',
        now,
        now,
      );

      db.prepare(`
        INSERT INTO shipments (
          tracking_number, application_ref, origin_country, destination_country,
          delivery_status, transport_mode, carrier_code, weight_kg, service_fee_eur,
          service_fee_justification_fr, service_fee_justification_es, estimated_delivery,
          checkpoints_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        codes.trackingNumber,
        codes.referenceCode,
        'ES',
        countryCode,
        'En préparation',
        'Fret aérien certifié (pré-attribution)',
        `GAE-EXP-${codes.trackingNumber.slice(-4)}`,
        1.5,
        transportFeeEur,
        `Frais de transport physique assuré (${programRow.amount_display_fr} : ${transportFeeEur} €) — Aucun frais exigé pour débloquer l’aide financière.`,
        `Tarifa de transporte físico asegurado (${programRow.amount_display_es}: ${transportFeeEur} €) — Sin pago exigido para liberar la ayuda financiera.`,
        estimatedDate,
        JSON.stringify(initialCheckpoints),
        now,
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({
      referenceCode: codes.referenceCode,
      trackingNumber: codes.trackingNumber,
      status: 'Candidature reçue',
      createdAt: now,
    });
  });

  app.get('/api/applications/track', (req, res) => {
    const ref = cleanString(req.query.ref, 40).toUpperCase();
    const email = cleanString(req.query.email, 160).toLowerCase();

    if (!ref || !email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Reference code and valid email are required' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM applications WHERE reference_code = ? AND lower(email) = ?')
      .get(ref, email) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Application not found for this reference and email' });
      return;
    }

    res.json({ application: mapApplicationRow(row) });
  });

  app.post('/api/applications/complement', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const ref = cleanString(body.referenceCode, 40).toUpperCase();
    const email = cleanString(body.email, 160).toLowerCase();
    const details = cleanString(body.details, 1200);

    if (!ref || !email || !details) {
      res.status(400).json({ error: 'Reference code, email, and complementary details are required' });
      return;
    }

    const existing = db
      .prepare('SELECT id, status FROM applications WHERE reference_code = ? AND lower(email) = ?')
      .get(ref, email) as { id: number; status: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const now = new Date().toISOString();
    const nextStatus =
      existing.status === 'Informations complémentaires nécessaires'
        ? "Dossier en cours d'examen"
        : existing.status;

    db.prepare(`
      UPDATE applications
      SET additional_info_submitted = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(details, nextStatus, now, existing.id);

    const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(existing.id) as Record<string, unknown>;
    res.json({ application: mapApplicationRow(updated) });
  });

  app.get('/api/shipments/:trackingNumber', (req, res) => {
    const tracking = cleanString(req.params.trackingNumber, 40).toUpperCase();
    if (!tracking) {
      res.status(400).json({ error: 'Tracking number required' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM shipments WHERE tracking_number = ?')
      .get(tracking) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Shipment not found' });
      return;
    }

    res.json({ shipment: mapShipmentRow(row) });
  });

  app.post('/api/contacts', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = cleanString(body.name, 100);
    const email = cleanString(body.email, 160).toLowerCase();
    const countryCode = cleanString(body.countryCode, 4).toUpperCase();
    const phone = cleanString(body.phone, 32);
    const subject = cleanString(body.subject, 160);
    const message = cleanString(body.message, 1500);

    if (!name || !isValidEmail(email) || !ALLOWED_COUNTRIES.has(countryCode) || !subject || !message) {
      res.status(400).json({ error: 'Invalid contact payload' });
      return;
    }
    if (phone && !isValidPhone(phone)) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        INSERT INTO contacts (name, email, country_code, phone, subject, message, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
      `)
      .run(name, email, countryCode, phone, subject, message, now);

    res.status(201).json({ id: Number(info.lastInsertRowid), createdAt: now });
  });

  // --- Admin Auth Endpoints ---
  app.get('/api/admin/auth-status', (_req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const row = db.prepare('SELECT claimed_at FROM admin_auth WHERE id = 1').get() as
      | { claimed_at: string }
      | undefined;
    res.json({
      hasEnvPasscode: envPass.length > 0,
      needsSetup: envPass.length === 0 && !row,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPass.length > 0) {
      res.status(409).json({ error: 'Admin passcode is managed via environment configuration' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters' });
      return;
    }

    const existing = db.prepare('SELECT id FROM admin_auth WHERE id = 1').get();
    if (existing) {
      res.status(409).json({ error: 'Admin account already claimed' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    try {
      db.prepare('INSERT INTO admin_auth (id, password_hash, salt, claimed_at) VALUES (1, ?, ?, ?)').run(
        hash,
        salt,
        now,
      );
    } catch {
      res.status(409).json({ error: 'Admin account already claimed' });
      return;
    }

    const token = signToken({
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required' });
      return;
    }

    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    let authenticated = false;

    if (envPass.length > 0) {
      authenticated = verifySecretEqual(password, envPass);
    } else {
      const row = db.prepare('SELECT password_hash, salt FROM admin_auth WHERE id = 1').get() as
        | { password_hash: string; salt: string }
        | undefined;
      if (!row) {
        res.status(409).json({ error: 'Admin account not yet configured' });
        return;
      }
      const { hash } = hashPassword(password, row.salt);
      authenticated = crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(row.password_hash, 'hex'));
    }

    if (!authenticated) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = signToken({
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    });
    res.json({ token });
  });

  // --- Protected Admin Endpoints ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const apps = (db.prepare('SELECT * FROM applications ORDER BY id DESC').all() as Record<string, unknown>[]).map(
      mapApplicationRow,
    );
    const programs = (
      db.prepare('SELECT * FROM programs ORDER BY sort_order ASC, id ASC').all() as Record<string, unknown>[]
    ).map(mapProgramRow);
    const shipments = (
      db.prepare('SELECT * FROM shipments ORDER BY id DESC').all() as Record<string, unknown>[]
    ).map(mapShipmentRow);
    const contacts = (
      db.prepare('SELECT * FROM contacts ORDER BY id DESC').all() as Record<string, unknown>[]
    ).map((row) => ({
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      countryCode: String(row.country_code),
      phone: String(row.phone),
      subject: String(row.subject),
      message: String(row.message),
      status: String(row.status),
      createdAt: String(row.created_at),
    }));

    const byStatus: Record<string, number> = {
      'Candidature reçue': 0,
      "Dossier en cours d'examen": 0,
      'Informations complémentaires nécessaires': 0,
      'Candidature approuvée': 0,
      'Candidature refusée': 0,
    };
    const countryMap = new Map<string, number>();

    for (const a of apps) {
      if (a.status in byStatus) byStatus[a.status] += 1;
      countryMap.set(a.countryCode, (countryMap.get(a.countryCode) || 0) + 1);
    }

    const byCountry = Array.from(countryMap.entries())
      .map(([countryCode, count]) => ({ countryCode, count }))
      .sort((a, b) => b.count - a.count);

    res.json({
      stats: {
        totalApplications: apps.length,
        byStatus,
        byCountry,
        totalPrograms: programs.length,
        activePrograms: programs.filter((p) => p.active).length,
        totalShipments: shipments.length,
        totalContacts: contacts.length,
        openContacts: contacts.filter((c) => c.status !== 'resolved').length,
      },
      applications: apps,
      programs,
      shipments,
      contacts,
      settings: getSettingsObject(),
    });
  });

  app.patch('/api/admin/applications/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid application ID' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const status = cleanString(body.status, 80);
    const officerNoteFr = cleanString(body.officerNoteFr, 800);
    const officerNoteEs = cleanString(body.officerNoteEs, 800);

    if (!ALLOWED_APPLICATION_STATUSES.includes(status as (typeof ALLOWED_APPLICATION_STATUSES)[number])) {
      res.status(400).json({ error: 'Invalid status value' });
      return;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        UPDATE applications
        SET status = ?, officer_note_fr = ?, officer_note_es = ?, updated_at = ?
        WHERE id = ?
      `)
      .run(status, officerNoteFr, officerNoteEs, now, id);

    if (info.changes === 0) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ application: mapApplicationRow(updated) });
  });

  app.patch('/api/admin/shipments/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid shipment ID' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const deliveryStatus = cleanString(body.deliveryStatus, 60);
    const originCountry = cleanString(body.originCountry, 4).toUpperCase();
    const destinationCountry = cleanString(body.destinationCountry, 4).toUpperCase();
    const transportMode = cleanString(body.transportMode, 160);
    const estimatedDelivery = cleanString(body.estimatedDelivery, 30);
    const serviceFeeEur = Number(body.serviceFeeEur ?? 0);
    const serviceFeeJustificationFr = cleanString(body.serviceFeeJustificationFr, 500);
    const serviceFeeJustificationEs = cleanString(body.serviceFeeJustificationEs, 500);

    if (!ALLOWED_DELIVERY_STATUSES.includes(deliveryStatus as (typeof ALLOWED_DELIVERY_STATUSES)[number])) {
      res.status(400).json({ error: 'Invalid delivery status' });
      return;
    }
    if (!ALLOWED_COUNTRIES.has(originCountry) || !ALLOWED_COUNTRIES.has(destinationCountry)) {
      res.status(400).json({ error: 'Invalid country code' });
      return;
    }
    if (!Number.isFinite(serviceFeeEur) || serviceFeeEur < 0 || serviceFeeEur > 5000) {
      res.status(400).json({ error: 'Invalid service fee' });
      return;
    }

    const existing = db.prepare('SELECT checkpoints_json FROM shipments WHERE id = ?').get(id) as
      | { checkpoints_json: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Shipment not found' });
      return;
    }

    let checkpoints = JSON.parse(existing.checkpoints_json || '[]') as Array<Record<string, unknown>>;
    if (Array.isArray(body.checkpoints)) {
      checkpoints = body.checkpoints.slice(0, 10).map((cp) => {
        const c = (cp || {}) as Record<string, unknown>;
        return {
          location: cleanString(c.location, 120),
          statusFr: cleanString(c.statusFr, 200),
          statusEs: cleanString(c.statusEs, 200),
          timestamp: cleanString(c.timestamp, 60),
          completed: Boolean(c.completed),
        };
      });
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE shipments
      SET delivery_status = ?, origin_country = ?, destination_country = ?,
          transport_mode = ?, estimated_delivery = ?, service_fee_eur = ?,
          service_fee_justification_fr = ?, service_fee_justification_es = ?,
          checkpoints_json = ?, updated_at = ?
      WHERE id = ?
    `).run(
      deliveryStatus,
      originCountry,
      destinationCountry,
      transportMode,
      estimatedDelivery,
      serviceFeeEur,
      serviceFeeJustificationFr,
      serviceFeeJustificationEs,
      JSON.stringify(checkpoints),
      now,
      id,
    );

    const updated = db.prepare('SELECT * FROM shipments WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ shipment: mapShipmentRow(updated) });
  });

  app.post('/api/admin/programs', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const titleFr = cleanString(body.titleFr, 180);
    const titleEs = cleanString(body.titleEs, 180);
    const amountMin = Number(body.amountMin);
    const amountMax = Number(body.amountMax);
    const amountDisplayFr = cleanString(body.amountDisplayFr, 80);
    const amountDisplayEs = cleanString(body.amountDisplayEs, 80);
    const currency = body.currency === 'EUR' ? 'EUR' : body.currency === 'USD' ? 'USD' : null;
    const funderFr = cleanString(body.funderFr, 200);
    const funderEs = cleanString(body.funderEs, 200);
    const eligibilityFr = cleanString(body.eligibilityFr, 600);
    const eligibilityEs = cleanString(body.eligibilityEs, 600);
    const availabilityFr = cleanString(body.availabilityFr, 180);
    const availabilityEs = cleanString(body.availabilityEs, 180);
    const modalitiesFr = cleanString(body.modalitiesFr, 600);
    const modalitiesEs = cleanString(body.modalitiesEs, 600);
    const officialUrl = cleanString(body.officialUrl, 300);
    const category =
      body.category === 'micro_pme' || body.category === 'development' || body.category === 'institutional'
        ? body.category
        : 'development';
    const active = body.active !== false ? 1 : 0;

    if (
      !titleFr ||
      !titleEs ||
      !currency ||
      !funderFr ||
      !funderEs ||
      !eligibilityFr ||
      !eligibilityEs ||
      !isSafeHttpUrl(officialUrl) ||
      !Number.isFinite(amountMin) ||
      !Number.isFinite(amountMax)
    ) {
      res.status(400).json({ error: 'Invalid program fields or URL' });
      return;
    }

    const slug = `${titleFr
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48)}-${crypto.randomInt(100, 999)}`;
    const now = new Date().toISOString();

    const info = db
      .prepare(`
        INSERT INTO programs (
          slug, title_fr, title_es, amount_min, amount_max,
          amount_display_fr, amount_display_es, currency,
          funder_fr, funder_es, eligibility_fr, eligibility_es,
          availability_fr, availability_es, modalities_fr, modalities_es,
          official_url, category, active, sort_order, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 50, ?)
      `)
      .run(
        slug,
        titleFr,
        titleEs,
        amountMin,
        amountMax,
        amountDisplayFr || `${amountMin} - ${amountMax} ${currency}`,
        amountDisplayEs || `${amountMin} - ${amountMax} ${currency}`,
        currency,
        funderFr,
        funderEs,
        eligibilityFr,
        eligibilityEs,
        availabilityFr || 'Ouvert',
        availabilityEs || 'Abierto',
        modalitiesFr || 'Candidature officielle en ligne',
        modalitiesEs || 'Postulación oficial en línea',
        officialUrl,
        category,
        active,
        now,
      );

    const created = db
      .prepare('SELECT * FROM programs WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ program: mapProgramRow(created) });
  });

  app.put('/api/admin/programs/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid program ID' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const titleFr = cleanString(body.titleFr, 180);
    const titleEs = cleanString(body.titleEs, 180);
    const amountMin = Number(body.amountMin);
    const amountMax = Number(body.amountMax);
    const amountDisplayFr = cleanString(body.amountDisplayFr, 80);
    const amountDisplayEs = cleanString(body.amountDisplayEs, 80);
    const currency = body.currency === 'EUR' ? 'EUR' : body.currency === 'USD' ? 'USD' : null;
    const funderFr = cleanString(body.funderFr, 200);
    const funderEs = cleanString(body.funderEs, 200);
    const eligibilityFr = cleanString(body.eligibilityFr, 600);
    const eligibilityEs = cleanString(body.eligibilityEs, 600);
    const availabilityFr = cleanString(body.availabilityFr, 180);
    const availabilityEs = cleanString(body.availabilityEs, 180);
    const modalitiesFr = cleanString(body.modalitiesFr, 600);
    const modalitiesEs = cleanString(body.modalitiesEs, 600);
    const officialUrl = cleanString(body.officialUrl, 300);
    const category =
      body.category === 'micro_pme' || body.category === 'development' || body.category === 'institutional'
        ? body.category
        : 'development';
    const active = body.active === true ? 1 : 0;

    if (
      !titleFr ||
      !titleEs ||
      !currency ||
      !funderFr ||
      !funderEs ||
      !eligibilityFr ||
      !eligibilityEs ||
      !isSafeHttpUrl(officialUrl) ||
      !Number.isFinite(amountMin) ||
      !Number.isFinite(amountMax)
    ) {
      res.status(400).json({ error: 'Invalid program fields' });
      return;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        UPDATE programs
        SET title_fr = ?, title_es = ?, amount_min = ?, amount_max = ?,
            amount_display_fr = ?, amount_display_es = ?, currency = ?,
            funder_fr = ?, funder_es = ?, eligibility_fr = ?, eligibility_es = ?,
            availability_fr = ?, availability_es = ?, modalities_fr = ?, modalities_es = ?,
            official_url = ?, category = ?, active = ?, updated_at = ?
        WHERE id = ?
      `)
      .run(
        titleFr,
        titleEs,
        amountMin,
        amountMax,
        amountDisplayFr,
        amountDisplayEs,
        currency,
        funderFr,
        funderEs,
        eligibilityFr,
        eligibilityEs,
        availabilityFr,
        availabilityEs,
        modalitiesFr,
        modalitiesEs,
        officialUrl,
        category,
        active,
        now,
        id,
      );

    if (info.changes === 0) {
      res.status(404).json({ error: 'Program not found' });
      return;
    }

    const updated = db.prepare('SELECT * FROM programs WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ program: mapProgramRow(updated) });
  });

  app.delete('/api/admin/programs/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid program ID' });
      return;
    }
    const info = db.prepare('DELETE FROM programs WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Program not found' });
      return;
    }
    res.json({ deleted: true });
  });

  app.patch('/api/admin/contacts/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status = cleanString((req.body || {}).status, 30);
    if (!Number.isInteger(id) || id <= 0 || !ALLOWED_CONTACT_STATUSES.includes(status as (typeof ALLOWED_CONTACT_STATUSES)[number])) {
      res.status(400).json({ error: 'Invalid contact update' });
      return;
    }
    const info = db.prepare('UPDATE contacts SET status = ? WHERE id = ?').run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }
    res.json({ updated: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const allowedKeys = [
      'announcementFr',
      'announcementEs',
      'supportPhone',
      'supportEmail',
      'logisticsFeePolicyFr',
      'logisticsFeePolicyEs',
    ];
    const upsert = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    for (const k of allowedKeys) {
      if (typeof body[k] === 'string') {
        upsert.run(k, cleanString(body[k], 600));
      }
    }
    res.json({ settings: getSettingsObject() });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GLOBAL AID EXPRESS server running on port ${PORT}`);
  });
}

startServer();
