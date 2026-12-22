import {describe, it, expect} from 'vitest';
import {
  THEMES,
  formatDuration,
  formatReplyMeta,
  formatSize,
  toolChip,
  bestFor,
  toolCallChip,
} from '../index';

describe('interface commune', () => {
  it('formate la durée', () => {
    expect(formatDuration(48_200)).toBe('48 s');
    expect(formatDuration(72_000)).toBe('1 min 12 s');
    expect(formatDuration(180_000)).toBe('3 min');
  });
  it('formate la ligne sous la réponse', () => {
    expect(formatReplyMeta(48_000, 4.96)).toBe('48 s · 5 tok/s');
    expect(formatReplyMeta(18_000, 4.4)).toBe('18 s · 4.4 tok/s');
    expect(formatReplyMeta(undefined, 12.6)).toBe('13 tok/s');
    expect(formatReplyMeta(9_000)).toBe('9 s');
  });
  it('formate la taille', () => {
    expect(formatSize(2.7e9)).toBe('2.7 GB');
    expect(formatSize(640e6)).toBe('640 MB');
  });
  it('écrit la pastille d’un outil', () => {
    expect(toolChip('calculate', '80 × 15% = 12')).toBe(
      'Calculator · 80 × 15% = 12',
    );
    expect(toolChip('wikipedia')).toBe('Wikipedia');
    expect(toolChip('datetime', 'x'.repeat(60)).length).toBeLessThan(60);
  });
  it('a les mêmes clés de thème en clair et en sombre', () => {
    expect(Object.keys(THEMES.dark).sort()).toEqual(
      Object.keys(THEMES.light).sort(),
    );
    expect(bestFor('computer')).toBe('Best for this computer');
  });
});

describe('pastilles des outils appelés', () => {
  it('reprend le calcul, le lieu ou la recherche', () => {
    expect(
      toolCallChip('calculate', {expression: '80 * 15%'}, '80 * 15% = 12'),
    ).toBe('Calculator · 80 * 15% = 12');
    expect(toolCallChip('datetime', {timezone: 'America/New_York'})).toBe(
      'Time · New York',
    );
    expect(toolCallChip('wikipedia', {query: 'pompe'})).toBe(
      'Wikipedia · pompe',
    );
    expect(toolCallChip('datetime', {})).toBe('Time');
  });
});
