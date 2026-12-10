/* Comparaison de versions (semver simple « 1.4.0 ») : sert à proposer la mise à jour. */

const morceaux = (v: string): number[] =>
  v
    .trim()
    .replace(/^v/, '')
    .split('.')
    .map((m) => Number.parseInt(m, 10))
    .map((n) => (Number.isFinite(n) ? n : 0));

/** Négatif si a < b, 0 si égales, positif si a > b. */
export function compareVersions(a: string, b: string): number {
  const x = morceaux(a);
  const y = morceaux(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export const estPlusRecente = (distante: string, locale: string): boolean =>
  compareVersions(distante, locale) > 0;
