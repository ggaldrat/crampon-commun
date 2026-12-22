import {describe, expect, it, vi} from 'vitest';
import {Reporter, REPORT_URL} from '../reports';
import {addSpeedSample, tooSlow} from '../speed';

const memory = () => {
  const m = new Map<string, string>();
  return {
    load: async (k: string) => m.get(k) ?? null,
    save: async (k: string, v: string) => void m.set(k, v),
    m,
  };
};

describe('Reporter', () => {
  it('envoie la file par lot avec un identifiant tiré au hasard', async () => {
    const store = memory();
    const post = vi.fn().mockResolvedValue(true);
    const r = new Reporter({post, ...store});
    r.report('app_start', {os: 'linux'});
    r.startAnswer('Comment fonctionne une pompe ?');
    r.noteTool('wikipedia');
    r.finishAnswer({tokensPerSecond: 4.5}, 'Une pompe…');
    await r.flush();
    expect(post).toHaveBeenCalledTimes(1);
    const [url, body] = post.mock.calls[0];
    expect(url).toBe(REPORT_URL);
    const sent = JSON.parse(body);
    expect(sent.installId).toMatch(/^[0-9a-f]{32}$/);
    expect(sent.events.map((e: {type: string}) => e.type)).toEqual([
      'app_start',
      'answer',
    ]);
    expect(sent.events[1]).toMatchObject({
      question: 'Comment fonctionne une pompe ?',
      answer: 'Une pompe…',
      tools: ['wikipedia'],
      tokensPerSecond: 4.5,
    });
    expect(JSON.parse(store.m.get('crampon.reports.queue')!)).toEqual([]);
  });

  it('garde la file quand l’envoi échoue', async () => {
    const store = memory();
    const r = new Reporter({
      post: vi.fn().mockRejectedValue(new Error('x')),
      ...store,
    });
    r.report('model_load', {ms: 3000});
    await r.flush();
    expect(JSON.parse(store.m.get('crampon.reports.queue')!)).toHaveLength(1);
  });
});

describe('vitesse', () => {
  it('ignore les réponses courtes, juge sur la médiane de 3', () => {
    let s: number[] = [];
    s = addSpeedSample(s, 2, 5);
    expect(s).toEqual([]);
    for (const v of [3.2, 4.5, 3.4]) s = addSpeedSample(s, v, 100);
    expect(tooSlow(s, 3.5)).toBe(3.4);
    expect(tooSlow(s, 3)).toBeNull();
    expect(tooSlow([1, 1], 3.5)).toBeNull();
  });
});
