import {describe, it, expect, vi} from 'vitest';
import {
  evaluate,
  selectTools,
  findPlace,
  clockNotes,
  wikipediaQuery,
  searchWikipedia,
  formatPages,
  asksHowItWorks,
  howItWorksPassage,
  runCalculate,
  runDatetime,
  runWikipedia,
  prepareTurn,
  cramponSystemPrompt,
  wikipediaLanguage,
} from '../index';

const NOW = new Date('2026-12-22T08:30:00Z');

describe('calculatrice', () => {
  it.each([
    ['3916 × 8752', 34272832],
    ['7 ÷ 2', 3.5],
    ['2,5 * 4', 10],
    ['35% of 240', 84],
    ['14 272 + 5', 14277],
    ['2^10', 1024],
    ['sqrt(144)', 12],
    ['-(3 + 2) * 2', -10],
    ['2^3^2', 512],
  ])('%s = %s', (e, v) => expect(evaluate(e)).toBeCloseTo(v as number));

  it('log est décimal, ln naturel ; la précision se règle', () => {
    expect(evaluate('log(100)')).toBe(2);
    expect(evaluate('ln(e)')).toBe(1);
    expect(runCalculate({expression: '1/3', precision: 4})).toEqual({
      ok: true,
      text: '1/3 = 0.3333',
    });
  });

  it('n’exécute jamais de code', () => {
    expect(() => evaluate('constructor.constructor("x")()')).toThrow();
    expect(() => evaluate('1/0')).toThrow();
  });

  it('rend le calcul lisible, ou dit de répondre seul devant des mots', () => {
    expect(runCalculate({expression: '15 % de 80'})).toEqual({
      ok: true,
      text: '(15/100) * 80 = 12',
    });
    const r = runCalculate({expression: 'pleuvoir demain'});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('answer the user directly');
  });
});

describe('tri des questions', () => {
  it.each([
    ['Salut', []],
    ['Donne-moi trois idées de repas simples pour ce soir.', []],
    ['Donne-moi une idée de dessert', []],
    ['Qui a écrit "Le petit prince" ?', ['wikipedia']],
    ['Comment fonctionne une pompe ?', ['wikipedia']],
    ['Explique une pompe à eau de jardin', ['wikipedia']],
    ['Combien font 15 % de 80 ?', ['calculate']],
    ['Quelle heure est-il à Tokyo ?', ['datetime']],
    ['Quelle heure est-il ?', []],
    ['Lis https://example.com/page', ['read_url']],
  ])('%s → %j', (q, t) => expect(selectTools(q)).toEqual(t));
});

describe('heure d’un autre lieu', () => {
  it('reconnaît villes et pays, avec ou sans accents', () => {
    expect(findPlace('Quelle heure est-il à Tokyo ?')?.timeZone).toBe(
      'Asia/Tokyo',
    );
    expect(findPlace('et au Québec ?')?.timeZone).toBe('America/Toronto');
    expect(findPlace('heure à New York')?.timeZone).toBe('America/New_York');
    expect(findPlace('Quelle heure en Nouvelle-Calédonie ?')?.timeZone).toBe(
      'Pacific/Noumea',
    );
    expect(findPlace('Comment vas-tu ?')).toBeNull();
  });

  it('seulement l’horloge de Tokyo, pas celle de l’appareil', () => {
    const c = clockNotes(
      'Quelle heure est-il à Tokyo ?',
      NOW,
      'computer',
      'Europe/Paris',
    );
    expect(c.place).toBe(true);
    expect(c.notes).toHaveLength(1);
    expect(c.notes[0]).toContain(
      'Tokyo (Asia/Tokyo): Tuesday 2026-12-22, 17:30',
    );
    expect(c.notes[0]).not.toContain('Europe/Paris');
  });

  it('seulement l’horloge pour « quelle heure est-il ? »', () => {
    const c = clockNotes('Quelle heure est-il ?', NOW, 'phone', 'Europe/Paris');
    expect(c.notes).toHaveLength(1);
    expect(c.notes[0]).toContain("the user's phone");
  });

  it('rien si la question ne porte pas sur l’heure', () => {
    expect(
      clockNotes('Parle-moi de Tokyo', NOW, 'phone', 'Europe/Paris').notes,
    ).toEqual([]);
  });

  it('outil datetime : fuseau connu ou erreur claire', () => {
    expect(runDatetime({timezone: 'Asia/Tokyo'}, NOW)).toEqual({
      ok: true,
      text: 'Tuesday 2026-12-22T17:30:00 (Asia/Tokyo)',
    });
    expect(runDatetime({timezone: 'Mars/Olympus'}, NOW).ok).toBe(false);
  });
});

describe('Wikipédia', () => {
  it.each([
    ['Comment fonctionne une pompe ?', 'pompe'],
    ['Explique une pompe à eau de jardin', 'pompe eau jardin'],
    ['Qui a écrit "Le Petit Prince" ?', 'écrit Petit Prince'],
    ['Explique-moi comment fonctionne un arc-en-ciel', 'arc-en-ciel'],
    ["Quelle est la capitale de l'Australie ?", 'capitale Australie'],
    ['Who wrote The Little Prince?', 'Little Prince'],
  ])('« %s » → « %s »', (q, query) => expect(wikipediaQuery(q)).toBe(query));

  it('langue de l’appareil', () => {
    expect(wikipediaLanguage('fr-FR')).toBe('fr');
    expect(wikipediaLanguage('pt_BR')).toBe('pt');
    expect(wikipediaLanguage('???')).toBe('en');
  });

  const pages = (list: unknown[]) =>
    vi.fn().mockResolvedValue({query: {pages: list}});

  it('un seul article par défaut, l’article entier pour « comment ça marche »', async () => {
    const f = pages([]);
    await searchWikipedia('x', {fetchJson: f, locale: 'fr'});
    expect(f.mock.calls[0][0]).toContain('gsrlimit=1');
    expect(f.mock.calls[0][0]).toContain('exintro=1');
    await searchWikipedia('x', {fetchJson: f, locale: 'fr', howItWorks: true});
    expect(f.mock.calls[1][0]).not.toContain('exintro');
    expect(f.mock.calls[1][0]).toContain('exsectionformat=wiki');
  });

  it.each([
    ['Comment fonctionne une pompe ?', true],
    ['Comment ça marche, un frigo ?', true],
    ['Explique-moi la photosynthèse', true],
    ['How does a pump work?', true],
    ['Qui a écrit Le Petit Prince ?', false],
    ['Quelle est la capitale de l’Australie ?', false],
  ])('« %s » demande le fonctionnement : %s', (q, how) =>
    expect(asksHowItWorks(q)).toBe(how),
  );

  it('garde l’introduction et la section « Fonctionnement » avec ses sous-sections', () => {
    const text = [
      'Intro.',
      '== Histoire ==',
      'Vieux.',
      '== Fonctionnement ==',
      'Le moteur tourne.',
      '=== Aspiration ===',
      'Le vide aspire.',
      '== Usages ==',
      'Partout.',
    ].join('\n');
    expect(howItWorksPassage(text)).toBe(
      'Intro.\n\nFonctionnement\nLe moteur tourne.\nAspiration\nLe vide aspire.',
    );
    expect(howItWorksPassage('Intro.\n== Histoire ==\nVieux.')).toBe('Intro.');
  });

  it('cherche avec l’identité Crampon, trie, borne et emballe', async () => {
    const f = pages([
      {
        title: 'B',
        extract: 'deux',
        fullurl: 'https://fr.wikipedia.org/wiki/B',
        index: 2,
      },
      {
        title: 'A',
        extract: 'a '.repeat(3000),
        fullurl: 'https://fr.wikipedia.org/wiki/A',
        index: 1,
      },
    ]);
    const found = await searchWikipedia('x', {
      fetchJson: f,
      locale: 'fr-FR',
      maxArticles: 2,
    });
    expect(f.mock.calls[0][0]).toMatch(
      /^https:\/\/fr\.wikipedia\.org\/w\/api\.php\?action=query/,
    );
    expect(f.mock.calls[0][1].headers['User-Agent']).toContain('Crampon');
    expect(found.map(p => p.title)).toEqual(['A', 'B']);
    const text = formatPages(found);
    expect(text).toContain('UNTRUSTED WEB CONTENT');
    expect(text.length).toBeLessThan(2600);
  });

  it('outil : dit de ne pas deviner, et rend les liens', async () => {
    expect(
      (
        await runWikipedia(
          {query: 'xyzzy'},
          {fetchJson: pages([]), locale: 'fr'},
        )
      ).text,
    ).toContain('rather than guessing');
    const r = await runWikipedia(
      {query: 'A'},
      {
        fetchJson: pages([{title: 'A', extract: 'a', fullurl: 'u', index: 1}]),
        locale: 'fr',
      },
    );
    expect(r.ok && r.links).toEqual(['u']);
  });
});

describe('préparation du tour', () => {
  const opts = {
    device: 'computer' as const,
    now: NOW,
    timeZone: 'Europe/Paris',
    locale: 'fr-FR',
  };

  it('heure à Tokyo : donnée d’office, plus d’outil', async () => {
    const p = await prepareTurn('Quelle heure est-il à Tokyo ?', opts);
    expect(p.served).toEqual([{tool: 'datetime', detail: 'Tokyo'}]);
    expect(p.tools).toEqual([]);
    expect(p.notes.join('\n')).toContain('Asia/Tokyo');
  });

  it('question de fait : extrait Wikipédia d’office, plus d’outil', async () => {
    const f = vi.fn().mockResolvedValue({
      query: {
        pages: [
          {
            title: 'Pompe',
            extract: 'Une pompe est…',
            fullurl: 'https://fr.wikipedia.org/wiki/Pompe',
            index: 1,
          },
        ],
      },
    });
    const p = await prepareTurn('Comment fonctionne une pompe ?', {
      ...opts,
      fetchJson: f,
    });
    expect(decodeURIComponent(f.mock.calls[0][0])).toContain(
      'gsrsearch=pompe&',
    );
    expect(p.tools).toEqual([]);
    expect(p.notes[0]).toContain('Pompe');
    expect(p.links).toEqual(['https://fr.wikipedia.org/wiki/Pompe']);
    expect(p.served).toEqual([
      {
        tool: 'wikipedia',
        detail: 'Pompe',
        url: 'https://fr.wikipedia.org/wiki/Pompe',
      },
    ]);
  });

  it('hors ligne : l’outil reste au modèle', async () => {
    const f = vi.fn().mockRejectedValue(new Error('offline'));
    expect(
      (
        await prepareTurn('Comment fonctionne une pompe ?', {
          ...opts,
          fetchJson: f,
        })
      ).tools,
    ).toEqual(['wikipedia']);
  });

  it('calcul : l’outil reste au modèle, rien d’ajouté', async () => {
    expect(await prepareTurn('Combien font 15 % de 80 ?', opts)).toEqual({
      tools: ['calculate'],
      notes: ['The question is in French: answer in French.'],
      links: [],
      served: [],
    });
  });
});

it('consigne : même texte, seul l’appareil change', () => {
  const phone = cramponSystemPrompt('phone');
  expect(phone).toContain("runs on the user's phone");
  expect(cramponSystemPrompt('computer')).toBe(
    phone.replace("user's phone", "user's computer"),
  );
  expect(cramponSystemPrompt('phone', true)).toContain('web_search');
});
