/** Contre la vraie API (réseau) : CRAMPON_LIVE=1 npx vitest --run live */
import {it, expect} from 'vitest';
import {prepareTurn} from '../index';

const live = process.env.CRAMPON_LIVE ? it : it.skip;
const fetchJson = async (
  url: string,
  init: {headers: Record<string, string>},
) => (await fetch(url, {headers: init.headers})).json();

live.each([
  ['Comment fonctionne une pompe ?', 'Pompe'],
  ['Qui a écrit "Le Petit Prince" ?', 'Le Petit Prince'],
  ['Qui a chanté "Let it be" ?', 'Let It Be'],
  ["Quelle est la capitale de l'Australie ?", 'Canberra'],
])(
  '« %s » trouve « %s »',
  async (q, title) => {
    const p = await prepareTurn(q, {
      device: 'computer',
      locale: 'fr-FR',
      fetchJson,
    });
    expect(p.notes.join('\n')).toContain(title);
  },
  20000,
);

live(
  'un seul article, et la pompe explique son énergie (au-delà de la définition)',
  async () => {
    const p = await prepareTurn('Comment fonctionne une pompe ?', {
      device: 'computer',
      locale: 'fr-FR',
      fetchJson,
    });
    expect(p.links).toEqual(['https://fr.wikipedia.org/wiki/Pompe']);
    const note = p.notes.join('\n');
    expect(note).not.toContain('Pompe à chaleur');
    expect(note).toContain('moteur électrique');
    console.log(note);
  },
  20000,
);
