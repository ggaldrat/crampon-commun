/**
 * Contrôle de vitesse, le même sur téléphone et PC : on garde la vitesse
 * d'écriture des 3 dernières vraies réponses (d'au moins 20 tokens) ; si leur
 * médiane passe sous le seuil, on propose une fois un modèle plus léger.
 * Rien n'est téléchargé sans l'accord de la personne.
 */
export const SPEED_MIN_TOKENS = 20;
export const SPEED_SAMPLES = 3;
/** Seuils par défaut (tok/s), quand les règles n'en donnent pas. */
export const MIN_SPEED = {phone: 6, computer: 3.5} as const;

export const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Les échantillons après cette réponse (inchangés si elle est trop courte). */
export function addSpeedSample(
  samples: number[],
  tokensPerSecond: number | undefined,
  tokens: number | undefined,
): number[] {
  if (!tokens || tokens < SPEED_MIN_TOKENS || !(tokensPerSecond! > 0)) {
    return samples;
  }
  return [...samples, tokensPerSecond!].slice(-SPEED_SAMPLES);
}

/** La médiane quand elle est sous le seuil, sinon null. */
export function tooSlow(samples: number[], minSpeed: number): number | null {
  if (samples.length < SPEED_SAMPLES) return null;
  const m = median(samples);
  return m < minSpeed ? m : null;
}
