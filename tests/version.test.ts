import { describe, expect, it } from 'vitest';
import { compareVersions, estPlusRecente } from '../src/moteur/version';

describe('versions', () => {
  it('compare chaque nombre, pas le texte', () => {
    expect(compareVersions('1.10.0', '1.9.3')).toBeGreaterThan(0);
    expect(compareVersions('v0.1.0', '0.1.0')).toBe(0);
    expect(compareVersions('0.1', '0.1.1')).toBeLessThan(0);
  });
  it('ne propose la mise à jour que pour une version plus récente', () => {
    expect(estPlusRecente('0.2.0', '0.1.9')).toBe(true);
    expect(estPlusRecente('0.1.0', '0.1.0')).toBe(false);
  });
});
