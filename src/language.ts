import {fold} from './text';
import {wikipediaLanguage} from './wikipedia';

/**
 * Langue de la question, pour répondre et chercher sur Wikipédia dans cette
 * langue (essai 12, 23/12/2026 : « How does a pump work? » sur un téléphone
 * en français donnait une réponse en français et l'article « Pompe
 * sexuelle »). Petits mots les plus courants ; à égalité ou sans mots, la
 * langue de l'appareil.
 */
const WORDS: Record<string, Set<string>> = {
  en: new Set(
    'the is are was were what how does do did who whom where when why which a an of in on it to my your you can could would should and this that with for from about time much many there please tell me'.split(
      ' ',
    ),
  ),
  fr: new Set(
    'le la les est sont etait que qui quoi comment combien quel quelle quels quelles ou un une des du de et a il elle je tu mon ma mes pour avec dans sur font fait heure pourquoi quand est-ce c\'est moi peux-tu stp svp'.split(
      ' ',
    ),
  ),
};

export function questionLanguage(question: string, locale: string): string {
  const device = wikipediaLanguage(locale);
  const words = fold(question)
    .replace(/[^\p{L}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const score = (lang: string) =>
    words.filter(w => WORDS[lang].has(w)).length;
  const en = score('en');
  const fr = score('fr') + (/[éèêàùçôîœ]/i.test(question) ? 1 : 0);
  if (en > fr) return 'en';
  if (fr > en) return 'fr';
  return device;
}

const NAMES: Record<string, string> = {
  en: 'English',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  nl: 'Dutch',
};

/** Dernière consigne avant la question : la langue de la réponse. */
export const languageNote = (lang: string): string => {
  const name = NAMES[lang] ?? lang;
  return `The question is in ${name}: answer in ${name}.`;
};
