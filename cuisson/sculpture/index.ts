/* Les sculptures du jeu, par identifiant. */
import { citadelle, forge, halle, tresor } from './batiments';
import { maison, observatoire, piedestal, portail, tour, vigie } from './batiments-2';
import type { Niveau } from './niveaux';
import { araignee } from './araignee';
import { brute, loup } from './betes';
import { dragon, dragonnet } from './dragon';
import * as decor from './decor';
import {
  autel,
  coffre,
  emplacement,
  epineux,
  floraison,
  fontaine,
  fontaineVide,
  gravats,
  obelisque,
  phare,
  pic,
  roc,
  taniere,
} from './objets';
import type { Sculpture } from './sculpture';

/** Une sculpture par niveau : « forge-n1 » à « forge-n5 ». */
function niveaux(nom: string, f: (n: Niveau) => Sculpture, max: Niveau = 5): Record<string, () => Sculpture> {
  const tous = ([1, 2, 3, 4, 5] as const).filter((n) => n <= max);
  return Object.fromEntries(tous.map((n) => [`${nom}-n${n}`, () => f(n)]));
}

export const SCULPTURES: Record<string, () => Sculpture> = {
  ...niveaux('citadelle', citadelle, 4),
  ...niveaux('forge', forge),
  ...niveaux('tresor', tresor),
  ...niveaux('halle', halle),
  ...niveaux('portail', portail),
  ...niveaux('observatoire', observatoire),
  ...niveaux('piedestal', piedestal),
  ...niveaux('vigie', vigie),
  'maison-n2': () => maison(2),
  'maison-n3': () => maison(3),
  'maison-n4': () => maison(4),
  tour,
  obelisque,
  taniere,
  coffre,
  floraison,
  fontaine,
  'fontaine-vide': fontaineVide,
  phare,
  epineux,
  autel,
  emplacement,
  gravats,
  ...decor,
  pic,
  roc,
  loup,
  brute,
  araignee,
  dragonnet,
  dragon,
};
