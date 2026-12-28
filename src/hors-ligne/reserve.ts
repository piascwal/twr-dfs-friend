/* Remplit la réserve d'images en silence, pour qu'une partie en solo se joue sans réseau. Rien n'est téléchargé
   pendant une partie (la fluidité d'abord), ni si le joueur a demandé d'économiser ses données. */

const DE_FRONT = 4;
const PAUSE_MS = 1000;
const REESSAI_MS = 30_000;
const ESSAIS = 5;

interface Etat {
  manque: string[];
  total: number;
}

const attends = (ms: number): Promise<void> => new Promise((fini) => setTimeout(fini, ms));

const econome = (): boolean =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Demande au veilleur ce qui manque. */
const inventorie = (veilleur: ServiceWorker): Promise<Etat> =>
  new Promise((fini) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e: MessageEvent<Etat>): void => fini(e.data);
    veilleur.postMessage('manque', [port2]);
  });

/** Le veilleur garde au passage tout ce que la page demande : il suffit de demander. */
async function demande(chemin: string): Promise<void> {
  const r = await fetch(`./${chemin}`, { priority: 'low' }).catch(() => null);
  await r?.arrayBuffer().catch(() => {});
}

/** `libre` dit si on peut télécharger maintenant ; `avance` reçoit la part prête, de 0 à 1. */
export async function remplisReserve(libre: () => boolean, avance: (part: number) => void): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.ready;
  for (let essai = 0; essai < ESSAIS; essai++) {
    const veilleur = navigator.serviceWorker.controller;
    if (veilleur) {
      const { manque, total } = await inventorie(veilleur);
      let reste = manque.length;
      if (!reste) return avance(1);
      if (econome()) return;
      const file = async (): Promise<void> => {
        for (let c = manque.shift(); c; c = manque.shift()) {
          while (!libre()) await attends(PAUSE_MS);
          await demande(c);
          // jamais « prêt » avant la vérification du tour suivant
          avance(Math.min(0.99, 1 - --reste / total));
        }
      };
      await Promise.all(Array.from({ length: DE_FRONT }, file));
      if (!(await inventorie(veilleur)).manque.length) return avance(1);
    }
    await attends(veilleur ? REESSAI_MS : PAUSE_MS);
  }
}
