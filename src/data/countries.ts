export interface CountryInfo {
  code: string;
  flag: string;
  nameFr: string;
  nameEs: string;
  region: 'south_america' | 'central_mexico' | 'caribbean' | 'europe';
  hubCity: string;
}

export const COUNTRIES: CountryInfo[] = [
  { code: 'BR', flag: '🇧🇷', nameFr: 'Brésil', nameEs: 'Brasil', region: 'south_america', hubCity: 'São Paulo' },
  { code: 'AR', flag: '🇦🇷', nameFr: 'Argentine', nameEs: 'Argentina', region: 'south_america', hubCity: 'Buenos Aires' },
  { code: 'MX', flag: '🇲🇽', nameFr: 'Mexique', nameEs: 'México', region: 'central_mexico', hubCity: 'Ciudad de México' },
  { code: 'CO', flag: '🇨🇴', nameFr: 'Colombie', nameEs: 'Colombia', region: 'south_america', hubCity: 'Bogotá' },
  { code: 'CL', flag: '🇨🇱', nameFr: 'Chili', nameEs: 'Chile', region: 'south_america', hubCity: 'Santiago' },
  { code: 'PE', flag: '🇵🇪', nameFr: 'Pérou', nameEs: 'Perú', region: 'south_america', hubCity: 'Lima' },
  { code: 'VE', flag: '🇻🇪', nameFr: 'Venezuela', nameEs: 'Venezuela', region: 'south_america', hubCity: 'Caracas' },
  { code: 'UY', flag: '🇺🇾', nameFr: 'Uruguay', nameEs: 'Uruguay', region: 'south_america', hubCity: 'Montevideo' },
  { code: 'PY', flag: '🇵🇾', nameFr: 'Paraguay', nameEs: 'Paraguay', region: 'south_america', hubCity: 'Asunción' },
  { code: 'BO', flag: '🇧🇴', nameFr: 'Bolivie', nameEs: 'Bolivia', region: 'south_america', hubCity: 'La Paz' },
  { code: 'EC', flag: '🇪🇨', nameFr: 'Équateur', nameEs: 'Ecuador', region: 'south_america', hubCity: 'Quito' },
  { code: 'GY', flag: '🇬🇾', nameFr: 'Guyana', nameEs: 'Guyana', region: 'south_america', hubCity: 'Georgetown' },
  { code: 'SR', flag: '🇸🇷', nameFr: 'Suriname', nameEs: 'Surinam', region: 'south_america', hubCity: 'Paramaribo' },
  { code: 'PA', flag: '🇵🇦', nameFr: 'Panama', nameEs: 'Panamá', region: 'central_mexico', hubCity: 'Ciudad de Panamá' },
  { code: 'CR', flag: '🇨🇷', nameFr: 'Costa Rica', nameEs: 'Costa Rica', region: 'central_mexico', hubCity: 'San José' },
  { code: 'NI', flag: '🇳🇮', nameFr: 'Nicaragua', nameEs: 'Nicaragua', region: 'central_mexico', hubCity: 'Managua' },
  { code: 'HN', flag: '🇭🇳', nameFr: 'Honduras', nameEs: 'Honduras', region: 'central_mexico', hubCity: 'Tegucigalpa' },
  { code: 'SV', flag: '🇸🇻', nameFr: 'Salvador', nameEs: 'El Salvador', region: 'central_mexico', hubCity: 'San Salvador' },
  { code: 'GT', flag: '🇬🇹', nameFr: 'Guatemala', nameEs: 'Guatemala', region: 'central_mexico', hubCity: 'Ciudad de Guatemala' },
  { code: 'BZ', flag: '🇧🇿', nameFr: 'Belize', nameEs: 'Belice', region: 'central_mexico', hubCity: 'Belize City' },
  { code: 'CU', flag: '🇨🇺', nameFr: 'Cuba', nameEs: 'Cuba', region: 'caribbean', hubCity: 'La Habana' },
  { code: 'DO', flag: '🇩🇴', nameFr: 'République dominicaine', nameEs: 'República Dominicana', region: 'caribbean', hubCity: 'Santo Domingo' },
  { code: 'HT', flag: '🇭🇹', nameFr: 'Haïti', nameEs: 'Haití', region: 'caribbean', hubCity: 'Port-au-Prince' },
  { code: 'ES', flag: '🇪🇸', nameFr: 'Espagne', nameEs: 'España', region: 'europe', hubCity: 'Madrid' },
];

export function getCountryByCode(code: string): CountryInfo | undefined {
  return COUNTRIES.find((c) => c.code === code.toUpperCase());
}
