// Ouvrir une page du site (vue web) par-dessus les onglets ; résolution des liens relatifs des textes du site.
import type { useRouter } from 'expo-router';

import { choixDepuisUrl } from './moteur/comparateur';
import type { Langue } from './i18n';
import { page, SITE, urlPage, type Cle } from './site';

type Router = ReturnType<typeof useRouter>;

export const SECTIONS_PERSONNALITE: Record<Langue, { slug: string; couple: string }> = {
  fr: { slug: 'personnalite', couple: 'couple' },
  en: { slug: 'personality', couple: 'couple' },
  de: { slug: 'persoenlichkeit', couple: 'paar' },
  es: { slug: 'personalidad', couple: 'pareja' },
  it: { slug: 'personalita', couple: 'coppia' },
  pt: { slug: 'personalidade', couple: 'casal' },
  nl: { slug: 'persoonlijkheid', couple: 'koppel' },
  pl: { slug: 'osobowosc', couple: 'para' },
  tr: { slug: 'kisilik', couple: 'cift' },
};

const RX_DUO_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

export type ChoixPersonnalite = { lg: Langue; mode: 'solo' | 'duo'; duo?: string };

/** URL d'invitation Duo garantie sur le site Web (?duo=CODE#duo=CODE) et reconnue par les liens universels. */
export function urlInvitationDuo(lg: Langue, code: string): string {
  const sec = SECTIONS_PERSONNALITE[lg] || SECTIONS_PERSONNALITE.fr;
  const c = String(code || '').trim().toUpperCase();
  return `${SITE}${lg}/${sec.slug}/${sec.couple}.html?duo=${encodeURIComponent(c)}#duo=${encodeURIComponent(c)}`;
}

/** Reconnaît une URL ou un chemin relatif du module Personnalité (index solo, page Duo couple, ou redirection 301). */
export function personnaliteDepuisUrl(u: string): ChoixPersonnalite | null {
  try {
    const p = new URL(u, SITE);
    if (p.origin !== 'https://affectionplus.com') return null;
    const chemin = p.pathname.replace(/^\/+/, '').replace(/\/+$/, '');
    const qDuo = (p.searchParams.get('duo') || '').trim().toUpperCase();
    const hMatch = /duo=([A-Za-z0-9]{6})/i.exec(p.hash || '');
    const hDuo = hMatch ? hMatch[1].toUpperCase() : '';
    const brutDuo = qDuo || hDuo;
    const duo = RX_DUO_CODE.test(brutDuo) ? brutDuo : undefined;

    // Redirections 301 françaises vers /fr/personnalite/
    if (chemin === 'personalite' || chemin === 'personnalite' || chemin === 'fr/personalite') {
      return { lg: 'fr', mode: duo ? 'duo' : 'solo', ...(duo ? { duo } : {}) };
    }

    const segs = chemin.split('/');
    if (segs.length < 2) return null;
    const lg = segs[0] as Langue;
    const sec = SECTIONS_PERSONNALITE[lg];
    if (!sec || segs[1] !== sec.slug) return null;
    const fin = segs.slice(2).join('/');
    if (fin === '' || fin === 'index.html') {
      return { lg, mode: duo ? 'duo' : 'solo', ...(duo ? { duo } : {}) };
    }
    if (fin === sec.couple + '.html' || fin === sec.couple) {
      return { lg, mode: 'duo', ...(duo ? { duo } : {}) };
    }
    if (duo) {
      return { lg, mode: 'duo', duo };
    }
    return null;
  } catch {
    return null;
  }
}

export function ouvrir(router: Router, url: string, titre: string, apres?: string) {
  const perso = personnaliteDepuisUrl(url);
  if (perso) { router.push({ pathname: '/personnalite', params: perso } as never); return; }
  const comparaison = choixDepuisUrl(url);
  if (comparaison) { router.push({ pathname: '/comparateur', params: comparaison }); return; }
  router.push({ pathname: '/page', params: { url, titre, ...(apres ? { apres } : {}) } });
}

export function ouvrirCle(router: Router, cle: Cle, lg: Langue, ancre?: string, apres?: string) {
  ouvrir(router, urlPage(cle, lg, ancre), page(cle, lg).t, apres);
}

/** Le chemin d'un lien relatif (« ../astrologie/biorythme.html ») depuis une page du site (« fr/conseils/x.html »). */
export function resoudre(base: string, rel: string): string {
  const parts = base.split('/').slice(0, -1);
  for (const seg of rel.split('#')[0].split('/')) {
    if (seg === '..') parts.pop();
    else if (seg && seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

/** Ouvre un article du site en natif (hors ligne possible) à partir d'un chemin « fr/… ». */
export function ouvrirArticle(router: Router, u: string) {
  const perso = personnaliteDepuisUrl(u);
  if (perso) { router.push({ pathname: '/personnalite', params: perso } as never); return; }
  const comparaison = choixDepuisUrl(u);
  if (comparaison) { router.push({ pathname: '/comparateur', params: comparaison }); return; }
  router.push({ pathname: '/article', params: { u } });
}
