/** Minuscules sans accents, pour comparer des mots quelle que soit la graphie. */
export const fold = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
