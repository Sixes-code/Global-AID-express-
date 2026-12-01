export type Language = 'fr' | 'es';

export type ApplicationStatus =
  | 'Candidature reçue'
  | "Dossier en cours d'examen"
  | 'Informations complémentaires nécessaires'
  | 'Candidature approuvée'
  | 'Candidature refusée';

export type DeliveryStatus =
  | 'En préparation'
  | 'En transit international'
  | 'Dédouanement en cours'
  | 'En livraison locale'
  | 'Livré';

export type ContactStatus = 'new' | 'in_progress' | 'resolved';

export interface AidProgram {
  id: number;
  slug: string;
  titleFr: string;
  titleEs: string;
  amountMin: number;
  amountMax: number;
  amountDisplayFr: string;
  amountDisplayEs: string;
  currency: 'EUR' | 'USD';
  funderFr: string;
  funderEs: string;
  eligibilityFr: string;
  eligibilityEs: string;
  availabilityFr: string;
  availabilityEs: string;
  modalitiesFr: string;
  modalitiesEs: string;
  officialUrl: string;
  category: 'micro_pme' | 'development' | 'institutional';
  active: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface ApplicationRecord {
  id: number;
  referenceCode: string;
  trackingNumber: string;
  firstName: string;
  lastName: string;
  countryCode: string;
  email: string;
  profession: string;
  phone: string;
  programId: number;
  programTitle: string;
  consentAccepted: boolean;
  status: ApplicationStatus;
  officerNoteFr: string;
  officerNoteEs: string;
  additionalInfoSubmitted: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentCheckpoint {
  location: string;
  statusFr: string;
  statusEs: string;
  timestamp: string;
  completed: boolean;
}

export interface ShipmentRecord {
  id: number;
  trackingNumber: string;
  applicationRef: string;
  originCountry: string;
  destinationCountry: string;
  deliveryStatus: DeliveryStatus;
  transportMode: string;
  carrierCode: string;
  weightKg: number;
  serviceFeeEur: number;
  serviceFeeJustificationFr: string;
  serviceFeeJustificationEs: string;
  estimatedDelivery: string;
  checkpoints: ShipmentCheckpoint[];
  updatedAt: string;
}

export interface ContactRequest {
  id: number;
  name: string;
  email: string;
  countryCode: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactStatus;
  createdAt: string;
}

export interface SiteSettings {
  announcementFr: string;
  announcementEs: string;
  supportPhone: string;
  supportEmail: string;
  logisticsFeePolicyFr: string;
  logisticsFeePolicyEs: string;
}

export interface PublicStats {
  totalPrograms: number;
  totalCountries: number;
  totalApplications: number;
  activeShipments: number;
}

export interface AdminOverview {
  stats: {
    totalApplications: number;
    byStatus: Record<ApplicationStatus, number>;
    byCountry: Array<{ countryCode: string; count: number }>;
    totalPrograms: number;
    activePrograms: number;
    totalShipments: number;
    totalContacts: number;
    openContacts: number;
  };
  applications: ApplicationRecord[];
  programs: AidProgram[];
  shipments: ShipmentRecord[];
  contacts: ContactRequest[];
  settings: SiteSettings;
}
