// Fenêtre de jeûne, semaine 1 : mêmes règles que assets/js/jeune_moteur.js du site (français ; garder identiques).
export type Repas = 'matin' | 'soir';
export type Experience = 'jamais' | 'douze' | 'quatorze';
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
  return { manger, jeuner: 24 - manger, debut: heure(debut), fin: heure(fin), repas: [debut, debut + quart(duree * 0.45), fin - 45].map(heure) };
}
