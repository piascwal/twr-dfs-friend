/* Installer le jeu sur l'écran d'accueil : l'invitation d'Android et des ordinateurs, la marche à suivre sur iPhone. */

interface Invitation extends Event {
  prompt(): Promise<unknown>;
}

/** Vrai si le jeu a été ouvert depuis son icône (noté à l'ouverture : le plein écran y ressemble ensuite). */
export const INSTALLE =
  typeof matchMedia === 'function' &&
  (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

const surIphone = (): boolean =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

let invitation: Invitation | null = null;

/** Comment installer ici : par l'invitation du navigateur, à la main (iPhone), ou pas du tout. */
export const moyenInstaller = (): 'invitation' | 'main' | null => {
  if (INSTALLE) return null;
  if (invitation) return 'invitation';
  return surIphone() ? 'main' : null;
};

export function surveilleInstallation(change: () => void): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    invitation = e as Invitation;
    change();
  });
  window.addEventListener('appinstalled', () => {
    invitation = null;
    change();
  });
  // le navigateur ne videra pas la réserve d'un jeu installé
  if (INSTALLE) void navigator.storage?.persist?.().catch(() => false);
}

export async function installe(): Promise<void> {
  const i = invitation;
  invitation = null; // une invitation ne sert qu'une fois
  await i?.prompt();
}
