// Types du générateur de questions du test de QI (qi_gen.js, copie conforme du site AffectionPlus).
export type DomaineQi = 'mat' | 'num' | 'ana' | 'rot';
/** Case de matrice : forme 0..4, nombre 1..5, remplissage 0..2 (vide, rayé, plein), taille 0..2. */
export type CaseMat = { f: number; n: number; r: number; t: number };
/** Figure d'analogie : forme 0..3, orientation 0..3 (quarts de tour), plein 0|1, points 0..4, grande 0|1. */
export type FigAna = { f: number; o: number; p: number; d: number; g: number };
/** Forme de rotation mentale : liste de carrés [x, y]. */
export type Polyomino = [number, number][];

// diff = difficulté a priori (logistique) ; jamais « b », qui est la figure B des analogies
type Base = { dom: DomaineQi; niveau: number; diff: number; n: number; bonne: number };
export type ItemMat = Base & { type: 'mat'; cases: CaseMat[]; options: CaseMat[]; regle: Record<string, string> };
export type ItemNum = Base & { type: 'num'; termes: number[]; options: number[]; regle: { sorte: string; p: Record<string, number> } };
export type ItemAna = Base & { type: 'ana'; a: FigAna; b: FigAna; c: FigAna; options: FigAna[]; regle: { ops: string[] } };
export type ItemRot = Base & { type: 'rot'; modele: Polyomino; options: Polyomino[]; regle: { quart: number } };
export type ItemQi = ItemMat | ItemNum | ItemAna | ItemRot;

export type ScoreQi = { qi: number; bas: number; haut: number; centile: number; justes: number; total: number; theta: number };

declare const G: {
  VERSION: number;
  DOMAINES: DomaineQi[];
  PAR_DOMAINE: number;
  /** Durée totale en secondes (25 minutes). */
  DUREE: number;
  generer(graine: number): ItemQi[];
  score(items: ItemQi[], reponses: number[]): ScoreQi;
  parDomaine(items: ItemQi[], reponses: number[]): (ScoreQi & { dom: DomaineQi })[];
  estimer(items: ItemQi[], justes: boolean[]): { theta: number; et: number };
  nouvelleGraine(): number;
};
export default G;
