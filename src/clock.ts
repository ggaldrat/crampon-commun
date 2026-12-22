/**
 * Date et heure lues par Intl (fiable aussi sur Hermes) et données au modèle
 * telles quelles : un petit modèle se trompe de jour de la semaine s'il doit le
 * calculer.
 */
import {asksDateOrTime} from './router';
import {findPlace} from './places';

export type Device = 'phone' | 'computer';

export const deviceTimeZone = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export const clockParts = (timeZone: string, date: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '00';
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
  }).format(date);
  return {
    weekday,
    day: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
    seconds: get('second'),
  };
};

const where = (device: Device) =>
  device === 'phone' ? "the user's phone" : "the user's computer";

export const deviceClockNote = (
  now: Date,
  device: Device,
  timeZone = deviceTimeZone(),
): string => {
  const {weekday, day, time} = clockParts(timeZone, now);
  return `Current date and time on ${where(device)}: ${weekday} ${day}, ${time} (${timeZone}). Answer questions about the date or time from it.`;
};

/**
 * Ce qu'il faut ajouter à l'invite pour une question sur la date ou l'heure :
 * l'horloge du lieu nommé s'il est connu, sinon celle de l'appareil. `place` vaut
 * true quand l'heure d'un autre lieu est donnée : l'outil datetime est alors
 * inutile.
 */
export function clockNotes(
  question: string,
  now: Date,
  device: Device,
  timeZone = deviceTimeZone(),
): {notes: string[]; place: boolean; placeName?: string} {
  if (!asksDateOrTime(question)) return {notes: [], place: false};
  const found = findPlace(question);
  if (found && found.timeZone !== timeZone) {
    // Seulement l'horloge du lieu : avec les deux, un petit modèle mélange la
    // date de l'appareil et l'heure du lieu (essai 9, 22/12/2026).
    const {weekday, day, time} = clockParts(found.timeZone, now);
    const name = found.place.replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase());
    return {
      notes: [
        `Current date and time in ${name} (${found.timeZone}): ${weekday} ${day}, ${time}. Answer with this date and time only.`,
      ],
      place: true,
      placeName: found.place,
    };
  }
  return {notes: [deviceClockNote(now, device, timeZone)], place: false};
}
