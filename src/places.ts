/**
 * Lieux courants → fuseau IANA, pour donner l'heure d'un autre lieu sans
 * attendre que le modèle appelle l'outil (un modèle de 1,7 B voit l'outil et ne
 * l'appelle pas : essai du 22/12/2026). Table écrite à la main : Hermes (le
 * moteur JS du téléphone) n'a pas Intl.supportedValuesOf. Noms en français et
 * en anglais, sans accents (comparés après fold).
 */
import { fold } from './text'

const PLACES: Record<string, string> = {
  // Villes
  tokyo: 'Asia/Tokyo', kyoto: 'Asia/Tokyo', osaka: 'Asia/Tokyo',
  pekin: 'Asia/Shanghai', beijing: 'Asia/Shanghai', shanghai: 'Asia/Shanghai',
  'hong kong': 'Asia/Hong_Kong', taipei: 'Asia/Taipei', seoul: 'Asia/Seoul',
  singapour: 'Asia/Singapore', singapore: 'Asia/Singapore', bangkok: 'Asia/Bangkok',
  hanoi: 'Asia/Bangkok', jakarta: 'Asia/Jakarta', manille: 'Asia/Manila', manila: 'Asia/Manila',
  delhi: 'Asia/Kolkata', bombay: 'Asia/Kolkata', mumbai: 'Asia/Kolkata', bangalore: 'Asia/Kolkata',
  dubai: 'Asia/Dubai', doha: 'Asia/Qatar', riyad: 'Asia/Riyadh', riyadh: 'Asia/Riyadh',
  teheran: 'Asia/Tehran', tehran: 'Asia/Tehran', jerusalem: 'Asia/Jerusalem', 'tel aviv': 'Asia/Jerusalem',
  beyrouth: 'Asia/Beirut', beirut: 'Asia/Beirut', istanbul: 'Europe/Istanbul', ankara: 'Europe/Istanbul',
  moscou: 'Europe/Moscow', moscow: 'Europe/Moscow', kiev: 'Europe/Kyiv', kyiv: 'Europe/Kyiv',
  londres: 'Europe/London', london: 'Europe/London', dublin: 'Europe/Dublin', lisbonne: 'Europe/Lisbon', lisbon: 'Europe/Lisbon',
  paris: 'Europe/Paris', bruxelles: 'Europe/Brussels', brussels: 'Europe/Brussels', geneve: 'Europe/Zurich',
  zurich: 'Europe/Zurich', berlin: 'Europe/Berlin', madrid: 'Europe/Madrid', barcelone: 'Europe/Madrid',
  rome: 'Europe/Rome', milan: 'Europe/Rome', amsterdam: 'Europe/Amsterdam', vienne: 'Europe/Vienna',
  vienna: 'Europe/Vienna', athenes: 'Europe/Athens', athens: 'Europe/Athens', varsovie: 'Europe/Warsaw',
  warsaw: 'Europe/Warsaw', stockholm: 'Europe/Stockholm', oslo: 'Europe/Oslo', copenhague: 'Europe/Copenhagen',
  helsinki: 'Europe/Helsinki', reykjavik: 'Atlantic/Reykjavik',
  'le caire': 'Africa/Cairo', cairo: 'Africa/Cairo', casablanca: 'Africa/Casablanca', alger: 'Africa/Algiers',
  algiers: 'Africa/Algiers', tunis: 'Africa/Tunis', dakar: 'Africa/Dakar', abidjan: 'Africa/Abidjan',
  lagos: 'Africa/Lagos', kinshasa: 'Africa/Kinshasa', nairobi: 'Africa/Nairobi', johannesburg: 'Africa/Johannesburg',
  'le cap': 'Africa/Johannesburg', 'cape town': 'Africa/Johannesburg',
  'new york': 'America/New_York', washington: 'America/New_York', boston: 'America/New_York', miami: 'America/New_York',
  montreal: 'America/Toronto', toronto: 'America/Toronto', quebec: 'America/Toronto', chicago: 'America/Chicago',
  houston: 'America/Chicago', denver: 'America/Denver', 'los angeles': 'America/Los_Angeles',
  'san francisco': 'America/Los_Angeles', seattle: 'America/Los_Angeles', vancouver: 'America/Vancouver',
  mexico: 'America/Mexico_City', 'la havane': 'America/Havana', havana: 'America/Havana', bogota: 'America/Bogota',
  lima: 'America/Lima', santiago: 'America/Santiago', 'buenos aires': 'America/Argentina/Buenos_Aires',
  'sao paulo': 'America/Sao_Paulo', rio: 'America/Sao_Paulo', 'rio de janeiro': 'America/Sao_Paulo',
  'fort-de-france': 'America/Martinique', 'pointe-a-pitre': 'America/Guadeloupe', cayenne: 'America/Cayenne',
  'saint-denis de la reunion': 'Indian/Reunion', noumea: 'Pacific/Noumea', papeete: 'Pacific/Tahiti',
  sydney: 'Australia/Sydney', melbourne: 'Australia/Melbourne', perth: 'Australia/Perth', auckland: 'Pacific/Auckland',
  honolulu: 'Pacific/Honolulu',
  // Pays et régions à un seul fuseau (ou au fuseau de la capitale)
  japon: 'Asia/Tokyo', japan: 'Asia/Tokyo', chine: 'Asia/Shanghai', china: 'Asia/Shanghai',
  coree: 'Asia/Seoul', korea: 'Asia/Seoul', inde: 'Asia/Kolkata', india: 'Asia/Kolkata',
  thailande: 'Asia/Bangkok', thailand: 'Asia/Bangkok', vietnam: 'Asia/Bangkok', israel: 'Asia/Jerusalem',
  liban: 'Asia/Beirut', iran: 'Asia/Tehran', turquie: 'Europe/Istanbul', turkey: 'Europe/Istanbul',
  'royaume-uni': 'Europe/London', angleterre: 'Europe/London', england: 'Europe/London', irlande: 'Europe/Dublin',
  ireland: 'Europe/Dublin', portugal: 'Europe/Lisbon', france: 'Europe/Paris', belgique: 'Europe/Brussels',
  belgium: 'Europe/Brussels', suisse: 'Europe/Zurich', switzerland: 'Europe/Zurich', allemagne: 'Europe/Berlin',
  germany: 'Europe/Berlin', espagne: 'Europe/Madrid', spain: 'Europe/Madrid', italie: 'Europe/Rome', italy: 'Europe/Rome',
  'pays-bas': 'Europe/Amsterdam', netherlands: 'Europe/Amsterdam', autriche: 'Europe/Vienna', austria: 'Europe/Vienna',
  grece: 'Europe/Athens', greece: 'Europe/Athens', pologne: 'Europe/Warsaw', poland: 'Europe/Warsaw',
  suede: 'Europe/Stockholm', sweden: 'Europe/Stockholm', norvege: 'Europe/Oslo', norway: 'Europe/Oslo',
  danemark: 'Europe/Copenhagen', denmark: 'Europe/Copenhagen', finlande: 'Europe/Helsinki', finland: 'Europe/Helsinki',
  islande: 'Atlantic/Reykjavik', iceland: 'Atlantic/Reykjavik', ukraine: 'Europe/Kyiv',
  egypte: 'Africa/Cairo', egypt: 'Africa/Cairo', maroc: 'Africa/Casablanca', morocco: 'Africa/Casablanca',
  algerie: 'Africa/Algiers', algeria: 'Africa/Algiers', tunisie: 'Africa/Tunis', tunisia: 'Africa/Tunis',
  senegal: 'Africa/Dakar', 'cote d\'ivoire': 'Africa/Abidjan', nigeria: 'Africa/Lagos', kenya: 'Africa/Nairobi',
  'afrique du sud': 'Africa/Johannesburg', 'south africa': 'Africa/Johannesburg',
  martinique: 'America/Martinique', guadeloupe: 'America/Guadeloupe', guyane: 'America/Cayenne',
  'la reunion': 'Indian/Reunion', reunion: 'Indian/Reunion', mayotte: 'Indian/Mayotte',
  'nouvelle-caledonie': 'Pacific/Noumea', tahiti: 'Pacific/Tahiti', polynesie: 'Pacific/Tahiti',
  cuba: 'America/Havana', colombie: 'America/Bogota', colombia: 'America/Bogota', perou: 'America/Lima', peru: 'America/Lima',
  chili: 'America/Santiago', chile: 'America/Santiago', argentine: 'America/Argentina/Buenos_Aires',
  argentina: 'America/Argentina/Buenos_Aires', 'nouvelle-zelande': 'Pacific/Auckland', 'new zealand': 'Pacific/Auckland',
  hawai: 'Pacific/Honolulu', hawaii: 'Pacific/Honolulu',
}

const KEYS = Object.keys(PLACES).sort((a, b) => b.length - a.length)

/** Le premier lieu connu nommé dans la question, avec son fuseau. */
export function findPlace(question: string): { place: string; timeZone: string } | null {
  const q = ` ${fold(question).replace(/[^a-z0-9'\- ]/g, ' ').replace(/\s+/g, ' ')} `
  for (const k of KEYS) {
    if (q.includes(` ${k} `)) return { place: k, timeZone: PLACES[k] }
  }
  return null
}
