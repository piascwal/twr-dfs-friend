/* Plantes à cueillir : un héros qui en touche une mûre l'utilise aussitôt, puis elle repousse.
   Smoothie : rend des PV. Tournesol phare : révèle la zone à son équipe. Cactus pétard : fait bondir le
   héros dans le sens où il va (par-dessus les obstacles) et étourdit les ennemis où il retombe. */
import { PLANTES } from '../donnees/reglages';
import { borneCarte, distance } from './carte';
import { relie } from './chemins';
import { eclat, frappeZone } from './combat';
import { bloque } from './terrain';
import type { Etat, Heros, Plante, Vec } from './types';

const COULEURS = { soin: '#ff8fb1', phare: '#ffd23d', petard: '#ff7a3d' };

/** Point d'arrivée du bond : le plus loin possible dans le sens du regard, hors des obstacles. */
function arrivee(h: Heros): Vec {
  const l = Math.hypot(h.regard.x, h.regard.y) || 1;
  for (let d = PLANTES.bond; d > 0; d -= 0.5) {
    const p = {
      x: borneCarte(h.pos.x + (h.regard.x / l) * d),
      y: borneCarte(h.pos.y + (h.regard.y / l) * d),
    };
    // jamais dans une poche fermée par le relief ou l'eau : on doit pouvoir en ressortir à pied
    if (!bloque(p.x, p.y) && relie(p)) return p;
  }
  return h.pos;
}

function cueille(etat: Etat, p: Plante, h: Heros): void {
  p.repousse = PLANTES.repousse;
  eclat(etat, 'plante', p.pos, 1.6, COULEURS[p.sorte], 0.8);
  if (p.sorte === 'soin') {
    h.pv = Math.min(h.pvMax, h.pv + h.pvMax * PLANTES.soin);
    eclat(etat, 'soin', h.pos, 1.4, '#7dffa0', 0.8);
  } else if (p.sorte === 'phare') {
    etat.reveles.push({ siege: h.siege, pos: { ...p.pos }, duree: PLANTES.dureePhare });
  } else {
    h.pos = arrivee(h);
    eclat(etat, 'poussiere', h.pos, 2, '#d9c7a0', 0.6);
    frappeZone(etat, h.siege, h.pos, PLANTES.rayonPetard, { degats: 0, etourdit: PLANTES.etourditPetard });
  }
}

export function agitPlantes(etat: Etat, dt: number): void {
  for (const p of etat.plantes) {
    if (p.repousse > 0) {
      p.repousse = Math.max(0, p.repousse - dt);
      continue;
    }
    const h = etat.heros.find((x) => x.reapparition <= 0 && distance(x.pos, p.pos) < PLANTES.contact);
    if (h) cueille(etat, p, h);
  }
  for (const r of etat.reveles) r.duree -= dt;
  etat.reveles = etat.reveles.filter((r) => r.duree > 0);
}
