import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'global_aid_express.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS programs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title_fr TEXT NOT NULL,
    title_es TEXT NOT NULL,
    amount_min REAL NOT NULL,
    amount_max REAL NOT NULL,
    amount_display_fr TEXT NOT NULL,
    amount_display_es TEXT NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('EUR', 'USD')),
    funder_fr TEXT NOT NULL,
    funder_es TEXT NOT NULL,
    eligibility_fr TEXT NOT NULL,
    eligibility_es TEXT NOT NULL,
    availability_fr TEXT NOT NULL,
    availability_es TEXT NOT NULL,
    modalities_fr TEXT NOT NULL,
    modalities_es TEXT NOT NULL,
    official_url TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('micro_pme', 'development', 'institutional')),
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_code TEXT UNIQUE NOT NULL,
    tracking_number TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    country_code TEXT NOT NULL,
    email TEXT NOT NULL,
    profession TEXT NOT NULL,
    phone TEXT NOT NULL,
    program_id INTEGER NOT NULL,
    program_title TEXT NOT NULL,
    consent_accepted INTEGER NOT NULL,
    status TEXT NOT NULL,
    officer_note_fr TEXT NOT NULL DEFAULT '',
    officer_note_es TEXT NOT NULL DEFAULT '',
    additional_info_submitted TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tracking_number TEXT UNIQUE NOT NULL,
    application_ref TEXT NOT NULL,
    origin_country TEXT NOT NULL,
    destination_country TEXT NOT NULL,
    delivery_status TEXT NOT NULL,
    transport_mode TEXT NOT NULL,
    carrier_code TEXT NOT NULL,
    weight_kg REAL NOT NULL,
    service_fee_eur REAL NOT NULL DEFAULT 0,
    service_fee_justification_fr TEXT NOT NULL,
    service_fee_justification_es TEXT NOT NULL,
    estimated_delivery TEXT NOT NULL,
    checkpoints_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    country_code TEXT NOT NULL,
    phone TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    claimed_at TEXT NOT NULL
  );
`);

export function getTransportFeeForAmount(amountEur: number): number {
  if (amountEur >= 50000) return 200;
  if (amountEur >= 40000) return 187;
  if (amountEur >= 30000) return 180;
  if (amountEur >= 20000) return 140;
  return 120;
}

export function seedDatabase(): void {
  const now = new Date().toISOString();

  // Migrate legacy >50k seeded catalog to the 10 000 € - 50 000 € tiers if present
  const hasLegacyPrograms = db
    .prepare("SELECT 1 FROM programs WHERE slug IN ('eu-celac-global-gateway', 'world-bank-lac-portfolio')")
    .get();

  if (hasLegacyPrograms) {
    db.exec('DELETE FROM programs;');
  }

  const programCount = (db.prepare('SELECT COUNT(*) as count FROM programs').get() as { count: number }).count;
  if (programCount === 0) {
    const insertProgram = db.prepare(`
      INSERT INTO programs (
        slug, title_fr, title_es, amount_min, amount_max,
        amount_display_fr, amount_display_es, currency,
        funder_fr, funder_es, eligibility_fr, eligibility_es,
        availability_fr, availability_es, modalities_fr, modalities_es,
        official_url, category, active, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const documentedPrograms = [
      [
        'kit-digital-autonomos-10k',
        'Programme Kit Digital & Micro-Entreprises — Palier 10 000 €',
        'Programa Kit Digital y Microempresas — Tramo 10.000 €',
        10000,
        10000,
        '10 000 €',
        '10.000 €',
        'EUR',
        'Red.es / Ministère de la Transformation Numérique (NextGenerationEU)',
        'Red.es / Ministerio para la Transformación Digital (NextGenerationEU)',
        'Travailleurs indépendants, artisans et micro-entreprises (0 à 9 salariés) en Espagne ou en partenariat commercial UE–Amérique latine.',
        'Trabajadores autónomos, artesanos y microempresas (0 a 9 empleados) en España o en alianza comercial UE–América Latina.',
        'Ouvert — Guichet continu · Transport assuré : 120 €',
        'Abierto — Ventanilla continua · Transporte asegurado: 120 €',
        'Dépôt officiel en ligne avec vérification administrative. Envoi physique du kit documentaire certifié et matériel (frais de transport : 120 €).',
        'Solicitud oficial en línea con verificación administrativa. Envío físico del kit documental certificado y equipamiento (tarifa de transporte: 120 €).',
        'https://www.acelerapyme.gob.es/',
        'micro_pme',
        1,
        1,
        now,
      ],
      [
        'iberpyme-modernizacion-20k',
        'Fonds IBERPYME Modernisation Productive — Palier 20 000 €',
        'Fondo IBERPYME Modernización Productiva — Tramo 20.000 €',
        20000,
        20000,
        '20 000 €',
        '20.000 €',
        'EUR',
        'Réseau Ibéro-Américain IBERPYME & Chambres de Commerce (SEGIB)',
        'Red Iberoamericana IBERPYME y Cámaras de Comercio (SEGIB)',
        'PME de 3 à 49 salariés implantées en Espagne ou en Amérique latine souhaitant acquérir des équipements ou certifier leur activité.',
        'PyMEs de 3 a 49 empleados establecidas en España o América Latina para adquisición de equipamiento o certificación operativa.',
        'Ouvert — Sessions mensuelles · Transport assuré : 140 €',
        'Abierto — Convocatoria mensual · Transporte asegurado: 140 €',
        'Inscription via le dossier d’éligibilité avec justificatif d’activité. Expédition sécurisée des contrats et équipements (frais de transport : 140 €).',
        'Registro mediante expediente de elegibilidad con respaldo de actividad. Envío seguro de contratos y equipos (tarifa de transporte: 140 €).',
        'https://www.segib.org/',
        'micro_pme',
        1,
        2,
        now,
      ],
      [
        'aecid-padf-cooperativas-30k',
        'Appui Coopératives & Résilience Sociale (AECID / PADF) — Palier 30 000 €',
        'Apoyo a Cooperativas y Resiliencia Social (AECID / PADF) — Tramo 30.000 €',
        30000,
        30000,
        '30 000 €',
        '30.000 €',
        'EUR',
        'AECID (Coopération Espagnole) & Pan American Development Foundation (PADF)',
        'AECID (Cooperación Española) y Fundación Panamericana para el Desarrollo (PADF)',
        'Coopératives agricoles, associations de femmes entrepreneures et projets communautaires dans les 24 pays éligibles.',
        'Cooperativas agrícolas, asociaciones de mujeres emprendedoras y proyectos comunitarios en los 24 países elegibles.',
        'Cycles régionaux actifs · Transport assuré : 180 €',
        'Ciclos regionales activos · Transporte asegurado: 180 €',
        'Dépôt d’une note technique et budgétaire vérifiée. Acheminement international du colis scellé et du dossier notarié (frais de transport : 180 €).',
        'Presentación de nota técnica y presupuesto verificado. Envío internacional del paquete sellado y expediente notariado (tarifa de transporte: 180 €).',
        'https://www.aecid.es/',
        'development',
        1,
        3,
        now,
      ],
      [
        'euroclima-transition-40k',
        'Programme Transition Écologique & Énergie Propre — Palier 40 000 €',
        'Programa Transición Ecológica y Energía Limpia — Tramo 40.000 €',
        40000,
        40000,
        '40 000 €',
        '40.000 €',
        'EUR',
        'EUROCLIMA+ — Coopération Union Européenne & Amérique Latine',
        'EUROCLIMA+ — Cooperación Unión Europea y América Latina',
        'Porteurs de projets environnementaux, agroécologie, efficacité hydrique et équipements solaires en Amérique latine, Caraïbes et Espagne.',
        'Impulsores de proyectos ambientales, agroecología, eficiencia hídrica y equipamiento solar en América Latina, el Caribe y España.',
        'Ouvert toute l’année · Transport assuré : 187 €',
        'Abierto todo el año · Transporte asegurado: 187 €',
        'Évaluation technique et environnementale du dossier. Livraison internationale sécurisée du matériel de mesure et actes officiels (frais de transport : 187 €).',
        'Evaluación técnica y ambiental del expediente. Entrega internacional asegurada de instrumentos y actas oficiales (tarifa de transporte: 187 €).',
        'https://www.euroclima.org/',
        'development',
        1,
        4,
        now,
      ],
      [
        'caf-bid-expansion-50k',
        'Fonds d’Expansion PME & Innovation (CAF / BID Lab) — 50 000 € et au-delà',
        'Fondo de Expansión PyME e Innovación (CAF / BID Lab) — 50.000 € y más',
        50000,
        50000,
        '50 000 € et au-delà',
        '50.000 € y más',
        'EUR',
        'CAF & BID Lab — Partenariat Développement Productif Ibéro-Américain',
        'CAF y BID Lab — Alianza Desarrollo Productivo Iberoamericano',
        'PME structurées, startups à impact et consortiums exportateurs établis en Amérique latine, aux Caraïbes ou en Espagne (dotations dès 50 000 € et au-delà selon envergure).',
        'PyMEs consolidadas, startups de impacto y consorcios exportadores de América Latina, el Caribe o España (desde 50.000 € en adelante según proyecto).',
        'Ouvert — Instruction prioritaire · Transport assuré : 200 €',
        'Abierto — Evaluación prioritaria · Transporte asegurado: 200 €',
        'Instruction directe avec plan d’investissement et conformité légale. Fret aérien express assuré des colis certifiés et équipements (frais de transport : 200 €).',
        'Evaluación directa con plan de inversión y cumplimiento legal. Carga aérea exprés asegurada de paquetes certificados y equipos (tarifa de transporte: 200 €).',
        'https://bidlab.org/',
        'institutional',
        1,
        5,
        now,
      ],
    ];

    for (const row of documentedPrograms) {
      insertProgram.run(...row);
    }
  }

  const defaultAnnouncementFr =
    'Initiative de Noël 2026–2027 · Aides de 10 000 € à 50 000 €+ pour l’Amérique latine et l’Espagne · Transport transparent (120 € à 200 €).';
  const defaultAnnouncementEs =
    'Iniciativa de Navidad 2026–2027 · Ayudas de 10.000 € a 50.000 €+ para América Latina y España · Transporte transparente (120 € a 200 €).';

  const defaultSupportPhone = '+573159507623';
  const defaultSupportEmail = 'garcialo4000@gmail.com';

  const settingsCount = (db.prepare('SELECT COUNT(*) as count FROM site_settings').get() as { count: number }).count;
  if (settingsCount === 0) {
    const insertSetting = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)');
    insertSetting.run('announcementFr', defaultAnnouncementFr);
    insertSetting.run('announcementEs', defaultAnnouncementEs);
    insertSetting.run('supportPhone', defaultSupportPhone);
    insertSetting.run('supportEmail', defaultSupportEmail);
    insertSetting.run(
      'logisticsFeePolicyFr',
      'Barème officiel du transport physique : 120 € (10 000 €), 140 € (20 000 €), 180 € (30 000 €), 187 € (40 000 €) et 200 € (50 000 € et au-delà). Aucun frais n’est exigé pour débloquer une aide.',
    );
    insertSetting.run(
      'logisticsFeePolicyEs',
      'Tarifa oficial de transporte físico: 120 € (10.000 €), 140 € (20.000 €), 180 € (30.000 €), 187 € (40.000 €) y 200 € (50.000 € y más). Nunca se exige pago para liberar una ayuda.',
    );
  } else {
    const existingFr = db.prepare("SELECT value FROM site_settings WHERE key = 'announcementFr'").get() as
      | { value: string }
      | undefined;
    if (
      hasLegacyPrograms ||
      !existingFr ||
      existingFr.value.startsWith('Programmes de 10 000 € à 50 000 €')
    ) {
      const upsertSetting = db.prepare(
        'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      );
      upsertSetting.run('announcementFr', defaultAnnouncementFr);
      upsertSetting.run('announcementEs', defaultAnnouncementEs);
      upsertSetting.run(
        'logisticsFeePolicyFr',
        'Barème officiel du transport physique : 120 € (10 000 €), 140 € (20 000 €), 180 € (30 000 €), 187 € (40 000 €) et 200 € (50 000 € et au-delà). Aucun frais n’est exigé pour débloquer une aide.',
      );
      upsertSetting.run(
        'logisticsFeePolicyEs',
        'Tarifa oficial de transporte físico: 120 € (10.000 €), 140 € (20.000 €), 180 € (30.000 €), 187 € (40.000 €) y 200 € (50.000 € y más). Nunca se exige pago para liberar una ayuda.',
      );
    }

    const existingPhone = db.prepare("SELECT value FROM site_settings WHERE key = 'supportPhone'").get() as
      | { value: string }
      | undefined;
    if (!existingPhone || existingPhone.value === '+229 01 90 78 37 87') {
      db.prepare(
        'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      ).run('supportPhone', defaultSupportPhone);
    }

    const existingEmail = db.prepare("SELECT value FROM site_settings WHERE key = 'supportEmail'").get() as
      | { value: string }
      | undefined;
    if (!existingEmail || existingEmail.value === 'assistance@globalaidexpress.org') {
      db.prepare(
        'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      ).run('supportEmail', defaultSupportEmail);
    }
  }

  // Update sample applications & shipments if migrating from legacy catalog
  if (hasLegacyPrograms) {
    db.prepare(`UPDATE applications SET program_id = 5, program_title = ? WHERE reference_code = 'GAE-2026-849201'`)
      .run('Fonds d’Expansion PME & Innovation (CAF / BID Lab) — 50 000 € et au-delà');
    db.prepare(`UPDATE shipments SET service_fee_eur = 200, service_fee_justification_fr = ?, service_fee_justification_es = ? WHERE tracking_number = 'LOG-GAE-849201'`)
      .run(
        'Frais de transport physique international assuré (Palier 50 000 € et au-delà : 200 €) — Prestation logistique réelle communiquée avant expédition.',
        'Tarifa de transporte físico internacional asegurado (Tramo 50.000 € y más: 200 €) — Servicio logístico real informado antes del envío.',
      );
    db.prepare(`UPDATE shipments SET service_fee_eur = 120, service_fee_justification_fr = ?, service_fee_justification_es = ? WHERE tracking_number = 'LOG-GAE-512094'`)
      .run(
        'Frais de transport courrier certifié (Palier 10 000 € : 120 €) — Prestation logistique réelle communiquée avant expédition.',
        'Tarifa de transporte certificado (Tramo 10.000 €: 120 €) — Servicio logístico real informado antes del envío.',
      );
    db.prepare(`UPDATE applications SET program_id = 3, program_title = ? WHERE reference_code = 'GAE-2026-309412'`)
      .run('Appui Coopératives & Résilience Sociale (AECID / PADF) — Palier 30 000 €');
    db.prepare(`UPDATE shipments SET service_fee_eur = 180, service_fee_justification_fr = ?, service_fee_justification_es = ? WHERE tracking_number = 'LOG-GAE-309412'`)
      .run(
        'Frais de transport international assuré (Palier 30 000 € : 180 €) — Prestation logistique réelle communiquée avant expédition.',
        'Tarifa de transporte internacional asegurado (Tramo 30.000 €: 180 €) — Servicio logístico real informado antes del envío.',
      );
  }

  const appCount = (db.prepare('SELECT COUNT(*) as count FROM applications').get() as { count: number }).count;
  if (appCount === 0) {
    const insertApp = db.prepare(`
      INSERT INTO applications (
        reference_code, tracking_number, first_name, last_name, country_code,
        email, profession, phone, program_id, program_title, consent_accepted,
        status, officer_note_fr, officer_note_es, additional_info_submitted, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertShipment = db.prepare(`
      INSERT INTO shipments (
        tracking_number, application_ref, origin_country, destination_country,
        delivery_status, transport_mode, carrier_code, weight_kg, service_fee_eur,
        service_fee_justification_fr, service_fee_justification_es, estimated_delivery,
        checkpoints_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertApp.run(
      'GAE-2026-849201',
      'LOG-GAE-849201',
      'Mateo',
      'Rodríguez',
      'CO',
      'mateo.rodriguez@ejemplo.co',
      'Ingénieur Agronome / Coopérative Rurale',
      '+57 310 555 0148',
      5,
      'Fonds d’Expansion PME & Innovation (CAF / BID Lab) — 50 000 € et au-delà',
      1,
      'Candidature approuvée',
      'Dossier complet validé par le comité d’évaluation. Kit documentaire officiel et matériel de mesure expédiés vers Bogotá.',
      'Expediente completo validado por el comité evaluador. Kit documental oficial y equipo de medición enviados hacia Bogotá.',
      '',
      now,
      now,
    );

    insertShipment.run(
      'LOG-GAE-849201',
      'GAE-2026-849201',
      'ES',
      'CO',
      'En transit international',
      'Fret aérien express prioritaire (Madrid Barajas -> Bogotá El Dorado)',
      'GAE-AIR-742',
      4.8,
      200,
      'Frais de transport physique international assuré (Palier 50 000 € et au-delà : 200 €) — Prestation logistique réelle communiquée avant expédition.',
      'Tarifa de transporte físico internacional asegurado (Tramo 50.000 € y más: 200 €) — Servicio logístico real informado antes del envío.',
      '2026-12-08',
      JSON.stringify([
        {
          location: 'Madrid, Espagne (Hub Central)',
          statusFr: 'Colis scellé et contrôlé — Bordereau certifié émis',
          statusEs: 'Paquete sellado y verificado — Guía certificada emitida',
          timestamp: '2026-11-28 09:15 UTC',
          completed: true,
        },
        {
          location: 'Madrid Barajas (MAD) — Zone Fret',
          statusFr: 'Départ vol cargo international effectué',
          statusEs: 'Salida de vuelo de carga internacional realizada',
          timestamp: '2026-11-29 22:40 UTC',
          completed: true,
        },
        {
          location: 'Bogotá El Dorado (BOG), Colombie',
          statusFr: 'En cours de transit et contrôle douanier prioritaire',
          statusEs: 'En tránsito y despacho aduanero prioritario',
          timestamp: '2026-12-01 11:30 UTC',
          completed: true,
        },
        {
          location: 'Bogotá — Centre de Distribution Finale',
          statusFr: 'Livraison directe au bénéficiaire prévue',
          statusEs: 'Entrega directa al beneficiario programada',
          timestamp: 'Estimé 2026-12-08',
          completed: false,
        },
      ]),
      now,
    );

    insertApp.run(
      'GAE-2026-512094',
      'LOG-GAE-512094',
      'Camila',
      'Fernández',
      'ES',
      'camila.fernandez@ejemplo.es',
      'Directrice PME Textile Durable',
      '+34 612 555 093',
      1,
      'Programme Kit Digital & Micro-Entreprises — Palier 10 000 €',
      1,
      'Informations complémentaires nécessaires',
      'Merci de transmettre le dernier certificat de régularité fiscale (AEAT) afin de finaliser la validation.',
      'Por favor envíe el certificado actualizado de estar al corriente con la AEAT para finalizar la validación.',
      '',
      now,
      now,
    );

    insertShipment.run(
      'LOG-GAE-512094',
      'GAE-2026-512094',
      'ES',
      'ES',
      'En préparation',
      'Courrier certifié national (Madrid -> Barcelone)',
      'GAE-DOM-118',
      1.2,
      120,
      'Frais de transport courrier certifié (Palier 10 000 € : 120 €) — Prestation logistique réelle communiquée avant expédition.',
      'Tarifa de transporte certificado (Tramo 10.000 €: 120 €) — Servicio logístico real informado antes del envío.',
      '2026-12-12',
      JSON.stringify([
        {
          location: 'Madrid, Espagne',
          statusFr: 'Numéro de suivi réservé — En attente de validation documentaire',
          statusEs: 'Número de seguimiento reservado — En espera de validación documental',
          timestamp: '2026-11-30 14:20 UTC',
          completed: true,
        },
        {
          location: 'Barcelone, Espagne',
          statusFr: 'Remise certifiée prévue après validation complète',
          statusEs: 'Entrega certificada prevista tras validación completa',
          timestamp: 'En attente',
          completed: false,
        },
      ]),
      now,
    );

    insertApp.run(
      'GAE-2026-309412',
      'LOG-GAE-309412',
      'Lucas',
      'Oliveira',
      'BR',
      'lucas.oliveira@ejemplo.br',
      'Fondateur Coopérative Agroécologique',
      '+55 11 98555 0231',
      3,
      'Appui Coopératives & Résilience Sociale (AECID / PADF) — Palier 30 000 €',
      1,
      "Dossier en cours d'examen",
      'Votre candidature est en cours d’analyse par notre équipe régionale Amérique du Sud.',
      'Su solicitud está siendo evaluada por nuestro equipo regional de Sudamérica.',
      '',
      now,
      now,
    );

    insertShipment.run(
      'LOG-GAE-309412',
      'GAE-2026-309412',
      'PA',
      'BR',
      'Dédouanement en cours',
      'Corridor Amérique Latine (Panama Hub -> São Paulo Viracopos)',
      'GAE-LAC-309',
      3.5,
      180,
      'Frais de transport international assuré (Palier 30 000 € : 180 €) — Prestation logistique réelle communiquée avant expédition.',
      'Tarifa de transporte internacional asegurado (Tramo 30.000 €: 180 €) — Servicio logístico real informado antes del envío.',
      '2026-12-06',
      JSON.stringify([
        {
          location: 'Ciudad de Panamá, Panama (Hub Régional)',
          statusFr: 'Expédition enregistrée et vérifiée',
          statusEs: 'Envío registrado y verificado',
          timestamp: '2026-11-27 10:00 UTC',
          completed: true,
        },
        {
          location: 'São Paulo Viracopos (VCP), Brésil',
          statusFr: 'Inspection douanière en cours',
          statusEs: 'Inspección aduanera en curso',
          timestamp: '2026-12-01 08:45 UTC',
          completed: true,
        },
        {
          location: 'São Paulo — Centre Régional',
          statusFr: 'Distribution finale programmée',
          statusEs: 'Distribución final programada',
          timestamp: 'Estimé 2026-12-06',
          completed: false,
        },
      ]),
      now,
    );
  }

  const contactCount = (db.prepare('SELECT COUNT(*) as count FROM contacts').get() as { count: number }).count;
  if (contactCount === 0) {
    db.prepare(`
      INSERT INTO contacts (name, email, country_code, phone, subject, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Sofía Mendoza',
      'sofia.mendoza@ejemplo.mx',
      'MX',
      '+52 55 4123 8910',
      'Éligibilité palier 30 000 € pour coopérative solaire Oaxaca',
      'Bonjour, notre coopérative de 18 artisans souhaite vérifier les pièces justificatives requises pour le palier 30 000 €.',
      'new',
      now,
    );
  }
}

seedDatabase();
