// Rapport détaillé du test de QI dans l'appli principale (20/12/2026) : achat intégré NON consommable com.affectionplus.app.qi (App Store / Google Play
// par expo-iap), relié au compte AffectionPlus comme les dossiers (dossier-achat.ts) : le serveur crée une intention (POST /api/qi/intention), son jeton
// part dans l'achat (appAccountToken sur iOS, obfuscatedProfileId sur Android), puis le serveur vérifie la transaction et inscrit l'achat « qi-rapport »
// du compte (le même que la boutique du site : rapport ouvert pour toujours, autres tests payants ouverts 30 jours, achat visible sur le site).
// finishTransaction n'est appelé qu'après l'accord du serveur. Aucun prix écrit : il est lu dans le magasin (lirePrixQi).
// Abonnés et acheteurs récents d'un autre test : le droit est déjà ouvert, le rapport se lit avec la session (POST /api/qi/rapport), sans achat.
import { Platform } from 'react-native';

import { appelApi, compteActuel } from '@/compte';
import { tracerPaiement } from '@/trace';

export const PRODUIT_QI = 'com.affectionplus.app.qi';
export const ACHAT_POSSIBLE = Platform.OS === 'ios' || Platform.OS === 'android';
const DELAI_ACHAT_MS = 120000;

/** ok : droit ouvert ; deja : le compte avait déjà le droit (rien payé) ; session : connexion à refaire ; autreCompte : achat d'un autre compte. */
export type ResultatQi = { ok: boolean; deja?: boolean; annule?: boolean; enAttente?: boolean; session?: boolean; autreCompte?: boolean; erreur?: string; restaure?: boolean };
type AchatStore = { productId: string; purchaseToken?: string | null; purchaseState?: string };
type Retour = { ok?: boolean; statut: number; erreur?: unknown; jeton?: unknown; produit?: unknown; jeton_compte?: unknown };

const iap = () => import('expo-iap');
const estQi = (a: AchatStore): boolean => a.productId === PRODUIT_QI;
let achatEnCours = false;

/** Prix localisé affiché par le magasin (jamais un prix écrit en dur) ; '' si le produit est inconnu du magasin (achat proposé désactivé). */
export async function lirePrixQi(): Promise<string> {
  if (!ACHAT_POSSIBLE) return '';
  try {
    const m = await iap();
    await m.initConnection();
    const liste = ((await m.fetchProducts({ skus: [PRODUIT_QI], type: 'in-app' })) || []) as { id: string; displayPrice?: string }[];
    const prix = String(liste.find((x) => x.id === PRODUIT_QI)?.displayPrice || '').trim();
    if (!prix) tracerPaiement('offre', 'introuvable', 'qi');
    return prix;
  } catch (e) {
    tracerPaiement('offre', 'erreur', 'qi', String((e as Error)?.message || e));
    return '';
  }
}

/** Fait vérifier la transaction par le serveur (compte connecté), puis seulement après la finalise (non consommable : acquittée sur Android). */
export async function traiterQi(a: AchatStore): Promise<ResultatQi> {
  if (!estQi(a) || !a.purchaseToken) return { ok: false, erreur: 'transaction' };
  if (Platform.OS === 'android' && a.purchaseState === 'pending') return { ok: false, enAttente: true, erreur: 'attente' };
  const r = (Platform.OS === 'android'
    ? await appelApi('api/qi/google/transaction', { purchaseToken: a.purchaseToken })
    : await appelApi('api/qi/apple/transaction', { signedTransaction: a.purchaseToken })) as Retour;
  if (r.statut === 202 || r.erreur === 'attente') return { ok: false, enAttente: true, erreur: 'attente' };
  if (r.statut === 401) return { ok: false, session: true, erreur: 'session' };
  if (r.erreur === 'autre_compte') return { ok: false, autreCompte: true, erreur: 'autre_compte' };
  if (!r.ok) return { ok: false, erreur: typeof r.erreur === 'string' ? r.erreur : r.statut === 0 ? 'reseau' : 'serveur' };
  const { finishTransaction } = await iap();
  await finishTransaction({ purchase: a as never, isConsumable: false }).catch(() => undefined);
  return { ok: true };
}

/** Reprend une transaction QI payée mais pas encore acceptée par le serveur (appli fermée, réseau coupé) : seulement avec un compte connecté. */
export async function reprendreQi(): Promise<ResultatQi | null> {
  if (!ACHAT_POSSIBLE || !compteActuel()) return null;
  try {
    const m = await iap();
    await m.initConnection();
    const brut = Platform.OS === 'ios' ? await m.getPendingTransactionsIOS() : await m.getAvailablePurchases();
    let dernier: ResultatQi | null = null;
    for (const t of ((brut || []) as AchatStore[]).filter(estQi)) {
      const res = await traiterQi(t);
      if (res.ok) return res;
      dernier = res;
    }
    return dernier;
  } catch {
    return null;
  }
}

/** Achat : intention serveur (compte connecté exigé), puis paiement par le magasin ; le résultat arrive par l'écoute de la transaction. */
export async function acheterQi(): Promise<ResultatQi> {
  tracerPaiement('achat.demande', 'ok', 'qi');
  const r = await executerAchatQi();
  tracerPaiement('achat.fin', r.ok ? (r.deja ? 'deja' : 'ok') : r.annule ? 'annule' : r.enAttente ? 'attente' : r.session ? 'session' : r.autreCompte ? 'autre_compte' : r.erreur || 'erreur', 'qi');
  return r;
}

async function executerAchatQi(): Promise<ResultatQi> {
  if (!ACHAT_POSSIBLE) return { ok: false, erreur: 'indisponible' };
  if (!compteActuel()) return { ok: false, session: true, erreur: 'session' };
  if (achatEnCours) return { ok: false, erreur: 'en_cours' };
  achatEnCours = true;
  try {
    // un paiement déjà encaissé mais pas encore accepté par le serveur passe d'abord : jamais de second achat par-dessus
    const reprise = await reprendreQi();
    if (reprise && reprise.ok) return reprise;
    const plateforme = Platform.OS === 'android' ? 'google' : 'apple';
    const i = (await appelApi('api/qi/intention', { plateforme })) as Retour;
    if (i.erreur === 'deja') return { ok: true, deja: true };
    if (i.statut === 401) return { ok: false, session: true, erreur: 'session' };
    if (!i.ok || typeof i.jeton !== 'string' || i.produit !== PRODUIT_QI) return { ok: false, erreur: i.statut === 0 ? 'reseau' : 'serveur' };
    const jeton = i.jeton;
    const jetonCompte = typeof i.jeton_compte === 'string' ? i.jeton_compte : undefined;
    const m = await iap();
    await m.initConnection();
    return await new Promise<ResultatQi>((resolve) => {
      let fini = false;
      let aboAchat: { remove: () => void } | null = null;
      let aboErreur: { remove: () => void } | null = null;
      const conclure = (res: ResultatQi) => {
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
        if (!estQi(t)) return;
        traiterQi(t).then(conclure).catch(() => conclure({ ok: false, erreur: 'serveur' }));
      });
      aboErreur = m.purchaseErrorListener((err) => {
        if (err && err.code === m.ErrorCode.UserCancelled) conclure({ ok: false, annule: true });
        else conclure({ ok: false, erreur: String((err && err.code) || 'achat') });
      });
      const appel = Platform.OS === 'android'
        ? m.requestPurchase({ request: { google: { skus: [PRODUIT_QI], obfuscatedAccountId: jetonCompte, obfuscatedProfileId: jeton } }, type: 'in-app' })
        : m.requestPurchase({ request: { apple: { sku: PRODUIT_QI, appAccountToken: jeton, andDangerouslyFinishTransactionAutomatically: false } }, type: 'in-app' });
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

/** Restauration des achats (règle 3.1.1 d'Apple) : chaque achat QI du magasin est renvoyé au serveur, qui le reconnaît pour le même compte. */
export async function restaurerQi(): Promise<ResultatQi> {
  if (!ACHAT_POSSIBLE) return { ok: false, restaure: false, erreur: 'indisponible' };
  if (!compteActuel()) return { ok: false, restaure: false, session: true, erreur: 'session' };
  try {
    const m = await iap();
    await m.initConnection();
    if (Platform.OS === 'ios') await m.restorePurchases().catch(() => undefined);
    const liste = ((await m.getAvailablePurchases()) as AchatStore[]).filter(estQi);
    if (!liste.length) return { ok: true, restaure: false };
    let dernier: ResultatQi = { ok: false, restaure: false, erreur: 'serveur' };
    for (const t of liste) {
      const res = await traiterQi(t);
      if (res.ok) return { ok: true, restaure: true };
      dernier = { ...res, restaure: false };
    }
    return dernier;
  } catch {
    return { ok: false, restaure: false, erreur: 'reseau' };
  }
}

/** Le compte connecté a-t-il déjà le rapport ? (achat « qi-rapport » payé, ou privilège paid_tests_access : abonnement, autre test acheté depuis
 *  moins de 30 jours). Lu par GET /api/dossiers/droits, sans envoyer les réponses ; null si le serveur n'a pas répondu. */
export async function lireDroitQi(): Promise<boolean | null> {
  if (!compteActuel()) return false;
  const r = (await appelApi('api/dossiers/droits', undefined, 'GET')) as unknown as { ok?: boolean; privileges?: string[]; achats?: { dossier: string; statut: string }[] };
  if (!r.ok) return null;
  return (r.privileges || []).includes('paid_tests_access') || (r.achats || []).some((a) => a.dossier === 'qi-rapport' && a.statut === 'paye');
}

/** Passation envoyée au serveur : graine, version du générateur, 24 réponses (-1 = sans réponse), 24 durées en secondes. */
export type PassationQi = { s: number; v: number; r: number[]; t: number[] };

/** Rapport détaillé, lu avec la session du compte (achat, abonnement ou achat récent d'un autre test : droits_api.peutTestPayant côté serveur). */
export async function lireRapportQi(p: PassationQi, langue: string): Promise<{ ok: boolean; statut: number; rapport?: RapportQi; erreur?: string }> {
  if (!compteActuel()) return { ok: false, statut: 401, erreur: 'session' };
  const r = await appelApi('api/qi/rapport', { s: p.s, v: p.v, langue, r: p.r, t: p.t });
  if (r.ok) return { ok: true, statut: r.statut, rapport: r as unknown as RapportQi };
  return { ok: false, statut: r.statut, erreur: typeof r.erreur === 'string' ? r.erreur : 'serveur' };
}

export type DomaineRapportQi = {
  dom: 'mat' | 'num' | 'ana' | 'rot'; qi: number; bas: number; haut: number; justes: number; total: number;
  nom: string; desc: string; conseil: string;
};
/** Réponse de POST /api/qi/rapport (textes écrits par le serveur dans la langue demandée). */
export type RapportQi = {
  score: { qi: number; bas: number; haut: number; centile: number; justes: number; total: number };
  bande: { titre: string; texte: string };
  domaines: DomaineRapportQi[];
  fort: string;
  faible: string;
  vitesse: { total: number; mediane: number; sans: number; limite: number };
  items: { n: number; dom: string; reponse: number; bonne: number; juste: boolean; duree: number; explication: string }[];
  textes: Record<string, string>;
  code: string;
};
