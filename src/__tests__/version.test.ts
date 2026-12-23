import {describe, expect, it} from 'vitest';
import {CRAMPON_VERSION} from '../version';

describe('version', () => {
  it('a la forme « majeur.mineur »', () => {
    expect(CRAMPON_VERSION).toMatch(/^\d+\.\d+$/);
  });
});
