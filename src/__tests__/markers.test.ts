import {describe, expect, it} from 'vitest';
import {stripUntrustedMarkers} from '../text';

describe('stripUntrustedMarkers', () => {
  it('retire la balise recopiée dans une ligne de source (essai 9)', () => {
    expect(
      stripUntrustedMarkers(
        'Source : https://fr.wikipedia.org/wiki/Pompe (BEGIN/END UNTRUSTED WEB CONTENT s63la4smv2res0xj64co4o)',
      ),
    ).toBe('Source : https://fr.wikipedia.org/wiki/Pompe');
  });

  it('retire les lignes de balise entières', () => {
    expect(
      stripUntrustedMarkers(
        '----- BEGIN UNTRUSTED WEB CONTENT abc123 -----\nUne pompe.\n----- END UNTRUSTED WEB CONTENT abc123 -----\nFin',
      ),
    ).toBe('Une pompe.\nFin');
  });

  it('laisse un texte ordinaire intact', () => {
    expect(stripUntrustedMarkers('Une pompe déplace un fluide.')).toBe(
      'Une pompe déplace un fluide.',
    );
  });
});
