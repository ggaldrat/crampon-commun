/**
 * Choisit les outils à montrer au modèle pour une question. Un petit modèle
 * choisit bien mieux entre un ou deux outils qu'entre tous, et chaque
 * description d'outil allonge l'invite. Règles simples, français et anglais :
 * une fausse alerte ne coûte qu'un peu d'invite.
 */
const URL_OR_DOMAIN =
  /\bhttps?:\/\/\S+|\b(?:[a-z0-9-]+\.)+(?:com|fr|org|net|io|eu|be|ch|ca|info|gouv\.fr)\b/i;

const CALCULATION =
  /\d\s*[-+*/×÷^%]\s*\(?\s*\d|\b(?:calcule[rz]?|combien (?:font|fait)|racine|pourcentage|multipli|divis|calculate|square root|percent)\w*/i;

const DATE_TIME =
  /\b(?:quel(?:le)? (?:jour|date|heure|ann[ée]e|mois)|aujourd'hui|demain|hier|maintenant|cette semaine|what (?:day|time|date)|today|tomorrow|yesterday)\b/i;

const FACT_QUESTION =
  /\b(?:qui (?:est|était|a|sont|étaient|fut)|qu'est[- ]ce (?:que|qu)|c'est quoi|que (?:signifie|veut dire)|d[ée]finition|histoire d[eu']|biographie|quand (?:est|a|fut|était|s'est)|o[ùu] (?:est|se trouve|se situe)|capitale d[eu']|parle[- ]moi d[eu']|comment (?:fonctionne|marche)|explique|who (?:is|was|are|were)|what (?:is|was|are) (?:a |an |the )?[A-Z]|when (?:was|did|is)|where is|tell me about|how does)/i;

const TIME_ZONE = /\b(?:fuseau|time ?zone)/i;

/** Un mot à majuscule après le premier : sans doute un nom propre. */
const PROPER_NOUN = /\s[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]{2,}/;

export type ToolName = 'calculate' | 'datetime' | 'wikipedia' | 'read_url';

export const selectTools = (question: string): ToolName[] => {
  const text = question.trim();
  if (!text) return [];
  const tools: ToolName[] = [];
  if (URL_OR_DOMAIN.test(text)) tools.push('read_url');
  if (CALCULATION.test(text)) tools.push('calculate');
  // L'heure de l'appareil est dans l'invite (asksDateOrTime) : l'outil ne sert
  // que pour un autre lieu.
  if (DATE_TIME.test(text) && (PROPER_NOUN.test(text) || TIME_ZONE.test(text)))
    tools.push('datetime');
  if (
    FACT_QUESTION.test(text) ||
    (text.endsWith('?') && PROPER_NOUN.test(text) && tools.length === 0)
  )
    tools.push('wikipedia');
  return tools;
};

/** La question porte sur la date ou l'heure : l'horloge de l'appareil va dans l'invite. */
export const asksDateOrTime = (question: string): boolean =>
  DATE_TIME.test(question.trim());
