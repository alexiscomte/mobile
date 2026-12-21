// Ouvrir une page du site (vue web) par-dessus les onglets ; résolution des liens relatifs des textes du site.
import type { useRouter } from 'expo-router';

import { choixDepuisUrl } from './moteur/comparateur';
import type { Langue } from './i18n';
import { page, SITE, url, urlPage, type Cle } from './site';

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
  tr: { slug: 'kisilik', couple: 'cift' }, uk: { slug: 'osobystist', couple: 'para' }, mg: { slug: 'toetra', couple: 'mpifankatia' },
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

/** Test de QI (20/12/2026) : page du test (écran natif /qi de l'appli) et comparatif des tests payants (page web seule : app_contenu.py l'exclut
 *  du contenu embarqué, comme la page du test). Chemins de outils/gen/qi.py (SECTION, TEST, ETUDE). */
const PAGES_QI: Record<Langue, [string, string, string]> = {
  fr: ['se-connaitre', 'test-de-qi', 'tests-de-qi-payants-comparatif'],
  en: ['know-yourself', 'iq-test', 'paid-iq-tests-compared'],
  de: ['selbsterkenntnis', 'iq-test', 'kostenpflichtige-iq-tests-im-vergleich'],
  es: ['conocerse', 'test-de-ci', 'tests-de-ci-de-pago-comparativa'],
  it: ['conoscersi', 'test-del-qi', 'test-del-qi-a-pagamento-confronto'],
  pt: ['conhecer-se', 'teste-de-qi', 'testes-de-qi-pagos-comparados'],
  nl: ['jezelf-kennen', 'iq-test', 'betaalde-iq-tests-vergeleken'],
  pl: ['poznaj-siebie', 'test-iq', 'platne-testy-iq-porownanie'],
  tr: ['kendini-tani', 'iq-testi', 'ucretli-iq-testleri-karsilastirmasi'], uk: ['piznai-sebe', 'test-na-iq', 'porivniannia-platnykh-testiv-iq'], mg: ['fahafantarana-ny-tena', 'fitsapana-iq', 'fampitahana-fitsapana-iq-andoavam-bola'],
};

/** 'test' : page du test de QI ; 'etude' : comparatif des tests payants ; null : autre page. Accepte une URL du site ou un chemin « fr/… ». */
export function qiDepuisUrl(u: string): 'test' | 'etude' | null {
  try {
    const p = new URL(u, SITE);
    if (p.origin !== 'https://affectionplus.com') return null;
    const segs = p.pathname.replace(/^\/+/, '').split('/');
    const d = PAGES_QI[segs[0] as Langue];
    if (!d || segs.length !== 3 || segs[1] !== d[0]) return null;
    const nom = segs[2].replace(/\.html$/, '');
    return nom === d[1] ? 'test' : nom === d[2] ? 'etude' : null;
  } catch {
    return null;
  }
}

/** Chemin de la page du test de QI dans une langue (« fr/se-connaitre/test-de-qi.html »). */
export function cheminQi(lg: string): string {
  const d = PAGES_QI[lg as Langue] || PAGES_QI.fr;
  return `${lg in PAGES_QI ? lg : 'fr'}/${d[0]}/${d[1]}.html`;
}

/** Adresse de la page du site en mode application (vue web), pour un chemin « fr/… » ou une URL du site. */
const enLigneQi = (u: string) => url(new URL(u, SITE).pathname.replace(/^\/+/, ''));

export function ouvrir(router: Router, url: string, titre: string, apres?: string) {
  const perso = personnaliteDepuisUrl(url);
  if (perso) { router.push({ pathname: '/personnalite', params: perso } as never); return; }
  if (qiDepuisUrl(url) === 'test') { router.push('/qi' as never); return; }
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
  const qi = qiDepuisUrl(u);
  if (qi === 'test') { router.push('/qi' as never); return; }
  if (qi === 'etude') { router.push({ pathname: '/page', params: { url: enLigneQi(u), titre: '' } }); return; }
  const comparaison = choixDepuisUrl(u);
  if (comparaison) { router.push({ pathname: '/comparateur', params: comparaison }); return; }
  router.push({ pathname: '/article', params: { u } });
}
