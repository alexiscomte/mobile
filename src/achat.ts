// Contenus payants des pages du site vendus dans l'appli par achat intégré (28/12/2026), même mécanique que qi-achat.ts : le serveur crée une
// intention (POST /api/magasin/intention), son jeton part dans l'achat (appAccountToken sur iOS, obfuscatedProfileId sur Android), puis le
// serveur vérifie la transaction et inscrit l'achat du compte, le même que la boutique du site. La page affiche un bouton sans prix ni carte
// (site.js, apAppli) qui ouvre l'écran app/achat.tsx. finishTransaction n'est appelé qu'après l'accord du serveur.
import { Platform } from 'react-native';

import { appelApi, compteActuel } from '@/compte';
import { tracerPaiement } from '@/trace';

const PREFIXE = 'com.affectionplus.app.';
/** Produits (affection/appli_achats_api.js) ; true : consommable (se rachète). */
const PRODUITS: Record<string, boolean> = {
  etude: false, pays: false, animal: false, rupture: false, chien: false, amour16: false, callisthenie: false, jeune: false,
  astroannee: true, nom: true, tarot: true,
};
export const ACHAT_POSSIBLE = Platform.OS === 'ios' || Platform.OS === 'android';
const DELAI_ACHAT_MS = 120000;

export type ResultatAchat = { ok: boolean; deja?: boolean; annule?: boolean; enAttente?: boolean; session?: boolean; autreCompte?: boolean; erreur?: string; restaure?: boolean };
export type Offre = { titre: string; texte: string; prix: string };
type AchatStore = { productId: string; purchaseToken?: string | null; purchaseState?: string };
type ProduitStore = { id: string; title?: string; displayName?: string | null; description?: string; displayPrice?: string };
type Retour = { ok?: boolean; statut: number; erreur?: unknown; jeton?: unknown; produit?: unknown; jeton_compte?: unknown };

const iap = () => import('expo-iap');
export const produitConnu = (p: unknown): p is string => typeof p === 'string' && Object.prototype.hasOwnProperty.call(PRODUITS, p);
let achatEnCours = false;

// l'écran d'achat le signale, l'écran de la page (app/page.tsx) le reprend à son retour
let fait = false;
export const signalerAchat = () => { fait = true; };
export const prendreAchat = () => { const f = fait; fait = false; return f; };

/** Nom, description et prix lus dans le magasin (jamais écrits en dur), dans sa langue ; null si le produit y est inconnu. */
export async function lireOffre(produit: string): Promise<Offre | null> {
  if (!ACHAT_POSSIBLE || !produitConnu(produit)) return null;
  try {
    const m = await iap();
    await m.initConnection();
    const liste = ((await m.fetchProducts({ skus: [PREFIXE + produit], type: 'in-app' })) || []) as ProduitStore[];
    const p = liste.find((x) => x.id === PREFIXE + produit);
    if (!p || !p.displayPrice) { tracerPaiement('offre', 'introuvable', produit, `${liste.length} produit(s) rendus`); return null; }
    // Google Play ajoute le nom de l'appli entre parenthèses au titre
    return { titre: String(p.displayName || p.title || '').replace(/\s*\([^()]*\)$/, ''), texte: String(p.description || ''), prix: p.displayPrice };
  } catch (e) {
    tracerPaiement('offre', 'erreur', produit, String((e as Error)?.message || e));
    return null;
  }
}

async function traiter(a: AchatStore): Promise<ResultatAchat> {
  const produit = a.productId.slice(PREFIXE.length);
  if (!produitConnu(produit) || !a.purchaseToken) return { ok: false, erreur: 'transaction' };
  if (Platform.OS === 'android' && a.purchaseState === 'pending') return { ok: false, enAttente: true };
  const r = (Platform.OS === 'android'
    ? await appelApi('api/magasin/google/transaction', { purchaseToken: a.purchaseToken, produit })
    : await appelApi('api/magasin/apple/transaction', { signedTransaction: a.purchaseToken })) as Retour;
  if (r.statut === 202 || r.erreur === 'attente') return { ok: false, enAttente: true };
  if (r.statut === 401) return { ok: false, session: true };
  if (r.erreur === 'autre_compte') return { ok: false, autreCompte: true };
  if (!r.ok) return { ok: false, erreur: typeof r.erreur === 'string' ? r.erreur : r.statut === 0 ? 'reseau' : 'serveur' };
  const { finishTransaction } = await iap();
  await finishTransaction({ purchase: a as never, isConsumable: PRODUITS[produit] }).catch(() => undefined);
  return { ok: true };
}

const estDe = (produit: string) => (a: AchatStore) => a.productId === PREFIXE + produit;

/** Reprend une transaction payée mais pas encore acceptée par le serveur (appli fermée, réseau coupé). */
export async function reprendre(produit: string): Promise<ResultatAchat | null> {
  if (!ACHAT_POSSIBLE || !compteActuel() || !produitConnu(produit)) return null;
  try {
    const m = await iap();
    await m.initConnection();
    const brut = Platform.OS === 'ios' ? await m.getPendingTransactionsIOS() : await m.getAvailablePurchases();
    let dernier: ResultatAchat | null = null;
    for (const t of ((brut || []) as AchatStore[]).filter(estDe(produit))) {
      const res = await traiter(t);
      if (res.ok) return res;
      dernier = res;
    }
    return dernier;
  } catch {
    return null;
  }
}

const issueDe = (r: ResultatAchat) => (r.ok ? (r.deja ? 'deja' : 'ok') : r.annule ? 'annule' : r.enAttente ? 'attente'
  : r.session ? 'session' : r.autreCompte ? 'autre_compte' : r.erreur || 'erreur');

export async function acheter(produit: string): Promise<ResultatAchat> {
  tracerPaiement('achat.demande', 'ok', produit);
  try {
    const r = await executerAchat(produit);
    tracerPaiement('achat.fin', issueDe(r), produit);
    return r;
  } catch (e) {
    tracerPaiement('achat.fin', 'exception', produit, String((e as Error)?.message || e));
    return { ok: false, erreur: 'achat' };
  }
}

async function executerAchat(produit: string): Promise<ResultatAchat> {
  if (!ACHAT_POSSIBLE || !produitConnu(produit)) return { ok: false, erreur: 'indisponible' };
  if (!compteActuel()) return { ok: false, session: true };
  if (achatEnCours) return { ok: false, erreur: 'en_cours' };
  achatEnCours = true;
  try {
    // un paiement déjà encaissé mais pas encore accepté par le serveur passe d'abord : jamais de second achat par-dessus
    const repris = await reprendre(produit);
    if (repris && repris.ok) return repris;
    const sku = PREFIXE + produit;
    const plateforme = Platform.OS === 'android' ? 'google' : 'apple';
    const i = (await appelApi('api/magasin/intention', { produit, plateforme })) as Retour;
    if (i.erreur === 'deja') return { ok: true, deja: true };
    if (i.statut === 401) return { ok: false, session: true };
    if (!i.ok || typeof i.jeton !== 'string' || i.produit !== sku) return { ok: false, erreur: i.statut === 0 ? 'reseau' : 'serveur' };
    const jeton = i.jeton;
    const jetonCompte = typeof i.jeton_compte === 'string' ? i.jeton_compte : undefined;
    const m = await iap();
    await m.initConnection();
    return await new Promise<ResultatAchat>((resolve) => {
      let fini = false;
      let aboAchat: { remove: () => void } | null = null;
      let aboErreur: { remove: () => void } | null = null;
      const conclure = (res: ResultatAchat) => {
        if (fini) return;
        fini = true;
        clearTimeout(minuterie);
        try { aboAchat?.remove(); } catch { /* rien */ }
        try { aboErreur?.remove(); } catch { /* rien */ }
        resolve(res);
      };
      const minuterie = setTimeout(() => conclure({ ok: false, erreur: 'delai' }), DELAI_ACHAT_MS);
      aboAchat = m.purchaseUpdatedListener((p) => {
        const t = p as AchatStore;
        if (t.productId !== sku) return;
        traiter(t).then(conclure).catch(() => conclure({ ok: false, erreur: 'serveur' }));
      });
      aboErreur = m.purchaseErrorListener((err) => {
        if (err && err.code === m.ErrorCode.UserCancelled) conclure({ ok: false, annule: true });
        else conclure({ ok: false, erreur: String((err && err.code) || 'achat') });
      });
      const appel = Platform.OS === 'android'
        ? m.requestPurchase({ request: { google: { skus: [sku], obfuscatedAccountId: jetonCompte, obfuscatedProfileId: jeton } }, type: 'in-app' })
        : m.requestPurchase({ request: { apple: { sku, appAccountToken: jeton, andDangerouslyFinishTransactionAutomatically: false } }, type: 'in-app' });
      Promise.resolve(appel).catch((err: { code?: unknown }) => {
        const code = err && typeof err.code === 'string' ? err.code : '';
        if (code === m.ErrorCode.UserCancelled || code === 'E_USER_CANCELLED' || code === 'user-cancelled') conclure({ ok: false, annule: true });
        else conclure({ ok: false, erreur: code || 'achat' });
      });
    });
  } finally {
    achatEnCours = false;
  }
}

/** Restauration (règle 3.1.1 d'Apple). */
export async function restaurer(produit: string): Promise<ResultatAchat> {
  if (!ACHAT_POSSIBLE) return { ok: false, restaure: false, erreur: 'indisponible' };
  if (!compteActuel()) return { ok: false, restaure: false, session: true };
  try {
    const m = await iap();
    await m.initConnection();
    if (Platform.OS === 'ios') await m.restorePurchases().catch(() => undefined);
    const liste = ((await m.getAvailablePurchases()) as AchatStore[]).filter(estDe(produit));
    if (!liste.length) return { ok: true, restaure: false };
    let dernier: ResultatAchat = { ok: false, restaure: false, erreur: 'serveur' };
    for (const t of liste) {
      const res = await traiter(t);
      if (res.ok) return { ok: true, restaure: true };
      dernier = { ...res, restaure: false };
    }
    return dernier;
  } catch {
    return { ok: false, restaure: false, erreur: 'serveur' };
  }
}
