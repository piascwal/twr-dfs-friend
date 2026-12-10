/* Vérifie en tâche de fond si une version plus récente est publiée (version.json).
   Jamais bloquant : hors ligne ou en erreur, on ne dit rien et on joue avec la version chargée. */
import { estPlusRecente } from './version';

const DELAI_MS = 4000;
const PERIODE_MS = 10 * 60_000;

async function versionPubliee(): Promise<string | null> {
  const abandon = new AbortController();
  const minuteur = setTimeout(() => abandon.abort(), DELAI_MS);
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store', signal: abandon.signal });
    if (!r.ok) return null;
    const json = (await r.json()) as { version?: unknown };
    return typeof json.version === 'string' ? json.version : null;
  } catch {
    return null;
  } finally {
    clearTimeout(minuteur);
  }
}

/** Appelle `surNouvelle` dès qu'une version plus récente que `locale` est trouvée. */
export function surveilleMiseAJour(locale: string, surNouvelle: (version: string) => void): void {
  const verifie = async (): Promise<void> => {
    const distante = await versionPubliee();
    if (distante && estPlusRecente(distante, locale)) surNouvelle(distante);
  };
  void verifie();
  setInterval(() => void verifie(), PERIODE_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void verifie();
  });
}
