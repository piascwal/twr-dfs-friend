/* Les portraits des héros, photographiés dans la vitrine une seule fois puis gardés par l'appareil jusqu'à
   la version suivante du jeu. */
import { LISTE_HEROS } from '../donnees/heros';
import { ecris, lis } from '../moteur/stockage';
import type { Vitrine } from './vitrine';

const CLE = 'tdf-portraits';
const COTE = 256;

export class Portraits {
  private readonly images: Record<string, string>;
  /** Prévenu à chaque nouveau portrait. */
  surNouveau: ((id: string) => void) | null = null;

  constructor(private readonly vitrine: Vitrine) {
    const garde = lis<{ version: string; images: Record<string, string> }>(CLE, { version: '', images: {} });
    this.images = garde.version === __VERSION__ ? garde.images : {};
  }

  de(id: string): string | null {
    return this.images[id] ?? null;
  }

  /** Tire ce portrait s'il manque. */
  async tire(id: string): Promise<void> {
    if (this.images[id]) return;
    await this.vitrine.charge(id);
    const image = this.vitrine.portrait(id, COTE);
    if (!image) return;
    this.images[id] = image;
    ecris(CLE, { version: __VERSION__, images: this.images });
    this.surNouveau?.(id);
  }

  /** Tire tous les portraits qui manquent, l'un après l'autre, sans bloquer le menu. */
  async tous(): Promise<void> {
    for (const h of LISTE_HEROS) await this.tire(h.id);
  }
}
