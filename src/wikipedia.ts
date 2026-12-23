/**
 * Wikipédia par l'API officielle MediaWiki, sans clé ni relais : une requête
 * cherche et renvoie l'introduction du meilleur article (et sa section
 * « Fonctionnement » pour une question « comment ça marche »). Chaque appli
 * fournit sa façon d'aller sur le réseau (fetchJson).
 */
import {fold} from './text';
import {wrapUntrusted} from './untrusted';

export const CRAMPON_USER_AGENT =
  'Crampon/1.0 (https://crampon.blandy-studio.com; on-device assistant)';

export type FetchJson = (
  url: string,
  init: {headers: Record<string, string>; signal?: AbortSignal},
) => Promise<unknown>;

export type WikiPage = {title: string; extract: string; url?: string};

/** Édition de Wikipédia pour une langue (`fr-FR` → `fr`). */
export const wikipediaLanguage = (locale: string): string => {
  const language = locale.toLowerCase().split(/[-_]/)[0];
  return /^[a-z]{2,3}$/.test(language) ? language : 'en';
};

// Formules de question retirées avant la recherche : « Comment fonctionne une
// pompe ? » cherché tel quel trouve « Pompe à chaleur », « pompe » trouve
// « Pompe » (essai sur l'API, 22/12/2026).
const SCAFFOLD = [
  /\bexplique[- ]?(?:moi|nous)?\b/g,
  /\bcomment (?:fonctionne(?:nt)?|marche(?:nt)?)\b/g,
  /\bqu'est[- ]ce (?:que|qu'|qui)\b/g,
  /\bc'est quoi\b/g,
  /\bque (?:signifie|veut dire)\b/g,
  /\bparle[- ]moi d[eu']?\b/g,
  /\bdis[- ]moi\b/g,
  /\bqui (?:est|etait|a|ont|sont|etaient|fut)\b/g,
  /\bquand (?:est|a|fut|etait|s'est)\b/g,
  /\bo[uù] (?:est|se trouve|se situe)\b/g,
  /\bquel(?:le)?s? (?:est|sont|etait)\b/g,
  /\bdefinition (?:de|du|des|d')?\b/g,
  /\bhow does\b/g,
  /\bwho (?:is|was|are|were|wrote|sang)\b/g,
  /\bwhat (?:is|was|are)\b/g,
  /\bwhen (?:was|did|is)\b/g,
  /\bwhere is\b/g,
  /\btell me about\b/g,
  /\bexplain\b/g,
  // « How does a pump work? » : « work » n'est pas le sujet (essai 12).
  /\bworks?\s*$/g,
];
const STOP = new Set(
  'le la les l un une des du de d au aux en et ou a the a an of to in on is it ce cette ces mon ma mes ton ta tes son sa ses moi toi nous vous je tu il elle on se s y'.split(
    ' ',
  ),
);

/** Les mots qui portent le sujet de la question, à chercher sur Wikipédia. */
export function wikipediaQuery(question: string): string {
  let q = ` ${question.replace(/[«»"“”?!.;:]/g, ' ')} `;
  const folded = () => fold(q);
  for (const re of SCAFFOLD) {
    // Retire la formule à la même place dans le texte d'origine.
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(folded())) !== null) {
      q =
        q.slice(0, m.index) +
        ' '.repeat(m[0].length) +
        q.slice(m.index + m[0].length);
      re.lastIndex = 0;
    }
  }
  const words = q
    .split(/\s+/)
    .map(w => w.replace(/^(?:l|d|qu|j|n|s|c)'/i, ''))
    .filter(w => w && !STOP.has(fold(w)));
  return words.join(' ').trim() || question.trim();
}

/**
 * La question demande comment une chose fonctionne : l'introduction seule
 * n'en donne souvent qu'une définition (« Pompe », essai 7, 22/12/2026).
 */
export const asksHowItWorks = (question: string): boolean =>
  /\bcomment (?:fonctionne|marche|ca marche|ca fonctionne|se fait|on fait|fait-on)|\bexpliqu|\bprincipe\b|\bhow (?:does|do|is|are)\b|\bexplain|\bhow .* works?\b/.test(
    fold(question),
  );

const HOW_SECTION =
  /fonctionnement|principe|mecanisme|functioning|operation|mechanism|how .* works?|principle/;

/**
 * Introduction, puis la section qui explique le fonctionnement s'il y en a
 * une. Le texte arrive avec les titres au format wiki (« == Histoire == »).
 */
export function howItWorksPassage(extract: string): string {
  const parts = extract.split(/^(=+ .+? =+)\s*$/m);
  const intro = parts[0].trim();
  for (let i = 1; i < parts.length - 1; i += 2) {
    const title = parts[i].replace(/[=]/g, '').trim();
    if (!HOW_SECTION.test(fold(title))) continue;
    // La section et ses sous-sections, jusqu'au titre suivant de même niveau.
    const level = parts[i].indexOf(' ');
    let body = parts[i + 1].trim();
    for (let j = i + 2; j < parts.length - 1; j += 2) {
      if (parts[j].indexOf(' ') <= level) break;
      body += `\n${parts[j].replace(/[=]/g, '').trim()}\n${parts[j + 1].trim()}`;
    }
    if (body) return `${intro}\n\n${title}\n${body}`;
  }
  return intro;
}

export async function searchWikipedia(
  query: string,
  opts: {
    fetchJson: FetchJson;
    locale: string;
    signal?: AbortSignal;
    /** Un seul article par défaut : deux brouillent un petit modèle (essai 7). */
    maxArticles?: number;
    /** Lire au-delà de l'introduction, pour une question « comment ça marche ». */
    howItWorks?: boolean;
  },
): Promise<WikiPage[]> {
  // L'API ne donne l'article entier que pour un seul article à la fois.
  const max = opts.howItWorks ? 1 : (opts.maxArticles ?? 1);
  const params = Object.entries({
    action: 'query',
    format: 'json',
    formatversion: '2',
    generator: 'search',
    gsrsearch: query,
    gsrlimit: String(max),
    prop: 'extracts|info',
    ...(opts.howItWorks ? {exsectionformat: 'wiki'} : {exintro: '1'}),
    explaintext: '1',
    exlimit: String(max),
    inprop: 'url',
  })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  const lang = wikipediaLanguage(opts.locale);
  const data = (await opts.fetchJson(
    `https://${lang}.wikipedia.org/w/api.php?${params}`,
    {
      headers: {
        'User-Agent': CRAMPON_USER_AGENT,
        'Api-User-Agent': CRAMPON_USER_AGENT,
      },
      signal: opts.signal,
    },
  )) as {
    query?: {
      pages?: {
        title: string;
        extract?: string;
        fullurl?: string;
        index?: number;
      }[];
    };
  };
  return (data?.query?.pages ?? [])
    .filter(p => p.extract && p.extract.trim())
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
    .slice(0, max)
    .map(p => ({
      title: p.title,
      extract: opts.howItWorks
        ? howItWorksPassage(p.extract!)
        : p.extract!.trim(),
      url: p.fullurl,
    }));
}

/** ≈ 4 caractères par token ; 2000 caractères ≈ 500 tokens, comme le téléphone. */
export function formatPages(pages: WikiPage[], maxChars = 2000): string {
  const per = Math.floor(maxChars / Math.max(1, pages.length));
  return wrapUntrusted(
    pages
      .map(p => {
        const text =
          p.extract.length > per
            ? `${p.extract.slice(0, per).replace(/\s+\S*$/, '')}…`
            : p.extract;
        return `${p.title}${p.url ? `\n${p.url}` : ''}\n${text}`;
      })
      .join('\n\n'),
  );
}
