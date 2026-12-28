/* Le jeu gardé sur l'appareil se met à jour en deux temps : le nouveau veilleur télécharge tout, puis prend la
   relève, et la page se recharge. On ne recharge jamais sous les doigts du joueur. */

const PATIENCE_MS = 20_000;

const veilleurs = (): ServiceWorkerContainer | null =>
  import.meta.env.PROD && 'serviceWorker' in navigator ? navigator.serviceWorker : null;

/** Se résout quand ce veilleur a tout téléchargé ; faux s'il a échoué. */
const pret = (v: ServiceWorker): Promise<boolean> =>
  new Promise((fini) => {
    const regarde = (): void => {
      if (v.state === 'installed' || v.state === 'activated') fini(true);
      if (v.state === 'redundant') fini(false);
    };
    v.addEventListener('statechange', regarde);
    regarde();
  });

function releve(v: ServiceWorker): void {
  veilleurs()?.addEventListener('controllerchange', () => location.reload(), { once: true });
  v.postMessage('releve');
}

/** Rien touché depuis l'ouverture : on peut passer à la nouvelle version sans déranger. */
const intact = (): boolean => !navigator.userActivation?.hasBeenActive;

/** Installe le veilleur ; une version plus récente trouvée dès l'ouverture est prise aussitôt. */
export async function inscrisVeilleur(): Promise<void> {
  const v = veilleurs();
  if (!v) return;
  try {
    const inscription = await v.register('./sw.js', { updateViaCache: 'none' });
    const prends = async (nouveau: ServiceWorker | null): Promise<void> => {
      // premier passage : personne ne veillait encore, il n'y a rien à remplacer
      if (!nouveau || !v.controller) return;
      if ((await pret(nouveau)) && intact()) releve(nouveau);
    };
    inscription.addEventListener('updatefound', () => void prends(inscription.installing));
    await prends(inscription.waiting);
    // sans attendre la vérification du navigateur, qui vient quand elle veut
    await inscription.update();
  } catch {
    // pas de réseau, navigation privée ou stockage refusé : on joue avec ce qu'on a
  }
}

/** Le bouton « Mettre à jour » : va chercher la version publiée, puis recharge la page. */
export async function metsAJour(): Promise<void> {
  const secours = setTimeout(() => location.reload(), PATIENCE_MS);
  const inscription = await veilleurs()?.getRegistration();
  await inscription?.update().catch(() => {});
  const nouveau = inscription?.waiting ?? inscription?.installing;
  if (nouveau && (await pret(nouveau))) return releve(nouveau);
  clearTimeout(secours);
  location.reload();
}
