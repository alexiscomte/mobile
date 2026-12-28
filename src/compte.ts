// Compte facultatif (06/10/2026), même système que le site (assets/js/compte.js, API compte_api.js) : identifiant = adresse
// électronique + mot de passe, par le service de connexion commun (connexion_oidc.js : écran web, code + PKCE, jeton d'identité
// vérifié par api/compte/oidc), ou par Google (api/compte/google). À la connexion, les données du compte
// remplissent l'appareil (profil, favoris, réponses aux sondages, scores des quiz) ; ensuite chaque changement local est renvoyé
// au compte (pousser(), appelé par profil.tsx, moteur/quiz.ts, sondages.tsx, qdj.tsx, jeu2.tsx, compat.tsx, mes-compat.tsx). Sans
// compte, rien ne change : tout reste sur l'appareil. Clé AsyncStorage « ap.compte » = { courriel, sync, depuis, mdp, newsletter, admin } ;
// le jeton de session est dans le stockage sécurisé (session-sure.ts : Keychain / Keystore, 23/11/2026), jamais en clair, rangé avec le numéro et
// l'adresse de son compte (il n'est rendu qu'à lui). Une session
// gardée en clair par une version précédente y passe au premier lancement, sans déconnecter personne (chargerCompte).
// Synchronisation entièrement automatique depuis le 07/10/2026 (nuit, cahier specs/espace-membre-retouches-0710.md, décisions 3 et 7 :
// plus de bouton « Synchroniser maintenant ») ; « le local gagne » depuis la même nuit (cahier specs/synchro-local-0710.md) : toute
// modification faite sur l'appareil gagne, même hors ligne, même après une fermeture de l'appli, jusqu'à ce qu'elle soit envoyée ; une
// valeur NON modifiée ici n'écrase jamais ce qui a changé sur un autre appareil (envoi partiel, champ par champ). Clés : « ap.compte.sale »
// (marqueur persistant de ce qui reste à envoyer), « ap.compte.base » (dernier état convenu avec le compte), « ap.compte.empreinte »
// (hachage de la base, comparé au lancement et au passage en arrière-plan : identique = aucun appel), « ap.compte.essai » (calendrier des
// nouveaux essais). Les données du compte n'arrivent QU'À LA CONNEXION (plus de tirage au lancement ni au retour au premier plan). Mêmes
// règles que compte.js du site (voir « synchronisation » plus bas).
// Appareil partagé (08/10/2026, défaut trouvé sur le serveur complet local : après la déconnexion de A, la connexion de B fusionnait les
// données de A dans le compte de B et les lui envoyait ; « Votre nom » de Mes messages gardait le prénom de A) : les données de l'appareil
// portent leur PROPRIÉTAIRE, « ap.compte.proprio » = { id, d } (id = empreinte de l'adresse du compte, jamais l'adresse ; posé à la
// connexion, gardé après la déconnexion avec d = instantané des données à ce moment, empreintes seulement). À la connexion : pas de
// propriétaire (invité jamais connecté) ou le même compte = fusion « le local gagne » comme avant ; un AUTRE compte = remplacement : rien
// n'est fusionné ni envoyé, marqueur « sale », base et empreinte remis à zéro, jeton de vote non transmis ; seules restent les saisies
// faites hors compte depuis la déconnexion, qui suivent la règle des données d'invité. La vue web (site.ts injectionAvant) reçoit le
// propriétaire de l'appli et vide ses propres données s'il diffère ; vue-site.tsx ignore le profil d'une page d'un autre propriétaire.
// Détail : bloc « propriétaire des données locales » plus bas (mêmes noms que compte.js).
// Changement de l'adresse de connexion (comptes unifiés, lot 7, 11/11/2026 ; mêmes règles que compte.js du site) : le propriétaire des
// données est le COMPTE (son numéro, « c:<id> », champ id des réponses de connexion et de session), plus l'empreinte de son adresse : une
// adresse changée sur le site ne fait plus passer le même compte pour un autre (ses données locales auraient été effacées). Migration
// douce, sans rien effacer : « ap.compte » garde le numéro dès qu'il est connu (connexion, premier envoi, page du site) ; un propriétaire
// noté sous l'ancienne forme (empreinte de l'adresse) est reconnu par l'adresse de la session ou par les empreintes des anciennes
// adresses du compte que le serveur joint à la connexion (anciennes), puis réécrit sous la forme « c:<id> » avec l'empreinte de
// l'adresse (a). Une session sans numéro (serveur plus ancien) retombe sur la comparaison par l'adresse, jamais sur un effacement
// de plus.
// Messagerie interne supprimée le 14/10/2026 (Alexis : contact par courriel, page Contact du site) : plus de compteurs messages_non_lus
// ni a_valider dans « ap.compte » (ceux d'un ancien enregistrement sont ignorés par nettoyerCompte).
// Ce module n'importe ni profil.tsx ni les écrans (pas de cycle) : il prévient le contexte par surCompte().
import { tracerPaiement } from '@/trace';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SITE } from './site';
import { fusionnerCompat, K_CT } from './compat_tests';
import { ecrireSession, effacerSession, lireSession, memeCompte } from './session-sure';

export type Compte = { id?: number | string;   // numéro du compte (lot 7) : le propriétaire des données de l'appareil ; absent d'une session ouverte avant le lot 7 ou avec un serveur plus ancien
  courriel: string; session: string;
  sync: string | null;               // dernier échange réussi avec le compte (connexion ou envoi)
  depuis?: string;
  mdp?: boolean;                     // le compte a un mot de passe (sinon l'écran « Changer mon mot de passe » n'en demande pas l'actuel)
  newsletter?: string | null;        // état de la lettre pour l'adresse du compte ('confirme' | 'desinscrit' | null), lu chez Amazon SES par le serveur
  admin?: boolean;                   // compte ADMIN (historique des connexions détaillé, entrées « a » du menu du site)
  abonne?: boolean;                  // abonnement Premium actif (06/11/2026)
  sans_pub_jusqu?: string };
export type Reponse = { ok?: boolean; erreur?: string; statut: number; [k: string]: unknown };
type Score = { s?: number; n?: number; d?: string; t?: string; u?: string };
type FavoriBrut = { url?: unknown; date?: unknown; [k: string]: unknown };
export type ConsentementPerso = { date: string; version: 1 };
export type DuoPersoLocal = { code: string; j?: string; role?: number; autrePrenom?: string; m: string; x?: number };
export type HistoriquePerso = { d: string; mode: '34' | '124'; domaines: Record<string, number>; H: number | null };
export type PersoSync = {
  v: 1;
  m: string;
  mode: 'en_cours' | '34' | '124';
  scores: Record<string, unknown> | null;
  reponses: Record<string, number>;
  qattach?: { style: string; rang?: number; d?: string };
  historique: HistoriquePerso[];
  duos: DuoPersoLocal[];
  consentement: ConsentementPerso;
};
type Donnees = { profil?: Record<string, unknown>; favoris?: FavoriBrut[]; scores?: Record<string, Score>; qdj?: unknown; jeu2?: unknown; compat?: unknown[]; perso?: PersoSync | null };

const K_COMPTE = 'ap.compte', K_PROFIL = 'ap.profil', K_FAVS = 'ap.favoris', K_SJ = 'ap.sondage.jeton', K_QDJ = 'ap.qdj', K_JEU2 = 'ap.jeu2';
export const K_PERSO_PROFIL = 'ap.perso:profil', K_PERSO_QATTACH = 'ap.perso:qattach', K_PERSO_DUOS = 'ap.perso:duos';
const DELAI = 15000;           // délai d'un appel à l'API
const ATTENTE_POUSSER = 1500;  // regroupement des envois (comme le site)
const ESSAIS = 6;              // nouveaux essais d'un envoi en échec : 30 s, 1, 2, 4, 8, 10 min, puis au prochain changement
const ECHECS_SIGNALES = 3;     // échec durable : signalé discrètement dans « Mon compte » après 3 envois de suite en échec

/** Page « Confidentialité » du site par langue (section #compte), comme CONF de compte.js. */
export const CONF: Record<string, string> = {
  fr: 'fr/confidentialite.html', en: 'en/privacy.html', de: 'de/datenschutz.html', es: 'es/privacidad.html', it: 'it/privacy.html',
  pt: 'pt/privacidade.html', nl: 'nl/privacy.html', pl: 'pl/prywatnosc.html', tr: 'tr/gizlilik.html', uk: "uk/konfidentsiinist.html", mg: "mg/fiainana-manokana.html",
};
export const RX_COURRIEL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z0-9-]{2,}$/i;

/* ---- état du compte en mémoire + abonnés (le contexte de profil.tsx) ---- */
let actuel: Compte | null = null;
let charge = false;
type Evenement = 'compte' | 'donnees' | 'sync';
const abonnes = new Set<(e: Evenement) => void>();

/** S'abonne aux changements : « compte » (connexion, déconnexion, synchro), « donnees » (l'appareil a reçu les données du compte),
 *  « sync » (nombre d'envois en échec changé : echecsSynchro()). */
export function surCompte(f: (e: Evenement) => void): () => void {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}
function signaler(e: Evenement) { abonnes.forEach((f) => { try { f(e); } catch { /* abonné en erreur */ } }); }

function nettoyerCompte(x: unknown): Compte | null {
  if (!x || typeof x !== 'object') return null;
  const c = x as Record<string, unknown>;
  if (typeof c.session !== 'string' || !c.session) return null;
  const out: Compte = { courriel: typeof c.courriel === 'string' ? c.courriel : '', session: c.session, sync: typeof c.sync === 'string' ? c.sync : null };
  const id = idValide(c.id);
  if (id !== undefined) out.id = id;
  if (typeof c.depuis === 'string') out.depuis = c.depuis;
  if (typeof c.mdp === 'boolean') out.mdp = c.mdp;
  if (typeof c.newsletter === 'string') out.newsletter = c.newsletter;
  if (typeof c.admin === 'boolean') out.admin = c.admin;
  if (typeof c.abonne === 'boolean') out.abonne = c.abonne;
  if (typeof c.sans_pub_jusqu === 'string') out.sans_pub_jusqu = c.sans_pub_jusqu;
  return out;
}
function lireJson(v: string | null | undefined): unknown {
  if (!v) return null;
  try { return JSON.parse(v); } catch { return null; }
}

let sessionRangee: string | null = null;   // ce que le coffre contient déjà (cleCoffre : pas d'écriture du Keychain / Keystore à chaque synchro)
let jetonRange: string | null = null;      // jeton que le coffre contient déjà
let enClairEnAttente = '';                 // jeton d'une version précédente resté en clair dans AsyncStorage : le coffre l'a refusé au lancement
/** « ap.compte » tel qu'il est écrit dans AsyncStorage : tout sauf le jeton (rangé dans le coffre). */
function sansJeton(c: Compte): Record<string, unknown> { const o: Record<string, unknown> = { ...c }; delete o.session; return o; }
/** Ce que le coffre doit contenir pour ce compte : son numéro, son adresse, son jeton (session-sure.ts). */
function cleCoffre(c: Compte): string { return (c.id === undefined ? '' : String(c.id)) + '\n' + c.courriel.trim().toLowerCase() + '\n' + c.session; }

let chargement: Promise<Compte | null> | null = null;
/** Lit « ap.compte » et le jeton du coffre (appelé une fois par le contexte au démarrage, avant d'afficher quoi que ce soit) et le
 *  propriétaire des données. Un seul chargement à la fois (deux appels simultanés partagent le même).
 *  Migration (23/11/2026) : un jeton encore en clair (version précédente) est rangé dans le coffre puis retiré d'AsyncStorage ; si le coffre
 *  le refuse, rien n'est effacé (la session continue, nouvel essai au lancement suivant).
 *  Le jeton du coffre n'est rendu qu'au compte auquel il appartient (session-sure.ts memeCompte) : coffre non vide sans compte (Keychain
 *  d'iOS resté après une désinstallation) ou avec le jeton d'un autre compte (écriture refusée lors d'un changement de compte) = coffre
 *  vidé, appareil déconnecté ; jamais le compte B affiché avec la session de A. */
export function chargerCompte(): Promise<Compte | null> {
  if (!chargement) chargement = lireCompteGarde().finally(() => { chargement = null; });
  return chargement;
}
async function lireCompteGarde(): Promise<Compte | null> {
  try {
    const v = new Map(await AsyncStorage.multiGet([K_COMPTE, K_PROPRIO]));
    const brut = objet(lireJson(v.get(K_COMPTE)));
    const vide = !Object.keys(brut).length;
    const enClair = typeof brut.session === 'string' ? brut.session : '';
    const sure = await lireSession();
    const duCoffre = sure && !vide && memeCompte(sure, brut.id, brut.courriel) ? sure.jeton : '';
    actuel = vide ? null : nettoyerCompte({ ...brut, session: enClair || duCoffre });
    sessionRangee = null; jetonRange = sure ? sure.jeton : null; enClairEnAttente = '';
    if (actuel && enClair) {
      if (await ecrireSession(enClair, actuel.id, actuel.courriel)) {
        sessionRangee = cleCoffre(actuel); jetonRange = enClair;
        // écriture qui échoue : le jeton en clair sera retiré au lancement suivant, la session continue
        try { await AsyncStorage.setItem(K_COMPTE, JSON.stringify(sansJeton(actuel))); } catch { /* stockage indisponible */ }
      } else enClairEnAttente = enClair;
    } else if (actuel && sure) {
      const c = actuel;
      const exact = sure.lie && sure.id === (c.id === undefined ? '' : String(c.id)) && sure.courriel === c.courriel.trim().toLowerCase();
      // jeton rangé seul (version de travail), ou numéro appris depuis : le coffre est réécrit avec le compte
      if (exact || (await ecrireSession(c.session, c.id, c.courriel))) sessionRangee = cleCoffre(c);
    } else if (sure) {
      // jeton sans compte, ou jeton d'un autre compte : jamais rendu
      if (await effacerSession()) jetonRange = null;
      if (!vide) { try { await AsyncStorage.removeItem(K_COMPTE); } catch { /* stockage indisponible */ } }
    } else if (!vide && sure === null) {
      try { await AsyncStorage.removeItem(K_COMPTE); } catch { /* stockage indisponible */ }   // appareil restauré : le jeton n'a pas suivi
    }
    memoriserProprio(proprioDe(lireJson(v.get(K_PROPRIO))));
  } catch { actuel = null; }
  charge = true;
  return actuel;
}
async function assurer() { if (!charge) await chargerCompte(); }
export function compteActuel(): Compte | null { return actuel; }

async function garderCompte(c: Compte | null) {
  actuel = c;
  try {
    if (c) {
      // jeton dans le coffre seulement (jamais en clair), avec son compte ; s'il refuse, la session vit en mémoire pour ce lancement
      const cle = cleCoffre(c);
      let enClair = false;
      if (cle !== sessionRangee) {
        if (await ecrireSession(c.session, c.id, c.courriel)) { sessionRangee = cle; jetonRange = c.session; enClairEnAttente = ''; }
        else if (enClairEnAttente && enClairEnAttente === c.session) enClair = true;   // migration en attente : la copie en clair d'origine reste, rien n'est perdu
        else if (jetonRange !== c.session) {
          // le coffre garde peut-être le jeton d'un AUTRE compte : il est vidé (s'il refuse aussi, chargerCompte ne le rendra pas à ce compte)
          sessionRangee = null;
          if (await effacerSession()) jetonRange = null;
        }
      }
      await AsyncStorage.setItem(K_COMPTE, JSON.stringify(enClair ? c : sansJeton(c)));
    } else {
      sessionRangee = null; enClairEnAttente = '';
      if (await effacerSession()) jetonRange = null;
      await AsyncStorage.removeItem(K_COMPTE);
    }
  } catch { /* stockage indisponible */ }
  signaler('compte');
}

/* ---- API ---- */
/** Appel JSON à SITE + 'api/compte/' + chemin ; en-tête Bearer si connecté ; délai 15 s ; renvoie le JSON + statut HTTP (0 = réseau). */
export function api(chemin: string, corps?: unknown, methode?: string): Promise<Reponse> {
  return appelApi('api/compte/' + chemin, corps, methode);
}

/** Appel JSON à SITE + chemin (« api/presence », « api/likes?p=… », « api/compte/historique ») : en-tête Bearer si connecté, délai
 *  15 s, cache « no-store » ; renvoie le JSON + statut HTTP (0 = réseau). Client commun de connexions-api.ts et aime.ts. */
export async function appelApi(chemin: string, corps?: unknown, methode?: string): Promise<Reponse> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const minuterie = ctrl ? setTimeout(() => ctrl.abort(), DELAI) : null;
  const entetes: Record<string, string> = { Accept: 'application/json' };
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';
  if (actuel) entetes.Authorization = 'Bearer ' + actuel.session;   // lu tout de suite : deconnecter() efface ensuite
  try {
    const r = await fetch(SITE + chemin, {
      method: methode || 'POST', headers: entetes, cache: 'no-store',
      body: corps !== undefined ? JSON.stringify(corps) : undefined, signal: ctrl ? ctrl.signal : undefined,
    });
    let j: unknown;
    try { j = await r.json(); } catch { j = null; }
    const o = j && typeof j === 'object' && !Array.isArray(j) ? (j as Record<string, unknown>) : { ok: false, erreur: 'reseau' };
    return { ...o, statut: r.status } as Reponse;
  } catch {
    if (/intention|transaction/.test(chemin)) tracerPaiement('api', 'reseau', '', chemin);
    return { ok: false, erreur: 'reseau', statut: 0 };
  } finally {
    if (minuterie) clearTimeout(minuterie);
  }
}

/* ---- module Personnalité (ap.perso:*, jamais apq: ; synchro uniquement après consentement explicite version 1) ---- */
export function consentementPersoValide(c: unknown): c is ConsentementPerso {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  const o = c as Record<string, unknown>;
  return typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(o.date) && !isNaN(Date.parse(o.date)) && o.version === 1;
}

export function fusionnerDuosPerso(a: unknown, b: unknown): DuoPersoLocal[] {
  const par = new Map<string, DuoPersoLocal>();
  for (const t of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
    if (!t || typeof t !== 'object' || Array.isArray(t)) continue;
    const o = t as Record<string, unknown>;
    if (typeof o.code !== 'string' || !o.code) continue;
    const c = o.code.toUpperCase();
    const m = typeof o.m === 'string' ? o.m : '';
    const exist = par.get(c);
    if (!exist || m > String(exist.m || '')) {
      par.set(c, { ...(o as DuoPersoLocal), code: c, m });
    }
  }
  const limite = new Date(Date.now() - 180 * 86400000).toISOString();
  return [...par.values()]
    .filter((t) => !t.x || String(t.m || '') > limite)
    .sort((p, q) => String(q.m || '').localeCompare(String(p.m || '')))
    .slice(0, 50);
}

export function fusionnerHistoriquePerso(a: unknown, b: unknown): HistoriquePerso[] {
  const par = new Map<string, HistoriquePerso>();
  for (const h of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) continue;
    const o = h as Record<string, unknown>;
    if (typeof o.d !== 'string' || !o.d) continue;
    const exist = par.get(o.d);
    if (!exist || (o.mode === '124' && exist.mode !== '124')) {
      par.set(o.d, o as HistoriquePerso);
    }
  }
  return [...par.values()]
    .sort((p, q) => String(q.d || '').localeCompare(String(p.d || '')))
    .slice(0, 20);
}

function persoLocal(v: Map<string, string | null>): PersoSync | null {
  const p = lireJson(v.get(K_PERSO_PROFIL));
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const o = p as Record<string, unknown>;
  if (!consentementPersoValide(o.consentement)) return null;
  const out: PersoSync = {
    v: 1,
    m: typeof o.m === 'string' && o.m ? o.m : new Date().toISOString(),
    mode: o.mode === '124' || o.mode === '34' || o.mode === 'en_cours' ? o.mode : 'en_cours',
    scores: o.scores && typeof o.scores === 'object' && !Array.isArray(o.scores) ? (o.scores as Record<string, unknown>) : null,
    reponses: o.reponses && typeof o.reponses === 'object' && !Array.isArray(o.reponses) ? (o.reponses as Record<string, number>) : {},
    historique: Array.isArray(o.historique) ? (o.historique as HistoriquePerso[]).slice(0, 20) : [],
    duos: fusionnerDuosPerso([], lireJson(v.get(K_PERSO_DUOS))),
    consentement: { date: o.consentement.date, version: 1 },
  };
  const q = lireJson(v.get(K_PERSO_QATTACH));
  if (q && typeof q === 'object' && !Array.isArray(q)) {
    const qo = q as Record<string, unknown>;
    if (typeof qo.style === 'string' && qo.style) {
      out.qattach = {
        style: qo.style,
        ...(typeof qo.rang === 'number' ? { rang: qo.rang } : {}),
        ...(typeof qo.d === 'string' ? { d: qo.d } : {}),
      };
    }
  }
  return out;
}

/* ---- état local envoyé au compte : { profil, favoris, scores (apq:*), qdj?, jeu2?, compat?, perso? } ---- */
async function etatLocal(): Promise<Donnees> {
  const cles = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('apq:'));
  const paires = await AsyncStorage.multiGet([K_PROFIL, K_FAVS, K_QDJ, K_JEU2, K_CT, K_PERSO_PROFIL, K_PERSO_QATTACH, K_PERSO_DUOS, ...cles]);
  const v = new Map(paires);
  const profil = lireJson(v.get(K_PROFIL));
  const favoris = lireJson(v.get(K_FAVS));
  const scores: Record<string, Score> = {};
  for (const k of cles) { const s = lireJson(v.get(k)); if (s && typeof s === 'object') scores[k.slice(4)] = s as Score; }
  const o: Donnees = {
    profil: profil && typeof profil === 'object' && !Array.isArray(profil) ? (profil as Record<string, unknown>) : {},
    favoris: Array.isArray(favoris) ? favoris : [],
    scores,
  };
  const q = lireJson(v.get(K_QDJ)); if (q) o.qdj = q;
  const j = lireJson(v.get(K_JEU2)); if (j) o.jeu2 = j;
  const ct = lireJson(v.get(K_CT)); if (Array.isArray(ct) && ct.length) o.compat = ct;   // tests de compatibilité enregistrés (06/10/2026)
  const ps = persoLocal(v); if (ps) o.perso = ps;                                       // profil Personnalité (uniquement après consentement explicite)
  return o;
}

/* ---- synchronisation « le local gagne » (07/10/2026 nuit, cahier specs/synchro-local-0710.md ; exactement les règles de compte.js) ----
   Ce qui a changé sur l'appareil depuis le dernier état convenu avec le compte (la « base », AsyncStorage ap.compte.base, sous la forme
   de forme()) est noté dans le marqueur PERSISTANT ap.compte.sale = { profil: { champ: horodatage }, scores: { id: horodatage },
   favoris, compat, qdj, jeu2: horodatage } : il survit à la fermeture de l'appli, jusqu'à ce que l'envoi réussisse. Détection : pousser()
   (appelé par profil.tsx, moteur/quiz.ts, sondages.tsx, qdj.tsx, jeu2.tsx, compat.tsx, mes-compat.tsx après chaque écriture) et
   l'EMPREINTE (ap.compte.empreinte = hachage de la base) comparée au lancement (synchroAuLancement) et au passage en arrière-plan
   (envoyerEnAttente) : empreinte identique = rien à faire, aucun appel.
   Envoi PARTIEL { donnees, partiel: 1 } (compte_api.fusionnerDonnees) : seulement ce qui est marqué, valeur locale (null = vidé, retiré) ;
   une valeur que la personne n'a pas touchée ici n'écrase donc pas ce qu'elle a changé sur un autre appareil. 1,5 s après chaque
   changement ; tout de suite au passage en arrière-plan ; au lancement s'il reste du « sale » (envoi d'abord). Succès : la base reçoit ce
   qui est parti ; le marqueur ne garde que ce qui a changé PENDANT l'envoi, qui repart. Échec (réseau, serveur) : nouvel essai après 30 s,
   1, 2, 4, 8 puis 10 min (6 au plus, puis au prochain changement ou 10 min plus tard ; calendrier gardé dans ap.compte.essai pour un
   relancement de l'appli) ; après 3 échecs de suite, « Mon compte » (components/mon-compte.tsx) le dit discrètement (syncKo). 401 : compte
   oublié (le marqueur reste : ces modifications gagneront à la prochaine connexion).
   Réception : SEULEMENT à la connexion (ouvrir : service commun, Google ; adopterCompte : connexion faite dans une page du site ouverte
   dans l'appli) ; aucune question au serveur sinon (ni au lancement, ni au retour au premier plan) : un changement fait sur un autre
   appareil arrive à la connexion suivante. À la connexion, ce qui est « sale » garde la valeur locale (même vidée, même un favori retiré) ;
   le reste est rempli par le compte comme avant. */
const K_SALE = 'ap.compte.sale', K_BASE = 'ap.compte.base', K_EMPREINTE = 'ap.compte.empreinte', K_ESSAI = 'ap.compte.essai';
const ENTIERES = ['favoris', 'compat', 'qdj', 'jeu2', 'perso'] as const;     // comparées et envoyées en entier (profil, scores : champ par champ)
type Forme = { profil: Record<string, unknown>; scores: Record<string, unknown>; favoris?: unknown; compat?: unknown; qdj?: unknown; jeu2?: unknown; perso?: unknown };
type Marqueur = { profil?: Record<string, number>; scores?: Record<string, number>; favoris?: number; compat?: number; qdj?: number; jeu2?: number; perso?: number };
type Envoi = { profil?: Record<string, unknown>; scores?: Record<string, unknown>; favoris?: unknown; compat?: unknown; qdj?: unknown; jeu2?: unknown; perso?: unknown };

let minuteriePousser: ReturnType<typeof setTimeout> | null = null;
let minuterieReessai: ReturnType<typeof setTimeout> | null = null;
let enCours = false, echecs = 0, effacePersoEnAttente = false;

function objet(v: unknown): Record<string, unknown> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; }
function propre(o: object, k: string): boolean { return Object.prototype.hasOwnProperty.call(o, k); }
function nul(v: unknown): boolean { return v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length); }
/** Même contenu JSON, quel que soit l'ordre des clés (l'ordre des listes compte) : canon() de compte.js. */
function canon(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return '{' + Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
  }
  return JSON.stringify(v === undefined ? null : v);
}
/** Forme comparable d'un état : un champ vide ou une liste vide = absent (forme() de compte.js). */
function forme(o: unknown): Forme {
  const e = objet(o);
  const r: Forme = { profil: {}, scores: {} };
  for (const p of ['profil', 'scores'] as const) {
    const a = objet(e[p]);
    for (const k of Object.keys(a)) if (k !== '__proto__' && !nul(a[k])) r[p][k] = a[k];
  }
  for (const p of ENTIERES) {
    if (p === 'perso') {
      const ps = e.perso;
      if (ps && typeof ps === 'object' && !Array.isArray(ps) && consentementPersoValide((ps as Record<string, unknown>).consentement)) r.perso = ps;
      continue;
    }
    if (!nul(e[p])) r[p] = e[p];
  }
  return r;
}
/** Empreinte (hachage de 64 bits, cyrb53 à deux moitiés) du JSON canonique : la même que compte.js. */
export function empreinte(f: unknown): string {
  const s = canon(f);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + '.' + (h1 >>> 0).toString(16);
}
/** La base est celle d'un compte : reconnue par son numéro quand la base et la session le connaissent (lot 7 : l'adresse peut changer),
 *  sinon par l'adresse (lireBase de compte.js). */
function baseDe(brut: unknown, c: Compte | null): Forme | null {
  const b = objet(brut);
  if (!c || !b.donnees || typeof b.donnees !== 'object') return null;
  return (b.id && c.id ? String(b.id) === String(c.id) : b.courriel === c.courriel) ? (b.donnees as Forme) : null;
}
function marqueurDe(brut: unknown): Marqueur { return objet(brut) as Marqueur; }
async function garderBase(c: Compte, f: Forme) {
  const b: Record<string, unknown> = { courriel: c.courriel, donnees: f };
  if (c.id) b.id = c.id;
  await AsyncStorage.multiSet([[K_BASE, JSON.stringify(b)], [K_EMPREINTE, JSON.stringify(empreinte(f))]]);
}

/* Les lectures-écritures du marqueur et de la base passent l'une après l'autre (AsyncStorage est asynchrone : deux contrôles mêlés
   pourraient perdre une marque) ; l'appel réseau, lui, se fait hors de cette file. */
let file: Promise<unknown> = Promise.resolve();
function enFile<T>(f: () => Promise<T>): Promise<T> { const p = file.then(f, f); file = p.catch(() => undefined); return p; }

/* ---- propriétaire des données locales (appareil partagé, 08/10/2026 ; exactement les règles de compte.js du site) ----
   ap.compte.proprio = { id, a, d } : id = « c:<numéro du compte> » (lot 7, 11/11/2026) ; a = empreinte (hachage non réversible, celui
   d'empreinte()) de l'adresse du compte, jamais l'adresse elle-même, gardée pour reconnaître une session sans numéro ; avant le lot 7,
   id était cette empreinte (ancienne forme, sans a, toujours comprise : migration douce, réécrite dès que le numéro est connu). Posé à
   chaque connexion (recevoir) et GARDÉ après la déconnexion, avec d = instantané pris à la déconnexion : empreintes de chaque champ du
   profil et de chaque score, des adresses des favoris, des identifiants des tests de compatibilité (aucune valeur en clair).
   À la connexion : pas de propriétaire (invité jamais connecté) ou le même compte → fusion « le local gagne » comme avant ; un AUTRE
   compte → ses données ne sont ni fusionnées ni envoyées : l'appareil les efface (marqueur « sale », calendrier, base, empreinte, jeton
   de vote et votes, ap.lettre compris) et prend celles du compte qui se connecte. Seules restent les saisies faites HORS COMPTE depuis la
   déconnexion, reconnues grâce à d (champ du profil nouveau ou texte changé ; score nouveau ou refait ; favori ou test nouveau), qui
   suivent ensuite la règle des données d'invité (appliquer) ; un lieu ou un autre objet déjà présent à la déconnexion n'est jamais gardé ;
   série de la question du jour, parties à deux et votes : remplacés. Le jeton de vote local n'est transmis à la connexion que sans
   propriétaire (invité jamais connecté). La vue web reçoit le propriétaire de l'appli (proprioLocal, site.ts injectionAvant). */
const K_PROPRIO = 'ap.compte.proprio';
type Instantane = { p?: Record<string, string>; s?: Record<string, string>; f?: string[]; c?: string[] };
type Proprio = { id: string; a?: string; d?: Instantane };
type Saisies = { profil: Record<string, unknown>; scores: Record<string, unknown>; favoris: unknown[]; compat: unknown[] };
/** Données de l'appareil liées à une personne (synchronisées ou non), effacées quand elles appartiennent à un autre compte (plus apq:*,
 *  ap.sondage:* et ap.perso:*). */
const DONNEES_PERSO = [K_PROFIL, K_FAVS, K_QDJ, K_JEU2, K_CT, K_PERSO_PROFIL, K_PERSO_QATTACH, K_PERSO_DUOS, K_SJ, K_SALE, K_ESSAI, K_BASE, K_EMPREINTE, 'ap.lettre', 'ap.messages', 'ap.jeune', 'ap.jeune.suivi'];
let proprioMem = '', proprioAdr = '';
/** Empreinte de l'adresse d'un compte (jamais l'adresse en clair) ; '' sans adresse. Même calcul que compte.js idDe. */
export function idDe(courriel: unknown): string { const s = String(courriel || '').trim().toLowerCase(); return s ? empreinte('ap:' + s) : ''; }
/** Numéro de compte valable (nombre ou chaîne de 1 à 15 chiffres, sans zéro en tête) ; undefined sinon. */
function idValide(n: unknown): number | string | undefined { return (typeof n === 'number' || typeof n === 'string') && /^[1-9]\d{0,14}$/.test(String(n)) ? n : undefined; }
/** « c:<numéro> » du compte de cette session ; '' tant que la session ne le connaît pas (ouverte avant le lot 7, serveur plus ancien, rien envoyé
 *  depuis). Même nom et même règle que compte.js idCompte. */
function idCompte(c: { id?: unknown } | null | undefined): string { const n = idValide(c ? c.id : undefined); return n === undefined ? '' : 'c:' + n; }
function proprioDe(brut: unknown): Proprio | null {
  const p = objet(brut);
  return typeof p.id === 'string' && p.id ? { id: p.id, ...(typeof p.a === 'string' && p.a ? { a: p.a } : {}), ...(p.d ? { d: p.d as Instantane } : {}) } : null;
}
/** Empreinte de l'adresse d'un propriétaire noté : a pour « c:<id> », l'id lui-même pour l'ancienne forme ; '' si inconnue. */
function adresseDe(id: string, a: string): string { return id.indexOf('c:') === 0 ? a : id; }
function memoriserProprio(p: Proprio | null) {
  proprioMem = p ? p.id : '';
  proprioAdr = p ? adresseDe(p.id, p.a || '') : '';
}
/** Propriétaire des données de l'appareil (« c:<id> », ou l'empreinte de l'adresse sous l'ancienne forme), lu sans attendre : la vue web le
 *  reçoit (site.ts) et vue-site.tsx compare celui de la page avant de reprendre son profil. '' = invité jamais connecté. */
export function proprioLocal(): string { return proprioMem; }
/** Empreinte de l'adresse du propriétaire (sa partie « a ») : la vue web la reçoit aussi, pour reconnaître le même compte sous l'autre forme. */
export function proprioLocalAdresse(): string { return proprioAdr; }
/** Deux propriétaires notés (id, empreinte de l'adresse), l'un dans l'appli, l'autre dans la vue web, sont-ils le même compte ? Même numéro,
 *  ou une forme ancienne dont l'empreinte est celle de l'adresse de l'autre ; deux numéros différents : jamais. Même règle dans le script
 *  injecté (site.ts injectionAvant). */
function memeProprioNotes(p: string, pa: string, w: string, wa: string): boolean {
  if (p === w) return true;
  if (!p || !w || (p.indexOf('c:') === 0 && w.indexOf('c:') === 0)) return false;
  const fp = adresseDe(p, pa);
  return !!fp && fp === adresseDe(w, wa);
}
/** Le propriétaire noté par la vue web (« ap.compte.proprio » de la page : id et a) est-il celui des données de l'appli ? */
export function memeProprioPage(id: unknown, a?: unknown): boolean {
  return memeProprioNotes(proprioMem, proprioAdr, typeof id === 'string' ? id : '', typeof a === 'string' ? a : '');
}
/** Le propriétaire noté est-il ce compte ? anciennes : empreintes des anciennes adresses du compte (données par le serveur à la connexion) ;
 *  reprise : son adresse actuelle a été autrefois celle d'un autre compte (un propriétaire noté par cette seule adresse n'est alors pas
 *  reconnu). Avec le numéro du compte, l'adresse ne compte pour rien ; sans lui (serveur plus ancien), elle reste le repli (compte.js memeProprio). */
function memeProprio(pr: Proprio | null, c: { id?: unknown; courriel?: unknown } | null, anciennes?: unknown, reprise?: unknown): boolean {
  if (!pr || !c) return false;
  const n = idCompte(c), a = idDe(c.courriel);
  if (pr.id.indexOf('c:') === 0) return n ? pr.id === n : (!!a && pr.a === a);
  if (Array.isArray(anciennes) && anciennes.includes(pr.id)) return true;
  return !!a && pr.id === a && !reprise;
}
/** Le compte comme propriétaire des données de l'appareil (d : instantané de la déconnexion) ; null sans numéro ni adresse. */
function noterProprio(c: { id?: unknown; courriel?: unknown } | null, d?: Instantane): Proprio | null {
  const n = idCompte(c), a = idDe(c ? c.courriel : '');
  if (!n && !a) return null;
  const o: Proprio = { id: n || a };
  if (n && a) o.a = a;
  if (d) o.d = d;
  return o;
}
async function garderProprio(p: Proprio) {
  memoriserProprio(p);
  try { await AsyncStorage.setItem(K_PROPRIO, JSON.stringify(p)); } catch { /* stockage indisponible */ }
}
/** Instantané de la déconnexion : empreintes de ce qui est sur l'appareil, pas les valeurs. */
async function instantane(): Promise<Instantane> {
  const f = forme(await etatLocal());
  const r = { p: {} as Record<string, string>, s: {} as Record<string, string>, f: [] as string[], c: [] as string[] };
  for (const k of Object.keys(f.profil)) r.p[k] = empreinte(f.profil[k]);
  for (const k of Object.keys(f.scores)) r.s[k] = empreinte(f.scores[k]);
  for (const x of Array.isArray(f.favoris) ? f.favoris : []) { const u = objet(x).url; if (u) r.f.push(empreinte(String(u))); }
  for (const x of Array.isArray(f.compat) ? f.compat : []) { const id = objet(x).id; if (id) r.c.push(empreinte(String(id))); }
  return r;
}
/** Saisies faites hors compte depuis la déconnexion du propriétaire (d = son instantané ; sans instantané : aucune). */
function saisiesHorsCompte(f: Forme, d: unknown): Saisies {
  const g: Saisies = { profil: {}, scores: {}, favoris: [], compat: [] };
  if (!d || typeof d !== 'object') return g;
  const o = d as Instantane, dp = objet(o.p), ds = objet(o.s), df = Array.isArray(o.f) ? o.f : [], dc = Array.isArray(o.c) ? o.c : [];
  for (const k of Object.keys(f.profil)) { const v = f.profil[k]; if (!propre(dp, k) || (typeof v !== 'object' && dp[k] !== empreinte(v))) g.profil[k] = v; }
  for (const k of Object.keys(f.scores)) if (!propre(ds, k) || ds[k] !== empreinte(f.scores[k])) g.scores[k] = f.scores[k];
  g.favoris = (Array.isArray(f.favoris) ? f.favoris : []).filter((x) => { const u = objet(x).url; return !!u && !df.includes(empreinte(String(u))); });
  g.compat = (Array.isArray(f.compat) ? f.compat : []).filter((x) => { const t = objet(x); return typeof t.id === 'string' && !!t.id && !t.x && !dc.includes(empreinte(t.id)); });
  return g;
}
async function viderDonnees() {
  try {
    const cles = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('apq:') || k.startsWith('ap.sondage:') || k.startsWith('ap.perso:'));
    await AsyncStorage.multiRemove([...DONNEES_PERSO, ...cles]);
  } catch { /* stockage indisponible */ }
}
/** Connexion d'un AUTRE compte que le propriétaire : tout est effacé, puis seules les saisies hors compte sont remises (données d'invité). */
async function remplacerLocal(d: unknown) {
  const g = saisiesHorsCompte(forme(await etatLocal()), d);
  await viderDonnees();
  const ecrire: [string, string][] = [];
  if (Object.keys(g.profil).length) ecrire.push([K_PROFIL, JSON.stringify(g.profil)]);
  if (g.favoris.length) ecrire.push([K_FAVS, JSON.stringify(g.favoris)]);
  for (const k of Object.keys(g.scores)) ecrire.push(['apq:' + k, JSON.stringify(g.scores[k])]);
  if (g.compat.length) ecrire.push([K_CT, JSON.stringify(g.compat)]);
  try { if (ecrire.length) await AsyncStorage.multiSet(ecrire); } catch { /* stockage indisponible */ }
}
/** Session présente sans être passée par recevoir (ouverte avant le 08/10/2026, ou avant le lot 7 : numéro du compte appris depuis) : le
 *  propriétaire est noté, et réécrit sous la forme « c:<id> » dès que le numéro est connu, sans rien effacer ; si les données sont celles
 *  d'un AUTRE compte et que rien n'a encore été convenu avec celui-ci, elles sont effacées (jamais envoyées). Vrai si effacées. */
async function verifierProprio(c: Compte, pr: Proprio | null, b: Forme | null): Promise<boolean> {
  const n = idCompte(c);
  if (!n && !idDe(c.courriel)) return false;
  const meme = memeProprio(pr, c);
  if (meme && pr && !pr.d && (!n || pr.id === n)) return false;   // déjà noté, et sous le numéro du compte dès qu'il est connu (sinon : réécrit)
  const efface = !!(pr && !meme && !b);
  if (efface) await viderDonnees();
  const np = noterProprio(c);
  if (np) await garderProprio(np);
  return efface;
}
/** Jeton de vote transmis à la connexion : seulement celui d'un invité jamais connecté (avec un propriétaire, c'est le jeton d'un compte). */
async function jetonLocal(): Promise<string> {
  try {
    const v = new Map(await AsyncStorage.multiGet([K_PROPRIO, K_SJ]));
    return proprioDe(lireJson(v.get(K_PROPRIO))) ? '' : (v.get(K_SJ) || '');
  } catch { return ''; }
}

/** Contrôle par l'empreinte, puis champ par champ : tient à jour le marqueur ap.compte.sale ; vrai s'il reste quelque chose à envoyer. */
function noter(): Promise<boolean> {
  return enFile(async () => {
    const c = actuel;
    if (!c) return false;
    let v = new Map(await AsyncStorage.multiGet([K_BASE, K_EMPREINTE, K_SALE, K_PROPRIO]));
    if (await verifierProprio(c, proprioDe(lireJson(v.get(K_PROPRIO))), baseDe(lireJson(v.get(K_BASE)), c))) {
      signaler('donnees');                                         // l'écran reprend les données (effacées)
      v = new Map(await AsyncStorage.multiGet([K_BASE, K_EMPREINTE, K_SALE]));
    }
    const f = forme(await etatLocal());
    const b = baseDe(lireJson(v.get(K_BASE)), c), s = marqueurDe(lireJson(v.get(K_SALE)));
    if (!b) {
      await garderBase(c, f);
      if (effacePersoEnAttente && !propre(f, 'perso')) {
        s.perso = Number(s.perso) || Date.now();
        await AsyncStorage.setItem(K_SALE, JSON.stringify(s));
        return true;
      }
      return Object.keys(s).length > 0;
    }   // session ouverte avant cette version : l'état local devient la base
    if (!effacePersoEnAttente && empreinte(f) === lireJson(v.get(K_EMPREINTE))) { if (Object.keys(s).length) await AsyncStorage.removeItem(K_SALE); return false; }
    const n: Marqueur = {}, t = Date.now();
    for (const p of ['profil', 'scores'] as const) {
      const a = f[p], z = objet(b[p]), m0 = objet(s[p]), m: Record<string, number> = {};
      for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) {
        if (canon(propre(a, k) ? a[k] : null) !== canon(propre(z, k) ? z[k] : null)) m[k] = (propre(m0, k) && Number(m0[k])) || t;
      }
      if (Object.keys(m).length) n[p] = m;
    }
    for (const p of ENTIERES) if (canon(f[p]) !== canon(nul(b[p]) ? undefined : b[p])) n[p] = Number(s[p]) || t;
    if (effacePersoEnAttente && !propre(f, 'perso')) n.perso = Number(s.perso) || t;
    const reste = Object.keys(n).length > 0;
    if (canon(n) !== canon(s)) { if (reste) await AsyncStorage.setItem(K_SALE, JSON.stringify(n)); else await AsyncStorage.removeItem(K_SALE); }
    return reste;
  });
}
/** Ce qui part : les champs et données marqués, avec leur valeur locale (null = vidé ou retiré). */
async function chargeEnvoi(): Promise<Envoi> {
  const s = marqueurDe(lireJson(await AsyncStorage.getItem(K_SALE))), f = forme(await etatLocal()), d: Envoi = {};
  for (const p of ['profil', 'scores'] as const) {
    const m = objet(s[p]);
    if (!Object.keys(m).length) continue;
    const x: Record<string, unknown> = {};
    for (const k of Object.keys(m)) x[k] = propre(f[p], k) ? f[p][k] : null;
    d[p] = x;
  }
  for (const p of ENTIERES) if (s[p]) d[p] = propre(f, p) ? f[p] : (p === 'favoris' || p === 'compat' ? [] : null);
  return d;
}
/** Base après un envoi réussi : même règle que compte_api.fusionnerDonnees (envoi partiel) ; la liste compat telle qu'envoyée. */
function baseApres(b: Forme, d: Envoi): Forme {
  const r: Forme = { profil: { ...objet(b.profil) }, scores: { ...objet(b.scores) } };
  for (const p of ['profil', 'scores'] as const) {
    const x = d[p];
    if (x) for (const k of Object.keys(x)) { if (x[k] === null) delete r[p][k]; else r[p][k] = x[k]; }
  }
  for (const p of ENTIERES) {
    const v = propre(d, p) ? d[p] : b[p];
    if (p === 'perso') {
      if (v && typeof v === 'object' && !Array.isArray(v) && consentementPersoValide((v as Record<string, unknown>).consentement)) r.perso = v;
    } else if (!nul(v)) r[p] = v;
  }
  return r;
}

/** Nombre d'envois de suite en échec (0 après un succès) ; « Mon compte » signale l'échec durable à partir de ECHEC_DURABLE. */
export function echecsSynchro(): number { return echecs; }
export const ECHEC_DURABLE = ECHECS_SIGNALES;
function noterEchecs(n: number) { if (n !== echecs) { echecs = n; signaler('sync'); } }
async function finEssais() { noterEchecs(0); try { await AsyncStorage.removeItem(K_ESSAI); } catch { /* stockage indisponible */ } }
/** Déconnexion, suppression, session refusée : plus rien en attente ni en nouvel essai. */
function arreterEnvois() {
  if (minuteriePousser) { clearTimeout(minuteriePousser); minuteriePousser = null; }
  if (minuterieReessai) { clearTimeout(minuterieReessai); minuterieReessai = null; }
  effacePersoEnAttente = false;
  noterEchecs(0);
}
/** Session refusée (401) ou déconnexion : le compte est oublié sur l'appareil, avec la base, l'empreinte et le calendrier des essais (la
 *  prochaine connexion repart des données du compte) ; le marqueur reste : ce qui n'a pas pu partir gagnera à la prochaine connexion DU
 *  MÊME compte. Les données restent, avec leur propriétaire et l'instantané de ce moment (appareil partagé, 08/10/2026). */
async function oublierCompteLocal() {
  arreterEnvois();
  try {
    const np = actuel ? noterProprio(actuel, await instantane()) : null;
    if (np) await garderProprio(np);
  } catch { /* stockage indisponible */ }
  try { await AsyncStorage.multiRemove([K_BASE, K_EMPREINTE, K_ESSAI]); } catch { /* stockage indisponible */ }
  await garderCompte(null);
}
/** « Effacer mes données » (profil.tsx effacer) : l'appareil est vidé ; ses modifications non envoyées sont oubliées aussi (elles ne
 *  doivent pas effacer le compte à la prochaine connexion). */
export async function oublierSynchro(): Promise<void> {
  try { await AsyncStorage.multiRemove([K_SALE, K_BASE, K_EMPREINTE, K_ESSAI]); } catch { /* stockage indisponible */ }
}

/** Effacement explicite du profil Personnalité côté compte (`perso: null`) après suppression locale en 1 clic. */
export function effacerPersoCompte(): void {
  if (!charge) { chargerCompte().then((c) => { if (c) effacerPersoCompte(); }).catch(() => undefined); return; }
  if (!actuel) return;
  effacePersoEnAttente = true;
  pousser();
}

/** À appeler après chaque changement local : le marqueur est posé tout de suite (il survit à une fermeture immédiate), l'envoi part
 *  1,5 s plus tard (regroupé) si un compte est connecté ; rien sans compte. */
export function pousser(): void {
  if (!charge) { chargerCompte().then((c) => { if (c) pousser(); }).catch(() => undefined); return; }
  if (!actuel) return;
  if (minuteriePousser) clearTimeout(minuteriePousser);
  minuteriePousser = setTimeout(() => { minuteriePousser = null; pousserMaintenant(); }, ATTENTE_POUSSER);
  noter().catch(() => undefined);   // marqueur posé tout de suite ; l'envoi refait le contrôle (rien ne part si rien n'a changé)
}

/** L'appli passe en arrière-plan (ou change d'état) : contrôle de l'empreinte, et ce qui reste à envoyer part tout de suite. Pas pendant
 *  une série d'échecs (revue du 07/10/2026 nuit : sur iPhone, chaque passage active / inactive / arrière-plan relançait l'envoi en échec,
 *  hors calendrier) : les nouveaux essais gardent leur calendrier (30 s → 10 min). */
export function envoyerEnAttente(): void {
  if (!actuel || enCours || echecs !== 0) return;
  noter().then((d) => { if (d && actuel && !enCours && echecs === 0) pousserMaintenant(); }).catch(() => undefined);
}

/** Lancement de l'appli (profil.tsx, 800 ms après le chargement) : contrôle de l'empreinte ; s'il reste du « sale », il part d'abord,
 *  sauf si un nouvel essai est déjà prévu plus tard (série d'échecs : le calendrier continue). Aucun appel si rien n'a changé. */
export async function synchroAuLancement(): Promise<void> {
  await assurer();
  if (!actuel || !(await noter())) return;
  const e = objet(lireJson(await AsyncStorage.getItem(K_ESSAI).catch(() => null)));
  const attente = Number(e.t) ? Math.min(Number(e.t) - Date.now(), 600000) : 0;
  noterEchecs(Number(e.n) > 0 ? Math.min(Number(e.n), ESSAIS + 1) : 0);
  if (attente > 0) {
    if (minuterieReessai) clearTimeout(minuterieReessai);
    minuterieReessai = setTimeout(() => { minuterieReessai = null; pousserMaintenant(); }, attente);
    return;
  }
  await pousserMaintenant();
}

async function pousserMaintenant(): Promise<void> {
  const c = actuel;
  if (!c || enCours) return;
  if (minuteriePousser) { clearTimeout(minuteriePousser); minuteriePousser = null; }
  if (minuterieReessai) { clearTimeout(minuterieReessai); minuterieReessai = null; }
  enCours = true;
  let dn: Envoi = {};
  try {
    if (!(await noter())) { enCours = false; await finEssais(); return; }   // plus rien à envoyer (changement défait)
    dn = await enFile(chargeEnvoi);
  } catch { enCours = false; return; }
  let j: Reponse;
  try { j = await api('donnees', { donnees: dn, partiel: 1 }); }
  catch { j = { ok: false, erreur: 'reseau', statut: 0 }; }
  enCours = false;
  if (!actuel || actuel.session !== c.session) { if (actuel) pousser(); return; }   // déconnecté ou autre session pendant l'envoi
  if (j.ok) {
    const moi = actuel;
    // session ouverte avant le lot 7 (ou serveur plus ancien jusque-là) : le numéro du compte arrive avec la réponse ; il range la base et
    // le propriétaire, que noter() réécrit sous la forme « c:<id> » sans rien effacer
    const nouvelId = moi.id === undefined ? idValide(j.id) : undefined;
    await enFile(async () => {
      const b = baseDe(lireJson(await AsyncStorage.getItem(K_BASE)), moi) || forme(await etatLocal());
      await garderBase(nouvelId !== undefined ? { ...moi, id: nouvelId } : moi, baseApres(b, dn));
    });
    if (propre(dn, 'perso') && dn.perso === null) effacePersoEnAttente = false;
    await finEssais();
    if (actuel && actuel.session === c.session) await garderCompte({ ...actuel, ...(nouvelId !== undefined && actuel.id === undefined ? { id: nouvelId } : {}), sync: new Date().toISOString() });
    // un changement arrivé PENDANT l'envoi est resté marqué : il repart (jamais deux fois le même envoi)
    if (await noter()) { const d2 = await enFile(chargeEnvoi); if (canon(d2) !== canon(dn)) pousser(); }
    return;
  }
  if (j.statut === 401) { await oublierCompteLocal(); return; }   // session expirée ou fermée ailleurs
  const n = echecs + 1;
  noterEchecs(n);
  const prevu = n <= ESSAIS && j.statut !== 400, attente = prevu ? Math.min(30000 * Math.pow(2, n - 1), 600000) : 600000;
  try { await AsyncStorage.setItem(K_ESSAI, JSON.stringify({ n, t: Date.now() + attente })); } catch { /* stockage indisponible */ }
  if (prevu) minuterieReessai = setTimeout(() => { minuterieReessai = null; pousserMaintenant(); }, attente);
}

/** Profil : le compte gagne quand il a une valeur non vide (fusionnerProfil de compte.js)… */
function fusionnerProfils(local: unknown, serveur: unknown): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  if (local && typeof local === 'object' && !Array.isArray(local)) Object.assign(p, local);
  if (serveur && typeof serveur === 'object' && !Array.isArray(serveur)) {
    for (const [k, v] of Object.entries(serveur as Record<string, unknown>)) if (v !== null && v !== undefined && v !== '') p[k] = v;
  }
  return p;
}

/** Données du compte vers l'appareil, à la connexion seulement, avec exactement les règles de compte.js (appliquer) : ce qui est marqué
 *  « sale » (modifié ici et pas encore envoyé) garde la valeur locale, même vidée ou retirée ; le reste est rempli par le compte. */
async function appliquer(j: Reponse) {
  const dn = (j.donnees && typeof j.donnees === 'object' ? j.donnees : {}) as Donnees;
  const sc = dn.scores && typeof dn.scores === 'object' && !Array.isArray(dn.scores) ? dn.scores : {};
  const clesScores = Object.keys(sc).map((id) => 'apq:' + id);
  const v = new Map(await AsyncStorage.multiGet([K_PROFIL, K_FAVS, K_QDJ, K_JEU2, K_CT, K_PERSO_PROFIL, K_PERSO_QATTACH, K_PERSO_DUOS, K_SALE, ...clesScores]));
  const s = marqueurDe(lireJson(v.get(K_SALE))), sp = objet(s.profil), ss = objet(s.scores);
  const ecrire: [string, string][] = [];
  // profil : fusion, le compte gagne quand il sait… sauf pour ce qui a été modifié ici (même vidé)
  const pl = objet(lireJson(v.get(K_PROFIL))), p = fusionnerProfils(pl, dn.profil);
  for (const k of Object.keys(sp)) { if (nul(pl[k])) delete p[k]; else p[k] = pl[k]; }
  ecrire.push([K_PROFIL, JSON.stringify(p)]);
  // favoris : union par url (ceux du compte d'abord), triés par date décroissante, 500 au plus ; marqués : la liste locale reste
  if (!s.favoris) {
    const locaux = lireJson(v.get(K_FAVS));
    const vus = new Set<string>(), favs: FavoriBrut[] = [];
    for (const f of [...(Array.isArray(dn.favoris) ? dn.favoris : []), ...(Array.isArray(locaux) ? locaux : [])]) {
      if (f && typeof f === 'object' && typeof f.url === 'string' && f.url && !vus.has(f.url)) { vus.add(f.url); favs.push(f); }
    }
    favs.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    ecrire.push([K_FAVS, JSON.stringify(favs.slice(0, 500))]);
  }
  // scores : le plus récent (champ d) gagne ; à égalité, le compte ; marqués (effacés ou refaits ici) : la valeur locale reste
  for (const id of Object.keys(sc)) {
    const sco = sc[id];
    if (!sco || typeof sco !== 'object' || propre(ss, id)) continue;
    const loc = lireJson(v.get('apq:' + id)) as Score | null;
    if (!loc || String(sco.d || '') >= String(loc.d || '')) ecrire.push(['apq:' + id, JSON.stringify(sco)]);
  }
  // question du jour et parties à deux : seulement si l'appareil n'en a pas (et ne les a pas effacées ici)
  if (dn.qdj && !lireJson(v.get(K_QDJ)) && !s.qdj) ecrire.push([K_QDJ, JSON.stringify(dn.qdj)]);
  if (dn.jeu2 && !lireJson(v.get(K_JEU2)) && !s.jeu2) ecrire.push([K_JEU2, JSON.stringify(dn.jeu2)]);
  // tests de compatibilité : fusion par test, la version la plus récente gagne (comme le serveur et le site)
  if (Array.isArray(dn.compat)) ecrire.push([K_CT, JSON.stringify(fusionnerCompat(dn.compat, lireJson(v.get(K_CT))))]);
  // profil Personnalité (ap.perso:*) : uniquement si le serveur porte un consentement valide et qu'un effacement local n'est pas en attente
  if (dn.perso && typeof dn.perso === 'object' && !Array.isArray(dn.perso) && consentementPersoValide(dn.perso.consentement)) {
    const locP = lireJson(v.get(K_PERSO_PROFIL)) as Record<string, unknown> | null;
    const locQ = lireJson(v.get(K_PERSO_QATTACH)) as Record<string, unknown> | null;
    const locD = lireJson(v.get(K_PERSO_DUOS));
    const effaceLocal = !!(s.perso && !locP);
    if (!effaceLocal && (!locP || consentementPersoValide(locP.consentement))) {
      const srvPlusRecent = !locP || String(dn.perso.m || '') >= String(locP.m || '');
      const src = (srvPlusRecent ? dn.perso : locP) as Record<string, unknown>;
      const profilFusion = {
        v: 1,
        m: typeof src.m === 'string' && src.m ? src.m : new Date().toISOString(),
        mode: src.mode === '124' || src.mode === '34' || src.mode === 'en_cours' ? src.mode : 'en_cours',
        reponses: src.reponses && typeof src.reponses === 'object' && !Array.isArray(src.reponses) ? src.reponses : {},
        scores: src.scores || null,
        historique: fusionnerHistoriquePerso(dn.perso.historique, locP?.historique),
        consentement: consentementPersoValide(src.consentement) ? src.consentement : dn.perso.consentement,
      };
      ecrire.push([K_PERSO_PROFIL, JSON.stringify(profilFusion)]);
      if (dn.perso.qattach && typeof dn.perso.qattach === 'object' && typeof dn.perso.qattach.style === 'string') {
        if (!locQ || String(dn.perso.qattach.d || '') >= String(locQ.d || '')) {
          ecrire.push([K_PERSO_QATTACH, JSON.stringify({ v: 1, style: dn.perso.qattach.style, rang: dn.perso.qattach.rang, d: dn.perso.qattach.d })]);
        }
      }
      if (Array.isArray(dn.perso.duos)) {
        ecrire.push([K_PERSO_DUOS, JSON.stringify(fusionnerDuosPerso(dn.perso.duos, locD))]);
      }
    }
  }
  // sondages : le jeton de vote du compte, puis les votes (index du choix, en chaîne)
  if (typeof j.sondage_jeton === 'string' && j.sondage_jeton) ecrire.push([K_SJ, j.sondage_jeton]);
  const so = j.sondages && typeof j.sondages === 'object' ? (j.sondages as Record<string, unknown>) : {};
  for (const sid of Object.keys(so)) if (so[sid] !== null && so[sid] !== undefined) ecrire.push(['ap.sondage:' + sid, String(so[sid])]);
  try { await AsyncStorage.multiSet(ecrire); } catch { /* stockage indisponible */ }
}

/** Les données du compte arrivent (connexion) : posées sur l'appareil (ce qui est « sale » gagne), puis ce que le compte a devient la
 *  base ; ce que l'appareil a de plus ou de modifié est marqué et part tout de suite (envoi partiel). Appareil partagé (08/10/2026) :
 *  données d'un AUTRE compte = remplacement (seules les saisies faites hors compte depuis sa déconnexion restent, données d'invité). */
async function recevoir(j: Reponse, prenomGoogle?: string) {
  const moi = actuel;
  if (!moi) return;
  // le compte de la réponse : son numéro (id), son adresse (celle de la session si la réponse n'en donne pas)
  const cj = { id: idValide(j.id), courriel: typeof j.courriel === 'string' && j.courriel ? j.courriel : moi.courriel };
  // anciennes : empreintes des anciennes adresses de CE compte ; adresse_reprise : son adresse a été celle d'un autre compte (connexion seulement :
  // la lecture des données du compte, tirerALaConnexion, ne les donne pas)
  const anciennes = Array.isArray(j.anciennes) ? j.anciennes.filter((x): x is string => typeof x === 'string') : undefined;
  await enFile(async () => {
    const pr = proprioDe(lireJson(await AsyncStorage.getItem(K_PROPRIO).catch(() => null)));
    // un AUTRE compte (jamais seulement une autre adresse) : ses données ne sont ni fusionnées ni envoyées
    if (pr && (idCompte(cj) || idDe(cj.courriel)) && !memeProprio(pr, cj, anciennes, j.adresse_reprise === true)) await remplacerLocal(pr.d);
    await appliquer(j);
    const np = noterProprio(cj);                    // les données de l'appareil sont désormais celles de ce compte
    if (np) await garderProprio(np);
    // connexion Google : le prénom du compte Google remplit « Mes infos » seulement si l'appareil et le compte n'en ont pas (compte.js)
    if (prenomGoogle) {
      try {
        const pf = objet(lireJson(await AsyncStorage.getItem(K_PROFIL)));
        if (!pf.prenom) { pf.prenom = prenomGoogle.slice(0, 40); await AsyncStorage.setItem(K_PROFIL, JSON.stringify(pf)); }
      } catch { /* stockage indisponible */ }
    }
    await garderBase({ ...moi, courriel: cj.courriel, ...(cj.id !== undefined ? { id: cj.id } : {}) }, forme(j.donnees));   // base rangée sous le numéro du compte
    try { await AsyncStorage.removeItem(K_ESSAI); } catch { /* stockage indisponible */ }
  });
}

/** Connexion faite dans une page du site ouverte dans l'appli (adopterCompte) : c'est une connexion, donc le seul cas où l'appli demande
 *  les données du compte (GET /api/compte/donnees). Faux si impossible. */
async function tirerALaConnexion(): Promise<boolean> {
  await assurer();
  const c = actuel;
  if (!c) return false;
  const j = await api('donnees', undefined, 'GET');
  if (j.statut === 401) { if (actuel && actuel.session === c.session) await oublierCompteLocal(); return false; }
  if (!j.ok || !actuel || actuel.session !== c.session) return false;
  await recevoir(j);
  if (!actuel || actuel.session !== c.session) return false;
  const id = idValide(j.id);
  await garderCompte({ ...actuel, ...(id !== undefined ? { id } : {}), courriel: typeof j.courriel === 'string' && j.courriel ? j.courriel : actuel.courriel, sync: new Date().toISOString(),
    ...(typeof j.mdp === 'boolean' ? { mdp: j.mdp } : {}),
    ...(j.newsletter !== undefined ? { newsletter: typeof j.newsletter === 'string' ? j.newsletter : null } : {}),
    ...(typeof j.admin === 'boolean' ? { admin: j.admin } : {}),
    ...(typeof j.abonne === 'boolean' ? { abonne: j.abonne } : {}),
    ...(typeof j.sans_pub_jusqu === 'string' ? { sans_pub_jusqu: j.sans_pub_jusqu } : {}) });
  signaler('donnees');
  if (await noter()) pousserMaintenant();
  return true;
}

/** Connexion réussie (service commun ou Google) : garde la session, remplit l'appareil, envoie ce qui diffère (connecter de compte.js). */
async function ouvrir(j: Reponse) {
  const courriel = typeof j.courriel === 'string' ? j.courriel : '';
  const session = typeof j.session === 'string' ? j.session : '';
  if (!session) return;
  const mdp = !!j.mdp, newsletter = typeof j.newsletter === 'string' ? j.newsletter : null;
  const admin = !!j.admin, abonne = !!j.abonne, sans_pub_jusqu = typeof j.sans_pub_jusqu === 'string' ? j.sans_pub_jusqu : '';
  arreterEnvois();
  const depuis = new Date().toISOString().slice(0, 10);
  const id = idValide(j.id);                          // numéro du compte (lot 7) : absent d'un serveur plus ancien
  await garderCompte({ ...(id !== undefined ? { id } : {}), courriel, session, sync: null, depuis, mdp, newsletter, admin, ...(abonne ? { abonne: true, sans_pub_jusqu } : {}) });
  // prénom donné par Google (prenom_google) ou par Apple à la première autorisation (prenom_fournisseur, 12/10/2026)
  await recevoir(j, typeof j.prenom_google === 'string' ? j.prenom_google : typeof j.prenom_fournisseur === 'string' ? j.prenom_fournisseur : '');
  // déconnexion (ou autre connexion) pendant la réception des données : cette session n'est pas réécrite
  if (!actuel || (actuel as Compte).session !== session) return;
  await garderCompte({ ...(id !== undefined ? { id } : {}), courriel, session, sync: new Date().toISOString(), depuis, mdp, newsletter, admin, ...(abonne ? { abonne: true, sans_pub_jusqu } : {}) });
  signaler('donnees');
  noter().then((d) => { if (d) pousserMaintenant(); }).catch(() => undefined);
}

/** Client de l'appli auprès du service de connexion commun : Keycloak CAPIT (realm capit, 23/11/2026 ; remplace connect.capit.net et
 *  l'émetteur https://affectionplus.com/connexion). Client public `affectionplus-appli`, code + PKCE S256, retour par le schéma de l'appli ;
 *  le jeton d'identité Keycloak est envoyé tel quel à POST /api/compte/oidc, qui en tire le numéro de compte (capit-identite). Les
 *  versions déjà installées gardent l'ancien fournisseur, toujours actif.
 *  Authentification TOUJOURS fraîche (connexion.ts : prompt=login, ou prompt=create + max_age=0) : le schéma de retour privé peut être
 *  déclaré par une autre appli, qui obtiendrait sinon un code sans écran grâce à la session web partagée ; le serveur refuse à ce client
 *  un jeton dont auth_time a plus de 5 minutes (compte_api.js routeOidc). */
export const OIDC_EMETTEUR = 'https://auth.capit.net/realms/capit';
export const OIDC = {
  client: 'affectionplus-appli',
  retour: 'com.affectionplus.app:/connexion',
  decouverte: {
    authorizationEndpoint: OIDC_EMETTEUR + '/protocol/openid-connect/auth',
    tokenEndpoint: OIDC_EMETTEUR + '/protocol/openid-connect/token',
    endSessionEndpoint: OIDC_EMETTEUR + '/protocol/openid-connect/logout',
  },
};

/** Ouvre la session de l'appli avec le jeton d'identité du service commun. Erreurs : jeton (401), authentification (401 : le serveur
 *  refuse à l'appli un jeton dont l'authentification a plus de 5 minutes), bloque, adresse (403), compte_deja_relie (409), trop, reseau.
 *  memeCompte (import du profil depuis un réseau social, profil-photo.tsx : la personne est déjà connectée) : si le réseau mène à un AUTRE
 *  compte, rien ne change sur l'appareil (ni session, ni données) ; la session que le serveur vient d'ouvrir est refermée ; erreur
 *  « autre_compte ». */
export async function connecterOidc(idToken: string, memeCompte = false): Promise<Reponse> {
  const avant = actuel;
  const j = await api('oidc', { id_token: idToken, client_id: OIDC.client, jeton_local: await jetonLocal(), appareil: 'appli' });
  if (j.ok && memeCompte && avant && autreCompte(avant, j)) {
    if (typeof j.session === 'string' && j.session) fermerSession(j.session).catch(() => undefined);
    return { ok: false, erreur: 'autre_compte', statut: 409 };
  }
  if (j.ok) await ouvrir(j);
  return j;
}
/** La réponse de connexion est-elle celle d'un autre compte que c ? Par le numéro quand les deux sont connus, sinon par l'adresse. */
function autreCompte(c: Compte, j: Reponse): boolean {
  const id = idValide(j.id);
  if (id !== undefined && c.id !== undefined) return String(id) !== String(c.id);
  return String(j.courriel || '').trim().toLowerCase() !== c.courriel.trim().toLowerCase();
}
/** Ferme sur le serveur une session qui n'est pas celle de l'appareil (POST /api/compte/deconnexion avec SON jeton). */
async function fermerSession(session: string): Promise<void> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const minuterie = ctrl ? setTimeout(() => ctrl.abort(), DELAI) : null;
  try {
    await fetch(SITE + 'api/compte/deconnexion', { method: 'POST', cache: 'no-store', body: '{}', signal: ctrl ? ctrl.signal : undefined,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: 'Bearer ' + session } });
  } catch { /* réseau : la session expirera d'elle-même */ } finally { if (minuterie) clearTimeout(minuterie); }
}

/** Session refusée par le serveur (401 : expirée, supprimée) : le compte est oublié sur l'appareil s'il s'agit toujours de la même. */
export async function oublierSession(session: string): Promise<void> {
  await assurer();
  if (actuel && actuel.session === session) await oublierCompteLocal();
}

/** Présence (activite_api.js, 07/10/2026 soir) : POST /api/presence {appareil:'appli'}, appelé toutes les 60 s par le contexte quand
 *  l'appli est au premier plan et qu'un compte est connecté (en ligne, dernière connexion) ; 401 = la session est oubliée. Renvoie le
 *  pays déduit de l'adresse IP (code ISO à deux lettres) ou null. */
export async function presence(): Promise<string | null> {
  await assurer();
  const c = actuel;
  if (!c) return null;
  const j = await appelApi('api/presence', { appareil: 'appli' });
  if (!actuel || actuel.session !== c.session) return null;   // déconnecté entre-temps
  if (j.statut === 401) { await oublierCompteLocal(); return null; }
  if (!j.ok) return null;
  return typeof j.pays_ip === 'string' && /^[A-Z]{2}$/.test(j.pays_ip) ? j.pays_ip : null;
}

/** La lettre pour l'adresse du compte connecté : abonnement direct (adresse prouvée par la session, case cochée par la personne) ou
 *  désabonnement ; POST /api/compte/newsletter. Erreurs : consentement, session, trop, indisponible, reseau. */
export async function lettre(abonne: boolean, langue: string): Promise<Reponse> {
  await assurer();
  const j = await api('newsletter', abonne ? { abonne: true, consentement: 'oui', langue, page: 'appli' } : { abonne: false });
  if (j.ok && actuel) await garderCompte({ ...actuel, newsletter: typeof j.newsletter === 'string' ? j.newsletter : null });
  return j;
}

/** Change (ou crée) le mot de passe du compte connecté (POST /api/compte/mot-de-passe, même route que le site). Erreurs : court (400),
 *  actuel (401 : actuel faux, ou absent alors que le compte en a un), session (401), trop (429 : 5 essais faux par heure et par compte,
 *  10 par adresse IP), reseau. */
export async function changerMdp(ancien: string, nouveau: string): Promise<Reponse> {
  await assurer();
  const j = await api('mot-de-passe', { actuel: ancien, nouveau });
  if (j.ok && actuel) await garderCompte({ ...actuel, mdp: true });
  return j;
}

/** Le serveur dit que le compte a un mot de passe (posé ailleurs entre-temps) : l'écran « Changer mon mot de passe » demande l'actuel. */
export async function noterMdp(): Promise<void> {
  await assurer();
  if (actuel && !actuel.mdp) await garderCompte({ ...actuel, mdp: true });
}

/** Connexion par le jeton d'identité Google. Erreurs : consentement (409, compte à créer), google (401), trop, reseau. */
export async function connecterGoogle(credential: string, langue: string, consentement: boolean): Promise<Reponse> {
  const corps: Record<string, string> = { credential, langue, jeton_local: await jetonLocal(), appareil: 'appli' };
  if (consentement) corps.consentement = 'oui';
  const j = await api('google', corps);
  if (j.ok) await ouvrir(j);
  return j;
}

/** Connexion « Se connecter avec Apple » (iPhone, 12/10/2026, règle App Store 4.8) : jeton d'identité Apple + nonce brut (Apple a reçu
 *  son SHA-256), code d'autorisation (révocation à la suppression du compte), prénom donné à la première autorisation seulement.
 *  POST /api/compte/apple. Erreurs : consentement (409, compte à créer), apple (401), courriel (400 : Apple n'a pas donné d'adresse),
 *  trop, reseau. */
export async function connecterApple(identityToken: string, nonce: string, code: string | null, prenom: string, langue: string, consentement: boolean): Promise<Reponse> {
  const corps: Record<string, string> = { identityToken, nonce, langue, jeton_local: await jetonLocal(), appareil: 'appli' };
  if (code) corps.code = code;
  if (prenom) corps.prenom = prenom.slice(0, 40);
  if (consentement) corps.consentement = 'oui';
  const j = await api('apple', corps);
  if (j.ok) await ouvrir(j);
  return j;
}

/** Déconnexion : ce qui attend encore part d'abord (4 s au plus ; ce qui n'a pas pu partir reste marqué et gagnera à la prochaine
 *  connexion), puis la session est fermée sur le serveur (attendu 3 s au plus : fermer l'appli aussitôt ne laisse pas la session ouverte) ;
 *  les données restent sur l'appareil. La session web d'auth.capit.net n'est pas fermée : l'appli demande de toute façon une authentification
 *  fraîche à chaque connexion (connexion.ts). */
export async function deconnecter(): Promise<void> {
  await assurer();
  if (!actuel) return;
  try {
    if (await noter()) await Promise.race([pousserMaintenant(), new Promise<void>((r) => setTimeout(r, 4000))]);
  } catch { /* rien : la déconnexion continue */ }
  if (!actuel) return;
  // l'en-tête est lu au départ de l'appel, avant l'effacement ci-dessous
  const fermeture = api('deconnexion', {}).then(() => undefined, () => undefined);
  let minuterie: ReturnType<typeof setTimeout> | null = null;
  await Promise.race([fermeture, new Promise<void>((r) => { minuterie = setTimeout(r, 3000); })]);
  if (minuterie) clearTimeout(minuterie);
  await oublierCompteLocal();
}

/** Suppression du compte sur le serveur (POST /api/compte/supprimer, après la confirmation de « Mon compte ») : tout ce que le compte
 *  garde est effacé (informations, messages, j'aime, historique de connexion, abonnement à la lettre) ; les données de l'appareil
 *  restent. { ok } si c'est fait ; { ok: false, erreur: 'session' } si la session n'existait déjà plus (compte oublié sur l'appareil, rien
 *  de supprimé : il faut se reconnecter) ; sinon { ok: false, erreur: 'trop' | 'reseau' | … }.
 *  apple_revocation précise si le retrait de l'autorisation Apple doit encore être finalisé après la suppression. */
export async function supprimer(): Promise<{ ok: boolean; erreur?: string; apple_revocation?: 'en_attente' | 'manuelle' }> {
  await assurer();
  if (!actuel) return { ok: false, erreur: 'session' };
  const j = await api('supprimer', {});
  if (j.ok || j.statut === 401) {
    if (j.ok) await AsyncStorage.removeItem(K_SALE).catch(() => undefined);   // compte effacé : plus rien à lui envoyer
    await oublierCompteLocal();
    // 401 : la session était déjà fermée (expirée, mot de passe changé ailleurs) : RIEN n'a été supprimé (revue du 07/10/2026 nuit)
    if (!j.ok) return { ok: false, erreur: 'session' };
    if (j.apple_revocation === 'en_attente' || j.apple_revocation === 'manuelle') return { ok: true, apple_revocation: j.apple_revocation };
    return { ok: true };
  }
  return { ok: false, erreur: typeof j.erreur === 'string' ? j.erreur : 'reseau' };
}

/** L'adresse de connexion du compte vient d'être changée (bloc « Adresse de connexion » du site, dans une page ouverte dans l'appli ; j = { id,
 *  courriel } comme la réponse de /api/compte/courriel/confirmer) : la session, la base convenue et le propriétaire des données suivent
 *  la nouvelle adresse, SANS rien effacer ni renvoyer (même compte, mêmes données). Même nom et même règle que compte.js adresseChangee ;
 *  seul ajout : un numéro différent de celui de la session est un autre compte, jamais repris (faux). */
export async function adresseChangee(j: { id?: unknown; courriel?: unknown }): Promise<boolean> {
  await assurer();
  const c = actuel;
  if (!c || !j || typeof j.courriel !== 'string' || !j.courriel) return false;
  const id = idValide(j.id);
  if (id !== undefined && c.id !== undefined && String(id) !== String(c.id)) return false;
  const nouveau: Compte = { ...c, courriel: j.courriel, ...(id !== undefined ? { id } : {}) };
  await enFile(async () => {
    const b = baseDe(lireJson(await AsyncStorage.getItem(K_BASE).catch(() => null)), c);   // lue AVANT de changer l'adresse : elle peut encore être rangée sous l'ancienne
    await garderCompte(nouveau);
    if (b) await garderBase(nouveau, b);                                                     // même base, même empreinte
    const np = noterProprio(nouveau);
    if (np) await garderProprio(np);
  });
  return true;
}

/** La page du site ouverte dans l'appli a changé « ap.compte » (connexion, déconnexion) : l'appli reprend la session.
 *  La date de synchro de la page n'est pas reprise : elle dit que la vue web a reçu le compte, pas l'appareil (scores, votes…).
 *  Même session : seules l'adresse posée par la page (changée dans « Adresse de connexion ») et le numéro du compte, qu'elle a appris
 *  avant l'appli, sont repris (adresseChangee). */
export async function adopterCompte(brut: string | null): Promise<void> {
  await assurer();
  const c = nettoyerCompte(lireJson(brut));
  if (!c) { if (actuel) await oublierCompteLocal(); return; }
  if (!actuel || actuel.session !== c.session) {   // connexion faite dans la page : c'est une connexion, l'appli reçoit les données du compte
    arreterEnvois();
    await garderCompte({ ...(c.id !== undefined ? { id: c.id } : {}), courriel: c.courriel, session: c.session, sync: null, depuis: c.depuis });
    tirerALaConnexion().catch(() => undefined);
    return;
  }
  if (c.id !== undefined && actuel.id !== undefined && String(c.id) !== String(actuel.id)) return;   // page d'un autre compte : rien n'est repris
  const courriel = c.courriel || actuel.courriel;
  const id = actuel.id === undefined ? c.id : undefined;   // le numéro de la session, reçu du serveur, n'est jamais remplacé par celui de la page
  if (courriel !== actuel.courriel || id !== undefined) await adresseChangee({ id, courriel });
}
