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
import * as decor from './decor';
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

/** Une sculpture par palier : « forge-0 », « forge-1 », « forge-2 ». */
function paliers(nom: string, f: (p: Palier) => Sculpture): Record<string, () => Sculpture> {
  return Object.fromEntries(([0, 1, 2] as const).map((p) => [`${nom}-${p}`, () => f(p)]));
}

export const SCULPTURES: Record<string, () => Sculpture> = {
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
