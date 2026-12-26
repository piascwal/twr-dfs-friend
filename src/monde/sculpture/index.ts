/* Les sculptures du jeu, par identifiant. */
import {
  citadelle,
  forge,
  halle,
  observatoire,
  piedestal,
  portail,
  tour,
  tresor,
  type Palier,
} from './batiments';
import { lolo, roro, roulie, soso, tom } from './heros-distance';
import { bubu, clem, elo, jbm, mat } from './heros-melee';
import * as decor from './decor';
import { indianne, jbg, roulian } from './heros-soutien';
import { marin } from './marin';
import { brute, cigale, phenix, rodeur, taureau, titan } from './monstres';
import {
  autel,
  coffre,
  emplacement,
  epineux,
  floraison,
  gravats,
  obelisque,
  phare,
  pic,
  roc,
  taniere,
} from './objets';
import type { Sculpture } from './sculpture';
import { arcaniste, colosse, garde } from './troupes';

/** Une sculpture par palier : « forge-0 », « forge-1 », « forge-2 ». */
function paliers(nom: string, f: (p: Palier) => Sculpture): Record<string, () => Sculpture> {
  return Object.fromEntries(([0, 1, 2] as const).map((p) => [`${nom}-${p}`, () => f(p)]));
}

export const SCULPTURES: Record<string, () => Sculpture> = {
  mat,
  bubu,
  jbm,
  clem,
  elo,
  roulie,
  lolo,
  'mar-1': marin,
  roro,
  soso,
  tom,
  jbg,
  roulian,
  indianne,
  garde,
  arcaniste,
  colosse,
  rodeur,
  brute,
  titan,
  phenix,
  taureau,
  cigale,
  ...paliers('citadelle', citadelle),
  ...paliers('forge', forge),
  ...paliers('tresor', tresor),
  ...paliers('halle', halle),
  ...paliers('portail', portail),
  ...paliers('observatoire', observatoire),
  ...paliers('piedestal', piedestal),
  ...paliers('vigie', (p) => tour(p, false)),
  tour: () => tour(2, true),
  obelisque,
  taniere,
  coffre,
  floraison,
  phare,
  epineux,
  autel,
  emplacement,
  gravats,
  ...decor,
  pic,
  roc,
};
