// Fenêtre de jeûne, semaine 1, et minuteur : mêmes règles que assets/js/jeune_moteur.js du site (français ; garder identiques).
export type Repas = 'matin' | 'soir';
export type Experience = 'jamais' | 'douze' | 'quatorze';
export type Sorte = 'matin' | 'midi' | 'leger' | 'soir';
export type Horaires = { lever: string; coucher: string; repas: Repas; exp: Experience };

const HEURES: Record<Experience, number> = { jamais: 12, douze: 11, quatorze: 10 };
const minutes = (t: string) => { const m = /^([01]?\d|2[0-3])[:h]([0-5]\d)$/.exec(t.trim()); return m ? +m[1] * 60 + +m[2] : null; };
const quart = (n: number) => Math.round(n / 15) * 15;
export const heure = (n: number) => { const x = ((n % 1440) + 1440) % 1440, m = x % 60; return Math.floor(x / 60) + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m : ''); };

/** null : horaire illisible, ou moins de 14 h (plus de 20 h) entre le lever et le coucher. */
export function premiereSemaine(r: Horaires) {
  const lever = minutes(r.lever), coucher = minutes(r.coucher);
  if (lever === null || coucher === null) return null;
  const eveil = (coucher - lever + 1440) % 1440;
  if (eveil < 840 || eveil > 1200) return null;
  const manger = HEURES[r.exp], duree = manger * 60;
  let debut: number;
  if (r.repas === 'matin') debut = lever + 45;
  else debut = Math.max(lever + eveil - 150 - duree, lever + 30);
  debut = quart(debut);
  const fin = debut + duree;
  // premier repas plus de 5 h après le lever : déjeuner, puis collation
  const sortes: Sorte[] = debut - lever > 300 ? ['midi', 'leger', 'soir'] : ['matin', 'midi', 'soir'];
  return { sortes, manger, jeuner: 24 - manger, debut: heure(debut), fin: heure(fin), repas: [debut, debut + quart(duree * 0.45), fin - 45].map(heure) };
}

// ---- minuteur, gardé sur l'appareil seulement : ni poids, ni série, ni record (rien ne pousse à jeûner plus longtemps)
export type Jeune = { d: number; f: number; h: number };   // début et fin (ms), objectif (heures)
const MIN = 60000, OUBLI = 24 * 60, COURT = 60;   // en minutes : au-delà de 24 h, minuteur oublié ; sous une heure, erreur de touche

export function etat(debut: number, heures: number, maintenant: number) {
  const ecoule = Math.max(0, Math.floor((maintenant - debut) / MIN));
  return { ecoule, reste: Math.max(0, heures * 60 - ecoule), atteint: ecoule >= heures * 60, oubli: ecoule > OUBLI };
}
export function propres(l: unknown): Jeune[] {
  return (Array.isArray(l) ? l as Jeune[] : []).filter((j) => j && Number.isFinite(j.d) && Number.isFinite(j.f) && j.h > 0
    && j.f - j.d >= COURT * MIN && j.f - j.d <= OUBLI * MIN).sort((a, b) => a.f - b.f).slice(-60);
}
/** Les sept derniers jours (24 h glissantes). */
export function bilan(l: unknown, maintenant: number) {
  const jeunes = propres(l).filter((x) => x.f <= maintenant && x.f > maintenant - 7 * OUBLI * MIN);
  const total = jeunes.reduce((s, x) => s + (x.f - x.d) / MIN, 0);
  return { nombre: jeunes.length, tenus: jeunes.filter((x) => x.f - x.d >= x.h * 60 * MIN).length, moyenne: jeunes.length ? Math.round(total / jeunes.length) : 0, jeunes };
}
/** « 21:30 » -> le dernier 21 h 30 passé (ms), ou null. */
export function dernier(t: string, maintenant: number) {
  const m = minutes(t);
  if (m === null) return null;
  const x = new Date(maintenant);
  x.setHours(Math.floor(m / 60), m % 60, 0, 0);
  if (x.getTime() > maintenant) x.setDate(x.getDate() - 1);
  return x.getTime();
}
export const duree = (n: number) => Math.floor(n / 60) + ' h ' + (n % 60 < 10 ? '0' : '') + (n % 60);
