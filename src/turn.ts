/**
 * Prépare un tour de conversation : quels outils montrer au modèle, et quels
 * renseignements ajouter d'office à l'invite. Ce que le tri reconnaît à coup
 * sûr est servi directement (horloge, heure d'un lieu connu, extrait
 * Wikipédia) : un petit modèle voit souvent l'outil sans l'appeler (essai
 * LFM3 1.7B du 22/12/2026).
 */
import {languageNote, questionLanguage} from './language';
import {clockNotes, type Device} from './clock';
import {selectTools, type ToolName} from './router';
import {
  asksHowItWorks,
  formatPages,
  searchWikipedia,
  wikipediaLanguage,
  wikipediaQuery,
  type FetchJson,
} from './wikipedia';

export type TurnPlan = {
  /** Outils encore à montrer au modèle. */
  tools: ToolName[];
  /** Renseignements à ajouter à l'invite, avant la question. */
  notes: string[];
  /** Liens des articles lus d'office (le téléphone les autorise pour read_url). */
  links: string[];
  /**
   * Ce qui a été servi d'office, pour l'afficher comme un outil appelé
   * (pastille « Wikipedia · Pompe », « Time · Tokyo »).
   */
  served: ServedTool[];
};

export type ServedTool = {tool: ToolName; detail: string; url?: string};

export async function prepareTurn(
  question: string,
  opts: {
    device: Device;
    now?: Date;
    timeZone?: string;
    /** Sans réseau (ou sans accord), pas de recherche d'office. */
    fetchJson?: FetchJson;
    locale: string;
    signal?: AbortSignal;
  },
): Promise<TurnPlan> {
  let tools = selectTools(question);
  // Langue de la question, pas celle de l'appareil (essai 12).
  const lang = questionLanguage(question, opts.locale);
  const clock = clockNotes(
    question,
    opts.now ?? new Date(),
    opts.device,
    opts.timeZone,
  );
  const notes = [...clock.notes];
  const links: string[] = [];
  const served: ServedTool[] = [];
  if (clock.placeName) {
    const name = clock.placeName.replace(/(^|[\s-])\p{L}/gu, c =>
      c.toUpperCase(),
    );
    served.push({tool: 'datetime', detail: name});
  }
  if (clock.place) tools = tools.filter(t => t !== 'datetime');
  // Une question de date ou d'heure n'est pas une question pour Wikipédia.
  if (clock.notes.length > 0) tools = tools.filter(t => t !== 'wikipedia');

  if (tools.includes('wikipedia') && opts.fetchJson) {
    try {
      const pages = await searchWikipedia(wikipediaQuery(question), {
        fetchJson: opts.fetchJson,
        locale: lang,
        signal: opts.signal,
        howItWorks: asksHowItWorks(question),
      });
      if (pages.length > 0) {
        notes.push(`Wikipedia, read for this question:\n${formatPages(pages)}`);
        links.push(...pages.map(p => p.url).filter((u): u is string => !!u));
        served.push(
          ...pages.map(p => ({
            tool: 'wikipedia' as const,
            detail: p.title,
            url: p.url,
          })),
        );
        tools = tools.filter(t => t !== 'wikipedia');
      }
    } catch {
      // Hors ligne ou Wikipédia injoignable : on laisse l'outil au modèle.
    }
  }
  // La langue n'est rappelée que si elle sert : autre langue que l'appareil,
  // question sans mots, ou notes (souvent en anglais) à côté. Sinon le début
  // de l'échange reste identique d'un tour à l'autre (cache de llama.cpp).
  if (
    notes.length > 0 ||
    lang !== wikipediaLanguage(opts.locale) ||
    !/\p{L}/u.test(question)
  ) {
    notes.push(languageNote(lang));
  }
  return {tools, notes, links, served};
}
