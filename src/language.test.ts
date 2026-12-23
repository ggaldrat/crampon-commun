import {describe, expect, it, vi} from 'vitest';
import {
  isThinkingModel,
  languageNote,
  MIN_SPEED,
  prepareTurn,
  questionLanguage,
  wikipediaQuery,
} from '../index';

describe('langue de la question (essai 12)', () => {
  it('reconnaît l’anglais sur un appareil en français', () => {
    expect(questionLanguage('How does a pump work?', 'fr-FR')).toBe('en');
    expect(questionLanguage('What is 15% of 80?', 'fr-FR')).toBe('en');
    expect(questionLanguage('What time is it in Tokyo?', 'fr-FR')).toBe('en');
  });
  it('reconnaît le français sur un appareil en anglais', () => {
    expect(questionLanguage('Combien font 15 % de 80 ?', 'en-US')).toBe('fr');
    expect(questionLanguage('Quelle heure est-il à Tokyo ?', 'en-US')).toBe(
      'fr',
    );
    expect(questionLanguage('Comment fonctionne une pompe ?', 'en-US')).toBe(
      'fr',
    );
  });
  it('sans mots, la langue de l’appareil', () => {
    expect(questionLanguage('2^10', 'fr-FR')).toBe('fr');
    expect(questionLanguage('5/8', 'en-GB')).toBe('en');
  });
  it('donne la consigne de langue', () => {
    expect(languageNote('en')).toBe(
      'The question is in English: answer in English.',
    );
  });
  it('cherche « pump » seul, sur le Wikipédia anglais', async () => {
    expect(wikipediaQuery('How does a pump work?')).toBe('pump');
    const f = vi.fn().mockResolvedValue({query: {pages: []}});
    const p = await prepareTurn('How does a pump work?', {
      device: 'phone',
      locale: 'fr-FR',
      fetchJson: f,
    });
    expect(f.mock.calls[0][0]).toMatch(
      /^https:\/\/en\.wikipedia\.org\/.*gsrsearch=pump&/,
    );
    expect(p.notes.at(-1)).toBe(
      'The question is in English: answer in English.',
    );
  });
});

describe('modèles de repli (essai 12)', () => {
  it('reconnaît les modèles qui raisonnent à voix haute', () => {
    expect(
      isThinkingModel(
        'lmstudio-community/LFM2.5-1.2B-Thinking-GGUF/LFM2.5-1.2B-Thinking-Q4_K_M.gguf',
      ),
    ).toBe(true);
    expect(
      isThinkingModel('unsloth/DeepSeek-R1-Distill-Qwen-1.5B-GGUF/x.gguf'),
    ).toBe(true);
    expect(
      isThinkingModel(
        'bartowski/HuggingFaceTB_SmolLM3-3B-GGUF/HuggingFaceTB_SmolLM3-3B-Q4_0.gguf',
      ),
    ).toBe(false);
    expect(isThinkingModel('LiquidAI/LFM3-1_7B-Q4_K_M')).toBe(false);
  });
  it('seuil du téléphone à 5 tok/s', () => {
    expect(MIN_SPEED.phone).toBe(5);
  });
});

describe('consigne de langue seulement quand elle sert', () => {
  const opts = {device: 'computer' as const, locale: 'fr-FR'};
  it('rien pour une question en français sur un appareil en français', async () => {
    expect((await prepareTurn('Bonjour, ça va ?', opts)).notes).toEqual([]);
  });
  it('une consigne pour une question sans mots', async () => {
    expect((await prepareTurn('2^10', opts)).notes).toEqual([
      'The question is in French: answer in French.',
    ]);
  });
  it('une consigne à côté de la note d’heure (en anglais)', async () => {
    const p = await prepareTurn('Quelle heure est-il à Tokyo ?', opts);
    expect(p.notes.at(-1)).toBe('The question is in French: answer in French.');
  });
});
