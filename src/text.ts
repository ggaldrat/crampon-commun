/** Minuscules sans accents, pour comparer des mots quelle que soit la graphie. */
export const fold = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Retire d'une réponse les balises qui entourent le contenu web (« BEGIN/END
 * UNTRUSTED WEB CONTENT <nonce> ») quand le modèle les recopie (essai 9).
 */
export function stripUntrustedMarkers(text: string): string {
  return text
    .replace(/^[ \t]*-*[ \t]*(BEGIN|END) UNTRUSTED WEB CONTENT[^\n]*\n?/gm, '')
    .replace(
      /[ \t]*\(?(?:BEGIN\/END|BEGIN|END) UNTRUSTED WEB CONTENT(?: [a-z0-9]+)?(?: markers?)?\)?/gi,
      '',
    )
    .replace(/UNTRUSTED-WEB-CONTENT/g, '');
}
