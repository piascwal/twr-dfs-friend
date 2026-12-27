/* Protocole Wi-Fi du jeu : identité lan-kit, annonces, messages, et leur validation.
   Tout ce qui arrive du réseau est suspect : chaque message est vérifié et borné. */
import { TEXTE_SUR, type AppLan } from '@piascwal/lan-kit';
import { LISTE_HEROS } from '../donnees/heros';
import { CHOIX_PAR_PALIER, OBJETS, RECHERCHES, PALIERS_TALENTS } from '../donnees/progression';
import { TAILLE_CARTE } from '../donnees/reglages';
import { NB_EMPLACEMENTS } from '../simulation/carte';
import { CONSTRUCTIBLES } from '../donnees/batiments';
import type { Commande, Siege, TypeBatiment } from '../simulation/types';

/** Augmenter `version` à chaque changement de protocole : deux versions différentes ne se voient pas. */
export const APP: AppLan = { id: 'twr-dfs-friend', version: 18 };
export const JOUEURS_MAX = 4;

export interface ContenuAnnonce {
  nom: string;
  joueurs: number;
  version: string;
}

export interface PlaceSalon {
  nom: string;
  heros: string;
  ia: boolean;
  version: string;
}

/** Messages de l'invité vers l'hôte. */
export type MessageInvite =
  { t: 'salut'; nom: string; heros: string; version: string } | { t: 'cmd'; c: Commande };

/** Messages de l'hôte vers les invités (l'état de la partie passe par `etat`, validé à part). */
export type MessageHote =
  { t: 'salon'; places: PlaceSalon[]; siege: Siege } | { t: 'debut'; siege: Siege } | { t: 'refus' };

const VERSION_SURE = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;
const HEROS_IDS = new Set(LISTE_HEROS.map((h) => h.id));

const objet = (o: unknown): Record<string, unknown> | null =>
  o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : null;

const nombreBorne = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;

export function valideAnnonce(o: Record<string, unknown>): ContenuAnnonce | null {
  const joueurs = nombreBorne(o.joueurs, 1, JOUEURS_MAX);
  if (typeof o.nom !== 'string' || !TEXTE_SUR.test(o.nom) || joueurs === null) return null;
  if (typeof o.version !== 'string' || !VERSION_SURE.test(o.version)) return null;
  return { nom: o.nom, joueurs: Math.round(joueurs), version: o.version };
}

const herosSur = (v: unknown): string | null => (typeof v === 'string' && HEROS_IDS.has(v) ? v : null);

/** Un choix entre 0 et `max` (deux recherches, trois talents). */
const choixSur = (v: unknown, max: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null;

/** Commande d'un invité : le siège est toujours celui de sa liaison, jamais celui qu'il annonce. */
export function valideCommande(o: unknown, siege: Siege): Commande | null {
  const c = objet(o);
  if (!c) return null;
  if (c.type === 'va') {
    const x = nombreBorne(c.x, 0, TAILLE_CARTE);
    const y = nombreBorne(c.y, 0, TAILLE_CARTE);
    return x === null || y === null ? null : { type: 'va', siege, x, y };
  }
  if (c.type === 'capacite' && (c.numero === 0 || c.numero === 1 || c.numero === 2))
    return { type: 'capacite', siege, numero: c.numero };
  if (c.type === 'cible') {
    const id = c.id === null ? null : nombreBorne(c.id, 0, 1e9);
    return id === null && c.id !== null
      ? null
      : { type: 'cible', siege, id: id === null ? null : Math.round(id) };
  }
  if (c.type === 'entraine' || c.type === 'retour' || c.type === 'arrete') return { type: c.type, siege };
  if (c.type === 'point' && (c.voie === 'heros' || c.voie === 'qg'))
    return { type: 'point', siege, voie: c.voie };
  if ((c.type === 'achete' || c.type === 'vend') && OBJETS.some((x) => x.id === c.objet))
    return { type: c.type, siege, objet: String(c.objet) };
  return valideCommandeChoix(c, siege) ?? valideCommandeEmplacement(c, siege);
}

function valideCommandeChoix(c: Record<string, unknown>, siege: Siege): Commande | null {
  const paire = nombreBorne(c.paire, 0, RECHERCHES.length - 1);
  const recherche = choixSur(c.choix, 1);
  if (c.type === 'recherche' && paire !== null && recherche !== null)
    return { type: 'recherche', siege, paire: Math.round(paire), choix: recherche };
  const palier = nombreBorne(c.palier, 0, PALIERS_TALENTS.length - 1);
  const talent = choixSur(c.choix, CHOIX_PAR_PALIER - 1);
  if (c.type === 'talent' && palier !== null && talent !== null)
    return { type: 'talent', siege, palier: Math.round(palier), choix: talent };
  return null;
}

function valideCommandeEmplacement(c: Record<string, unknown>, siege: Siege): Commande | null {
  const emplacement = nombreBorne(c.emplacement, 0, NB_EMPLACEMENTS - 1);
  if (emplacement === null) return null;
  if (c.type === 'construit' && CONSTRUCTIBLES.includes(c.batiment as TypeBatiment))
    return {
      type: 'construit',
      siege,
      emplacement: Math.round(emplacement),
      batiment: c.batiment as TypeBatiment,
    };
  if (c.type === 'ameliore') return { type: 'ameliore', siege, emplacement: Math.round(emplacement) };
  return null;
}

export function valideMessageInvite(o: unknown, siege: Siege): MessageInvite | null {
  const m = objet(o);
  if (!m) return null;
  if (m.t === 'cmd') {
    const c = valideCommande(m.c, siege);
    return c ? { t: 'cmd', c } : null;
  }
  const heros = herosSur(m.heros);
  if (m.t === 'salut' && heros && typeof m.nom === 'string' && TEXTE_SUR.test(m.nom)) {
    const version = typeof m.version === 'string' && VERSION_SURE.test(m.version) ? m.version : '?';
    return { t: 'salut', nom: m.nom, heros, version };
  }
  return null;
}

const siegeSur = (v: unknown): Siege | null => (v === 0 || v === 1 || v === 2 || v === 3 ? v : null);

function validePlace(o: unknown): PlaceSalon | null {
  const p = objet(o);
  const heros = herosSur(p?.heros);
  if (!p || !heros || typeof p.nom !== 'string' || !TEXTE_SUR.test(p.nom)) return null;
  const version = typeof p.version === 'string' && VERSION_SURE.test(p.version) ? p.version : '?';
  return { nom: p.nom, heros, ia: p.ia === true, version };
}

export function valideMessageHote(o: unknown): MessageHote | null {
  const m = objet(o);
  if (!m) return null;
  const siege = siegeSur(m.siege);
  if (m.t === 'refus') return { t: 'refus' };
  if (m.t === 'debut' && siege !== null) return { t: 'debut', siege };
  if (m.t === 'salon' && siege !== null && Array.isArray(m.places) && m.places.length <= JOUEURS_MAX) {
    const places = m.places.map(validePlace);
    if (places.every((p): p is PlaceSalon => p !== null)) return { t: 'salon', places, siege };
  }
  return null;
}
