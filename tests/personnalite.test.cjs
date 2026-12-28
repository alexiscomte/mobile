/* global __dirname */
// Contrat Lot 9 (Module Personnalité & Couple) :
// 1. Contrat `perso` dans src/compte.ts (aucun envoi sans consentement explicite version 1, envoi après coche,
//    effacement `perso: null`, fusion à la connexion, isolement appareil partagé).
// 2. Isolement strict `ap.perso:*` vis-à-vis de `apq:` dans compte.ts, quiz.tsx et personnalite.tsx.
// 3. Routage `nav.ts` (9 langues solo + Duo ?duo=/#duo=, redirections 301, articles éditoriaux préservés).
// 4. Conformité native (zéro lien Stripe, zéro marque déposée interdite, déclaration dans _layout.tsx).
// journal des paiements (src/trace.ts) : sans effet dans les essais
const TRACE = { tracerPaiement() {}, async surveillerAchats() {} };
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function transpiler(fichier) {
  return ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', fichier), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
}

const SOURCE_COMPTE = transpiler('compte.ts');
const SOURCE_CT = transpiler('compat_tests.ts');
const SOURCE_NAV = transpiler('nav.ts');

function charger(source, modules, globaux = {}) {
  const sortie = {};
  const noms = Object.keys(globaux);
  new Function('exports', 'require', ...noms, source)(
    sortie,
    (n) => {
      if (n === '@/trace') return TRACE; assert.ok(modules[n], 'dépendance connue : ' + n);
      return modules[n];
    },
    ...noms.map((n) => globaux[n]),
  );
  return sortie;
}

function appareil(t, { stockage = {}, routes = {} } = {}) {
  const memoire = new Map(Object.entries(stockage).map(([k, v]) => [k, JSON.stringify(v)]));
  const asyncStorage = {
    getItem: async (k) => memoire.get(k) ?? null,
    setItem: async (k, v) => { memoire.set(k, v); },
    removeItem: async (k) => { memoire.delete(k); },
    multiGet: async (cles) => cles.map((k) => [k, memoire.get(k) ?? null]),
    multiSet: async (paires) => { paires.forEach(([k, v]) => memoire.set(k, v)); },
    multiRemove: async (cles) => { cles.forEach((k) => memoire.delete(k)); },
    getAllKeys: async () => [...memoire.keys()],
  };
  const minuteries = new Set();
  const minuterie = (f, ms) => {
    const h = setTimeout(() => { minuteries.delete(h); f(); }, Math.min(ms, 20));
    minuteries.add(h);
    return h;
  };
  const couper = (h) => { minuteries.delete(h); clearTimeout(h); };
  t.after(() => { minuteries.forEach(clearTimeout); minuteries.clear(); });
  const appels = [];
  const fetch = async (url, options = {}) => {
    const chemin = String(url).replace('https://affectionplus.com/', '');
    const demande = {
      chemin,
      methode: options.method || 'GET',
      session: String((options.headers || {}).Authorization || '').replace('Bearer ', ''),
      corps: options.body ? JSON.parse(options.body) : undefined,
    };
    appels.push(demande);
    let r = routes[demande.methode + ' ' + chemin];
    if (typeof r === 'function') r = r(demande);
    if (!r) throw new Error('appel réseau imprévu : ' + demande.methode + ' ' + chemin);
    return { status: r.statut, json: async () => r.corps };
  };
  const sur = require('./aide-coffre.cjs').coffreSur();
  const modules = {
    '@react-native-async-storage/async-storage': asyncStorage,
    './site': { SITE: 'https://affectionplus.com/' },
    './session-sure': sur.module,
  };
  modules['./compat_tests'] = charger(SOURCE_CT, modules);
  const api = charger(SOURCE_COMPTE, modules, { fetch, setTimeout: minuterie, clearTimeout: couper });
  const lu = (k) => { const v = memoire.get(k); return v === undefined ? null : JSON.parse(v); };
  const posts = () => appels.filter((a) => a.methode === 'POST' && a.chemin === 'api/compte/donnees');
  return { api, memoire, appels, lu, posts, coffre: sur };
}

async function attendre(ms = 60) {
  await new Promise((r) => setTimeout(r, ms));
}

const SCORES_EX = {
  domaines: { O: 72, C: 54, E: 48, A: 66, N: 38 },
  H: 69,
  facettes: null,
  famille: 'explorateur',
  nuance: 'explorateur_complice',
  equilibre: false,
};

const CONSENT_OK = { date: '2026-12-06T12:00:00.000Z', version: 1 };

test('compte.ts : ap.perso:* sans consentement n’est jamais envoyé et reste isolé de apq:', async (t) => {
  const { api, posts, coffre } = appareil(t, {
    stockage: {
      'ap.compte': { id: 10, courriel: 'alex@example.test', sync: '2026-12-06T00:00:00.000Z' },
      'ap.compte.proprio': { id: 'c:10' },
      'ap.compte.base': { id: 10, courriel: 'alex@example.test', donnees: { profil: {}, scores: {} } },
      'ap.compte.empreinte': 'ancien',
      'apq:qcm1': { s: 4, n: 5, d: '2026-12-06' },
      'ap.perso:profil': { v: 1, m: '2026-12-06T12:00:00.000Z', mode: '34', reponses: { O1_1: 4 }, scores: SCORES_EX, historique: [], consentement: null },
      'ap.perso:qattach': { v: 1, style: 'sec', rang: 1, d: '2026-12-06' },
      'ap.perso:duos': [{ code: 'K7M4P9', j: '0123456789abcdef0123456789abcdef', role: 0, autrePrenom: 'Camille', m: '2026-12-06T12:10:00.000Z' }],
    },
    routes: {
      'POST api/compte/donnees': { statut: 200, corps: { ok: true, id: 10 } },
    },
  });
  await coffre.module.ecrireSession('S-10', 10, 'alex@example.test');
  await api.chargerCompte();
  api.pousser();
  await attendre();

  const envois = posts();
  assert.equal(envois.length, 1);
  assert.equal(envois[0].corps.donnees.perso, undefined, 'aucun champ perso sans consentement explicite');
  assert.deepEqual(Object.keys(envois[0].corps.donnees.scores), ['qcm1'], 'seul apq:* entre dans scores');
});

test('compte.ts : après consentement explicite version 1, perso part avec qattach et duos, puis effacerPersoCompte envoie perso: null', async (t) => {
  const { api, memoire, posts, lu, coffre } = appareil(t, {
    stockage: {
      'ap.compte': { id: 11, courriel: 'camille@example.test', sync: '2026-12-06T00:00:00.000Z' },
      'ap.compte.proprio': { id: 'c:11' },
      'ap.compte.base': { id: 11, courriel: 'camille@example.test', donnees: { profil: {}, scores: {} } },
      'ap.compte.empreinte': 'ancien',
      'ap.perso:profil': { v: 1, m: '2026-12-06T12:00:00.000Z', mode: '34', reponses: { O1_1: 4 }, scores: SCORES_EX, historique: [{ d: '2026-12-06', mode: '34', domaines: SCORES_EX.domaines, H: 69 }], consentement: CONSENT_OK },
      'ap.perso:qattach': { v: 1, style: 'sec', rang: 1, d: '2026-12-06' },
      'ap.perso:duos': [{ code: 'K7M4P9', j: '0123456789abcdef0123456789abcdef', role: 0, autrePrenom: 'Alex', m: '2026-12-06T12:10:00.000Z' }],
    },
    routes: {
      'POST api/compte/donnees': { statut: 200, corps: { ok: true, id: 11 } },
    },
  });
  await coffre.module.ecrireSession('S-11', 11, 'camille@example.test');
  await api.chargerCompte();
  api.pousser();
  await attendre();

  let envois = posts();
  assert.equal(envois.length, 1);
  const p = envois[0].corps.donnees.perso;
  assert.ok(p, 'perso envoyé après consentement');
  assert.equal(p.v, 1);
  assert.equal(p.mode, '34');
  assert.deepEqual(p.consentement, CONSENT_OK);
  assert.equal(p.qattach.style, 'sec');
  assert.equal(p.duos.length, 1);
  assert.equal(p.duos[0].code, 'K7M4P9');
  assert.ok(lu('ap.compte.base').donnees.perso, 'baseApres conserve perso');

  // Effacement 1 clic local + serveur
  memoire.delete('ap.perso:profil');
  memoire.delete('ap.perso:qattach');
  memoire.delete('ap.perso:duos');
  api.effacerPersoCompte();
  await attendre();

  envois = posts();
  assert.equal(envois.length, 2);
  assert.equal(envois[1].corps.donnees.perso, null, 'effacement explicite envoie perso: null');
  assert.equal(lu('ap.compte.base').donnees.perso, undefined, 'baseApres supprime perso après null');
});

test('compte.ts : à la connexion, un perso serveur sans consentement est ignoré ; un perso valide est appliqué ; un autre compte vide ap.perso:*', async (t) => {
  const { api, lu } = appareil(t, {
    stockage: {
      'ap.compte.proprio': { id: 'c:99', d: { p: {}, s: {}, f: [], c: [] } },
      'ap.perso:profil': { v: 1, m: '2026-12-05T10:00:00.000Z', mode: '34', reponses: { O1_1: 5 }, scores: SCORES_EX, historique: [], consentement: CONSENT_OK },
      'ap.perso:qattach': { v: 1, style: 'anx', rang: 2, d: '2026-12-05' },
      'ap.perso:duos': [{ code: 'AAAAAA', j: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', role: 0, autrePrenom: 'Ancien', m: '2026-12-05T10:00:00.000Z' }],
    },
    routes: {
      'POST api/compte/oidc': {
        statut: 200,
        corps: {
          ok: true,
          id: 22,
          courriel: 'nouveau@example.test',
          session: 'S-22',
          sondage_jeton: '',
          sondages: {},
          donnees: {
            profil: { prenom: 'Sam' },
            // consentement invalide (version: 2) -> doit être rejeté !
            perso: { v: 1, m: '2026-12-06T12:00:00.000Z', mode: '34', scores: SCORES_EX, reponses: {}, historique: [], duos: [], consentement: { date: '2026-12-06T12:00:00.000Z', version: 2 } },
          },
        },
      },
      'POST api/compte/donnees': { statut: 200, corps: { ok: true, id: 22 } },
    },
  });

  await api.connecterOidc('id-token-test');
  await attendre();

  assert.equal(lu('ap.perso:profil'), null, 'ancien propriétaire vidé et perso serveur sans consentement v1 ignoré');
  assert.equal(lu('ap.perso:qattach'), null, 'ap.perso:qattach de l’ancien propriétaire vidé');
  assert.equal(lu('ap.perso:duos'), null, 'ap.perso:duos de l’ancien propriétaire vidé');
});

test('nav.ts : routage des 11 langues vers /personnalite (solo, Duo ?duo=/#duo=, 301) sans détourner les articles éditoriaux', () => {
  const appels = [];
  const router = { push: (arg) => appels.push(arg) };
  const nav = charger(SOURCE_NAV, {
    './moteur/comparateur': { choixDepuisUrl: () => null },
    './site': {
      SITE: 'https://affectionplus.com/',
      page: () => ({ u: 'fr/index.html', t: 'Accueil', d: '' }),
      urlPage: () => 'https://affectionplus.com/fr/index.html?app=1',
    },
  });

  const sections = nav.SECTIONS_PERSONNALITE;
  assert.equal(Object.keys(sections).length, 11);

  for (const [lg, sec] of Object.entries(sections)) {
    const solo = nav.personnaliteDepuisUrl(`https://affectionplus.com/${lg}/${sec.slug}/`);
    assert.deepEqual(solo, { lg, mode: 'solo' }, 'solo ' + lg);

    const soloIdx = nav.personnaliteDepuisUrl(`${lg}/${sec.slug}/index.html`);
    assert.deepEqual(soloIdx, { lg, mode: 'solo' }, 'solo index ' + lg);

    const urlDuo = nav.urlInvitationDuo(lg, 'K7M4P9');
    assert.equal(urlDuo, `https://affectionplus.com/${lg}/${sec.slug}/${sec.couple}.html?duo=K7M4P9#duo=K7M4P9`);

    const duo = nav.personnaliteDepuisUrl(urlDuo);
    assert.deepEqual(duo, { lg, mode: 'duo', duo: 'K7M4P9' }, 'duo ' + lg);

    const duoHash = nav.personnaliteDepuisUrl(`https://affectionplus.com/${lg}/${sec.slug}/${sec.couple}.html#duo=K7M4P9`);
    assert.deepEqual(duoHash, { lg, mode: 'duo', duo: 'K7M4P9' }, 'duo hash ' + lg);
  }

  // Redirections 301 françaises
  assert.deepEqual(nav.personnaliteDepuisUrl('https://affectionplus.com/personalite/'), { lg: 'fr', mode: 'solo' });
  assert.deepEqual(nav.personnaliteDepuisUrl('https://affectionplus.com/personnalite'), { lg: 'fr', mode: 'solo' });
  assert.deepEqual(nav.personnaliteDepuisUrl('https://affectionplus.com/fr/personalite/'), { lg: 'fr', mode: 'solo' });

  // Articles éditoriaux préservés
  assert.equal(nav.personnaliteDepuisUrl('fr/personnalite/ouverture-en-amour.html'), null);
  assert.equal(nav.personnaliteDepuisUrl('https://affectionplus.com/en/personality/love-portraits.html'), null);

  nav.ouvrir(router, 'https://affectionplus.com/fr/personnalite/couple.html?duo=K7M4P9#duo=K7M4P9', 'Duo');
  assert.deepEqual(appels[0], { pathname: '/personnalite', params: { lg: 'fr', mode: 'duo', duo: 'K7M4P9' } });

  nav.ouvrirArticle(router, 'fr/personnalite/ouverture-en-amour.html');
  assert.deepEqual(appels[1], { pathname: '/article', params: { u: 'fr/personnalite/ouverture-en-amour.html' } });
});

test('conformité Lot 9 : quiz.tsx, personnalite.tsx et _layout.tsx respectent l’isolement ap.perso:* et zéro lien Stripe / marque déposée', () => {
  const quizSrc = fs.readFileSync(path.join(__dirname, '../src/app/quiz.tsx'), 'utf8');
  const persoSrc = fs.readFileSync(path.join(__dirname, '../src/app/personnalite.tsx'), 'utf8');
  const layoutSrc = fs.readFileSync(path.join(__dirname, '../src/app/_layout.tsx'), 'utf8');

  assert.match(layoutSrc, /name="personnalite"/, '_layout.tsx déclare personnalite');
  assert.match(quizSrc, /ap\.perso:qattach/, 'quiz.tsx écrit ap.perso:qattach');
  assert.doesNotMatch(quizSrc, /apq:qattach/, 'quiz.tsx n’écrit jamais apq:qattach');

  // Vérifier hors commentaires que personnalite.tsx n'écrit jamais apq: et n'a aucun lien Stripe ni marque déposée
  const persoSansCom = persoSrc.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(persoSansCom, /apq:/, 'personnalite.tsx n’utilise jamais apq:');
  assert.doesNotMatch(persoSansCom, /stripe/i, 'personnalite.tsx ne contient aucun lien Stripe');
  assert.match(persoSansCom, /router\.push\(['"]\/annuaire['"]\)/, 'personnalite.tsx ouvre l’écran natif annuaire.tsx');
  assert.match(persoSansCom, /personality_premium_access/, 'personnalite.tsx lit personality_premium_access');

  for (const marque of ['MBTI', 'Myers-Briggs', 'NEO-PI-R', '5 Love Languages', 'Five Love Languages', 'RHETI', 'HEXACO-PI-R', 'ECR-R', 'BFI-2']) {
    assert.ok(!persoSansCom.includes(marque), 'marque déposée absente : ' + marque);
  }

  // Modification 1 : aucune mention de purge à 30 jours en FR/EN ; affichage visible de la proximité et de son avertissement
  assert.doesNotMatch(persoSansCom, /purg[eé]\s+apr[eè]s\s+30\s+jours/i, 'aucune purge 30 jours en FR');
  assert.doesNotMatch(persoSansCom, /purged\s+after\s+30\s+days/i, 'aucune purge 30 jours en EN');
  assert.match(persoSansCom, /proximite_libelle/, 'personnalite.tsx affiche proximite_libelle');
  assert.match(persoSansCom, /proximite_avertissement/, 'personnalite.tsx affiche proximite_avertissement');
  assert.match(persoSansCom, /Proximité de vos profils : \{pct\} %/, 'libellé FR de proximité présent');
  assert.match(persoSansCom, /Profile similarity: \{pct\}%/, 'libellé EN de proximité présent');
  assert.match(persoSansCom, /Dyrenforth et al\., 2010/, 'avertissement scientifique Dyrenforth présent');
  assert.match(persoSansCom, /Malouff et al\., 2010/, 'avertissement scientifique Malouff présent');
});

test('moteur embarqué (src/moteur/personnalite_moteur.js) : formule de proximité hors H et avertissement', () => {
  const moteurSrc = fs.readFileSync(path.join(__dirname, '../src/moteur/personnalite_moteur.js'), 'utf8');
  const transp = ts.transpileModule(moteurSrc, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = charger(transp, {});
  const M = mod.AP_PERSO;
  assert.ok(M && typeof M.comparerDuo === 'function' && typeof M.calculerProximite === 'function');

  const a = { domaines: { O: 78, C: 42, E: 64, A: 70, N: 35 }, H: 75, qattach: 'sec' };
  const b = { domaines: { O: 40, C: 44, E: 60, A: 68, N: 72 }, H: 30, qattach: 'anx' };
  const comp = M.comparerDuo(a, b);
  assert.equal(comp.proximite, 83);
  assert.equal(M.calculerProximite({ ...a, H: 0 }, { ...b, H: 100 }), 83, 'H est exclu du calcul');
  assert.equal(M.calculerProximite({ domaines: { O: 0, C: 0, E: 0, A: 0, N: 0 } }, { domaines: { O: 100, C: 100, E: 100, A: 100, N: 100 } }), 0);
  assert.equal(M.calculerProximite(a, a), 100);

  const rendu = M.composerDuoTexte(comp, {
    duo: {
      proximite_libelle: 'Proximité de vos profils : {pct} %',
      proximite_avertissement: 'Moins de 0,5 % (Dyrenforth et al., 2010 ; Malouff et al., 2010).',
      ressemblance_par_trait: { C: { equilibre: 'Proches.' } },
      ecart_par_trait: { O: { texte: 'Écart.', conseil: 'Conseil.' } },
      axes_relation: { proche: 'Proche', complementaire: 'Complémentaire', contraste: 'Contraste' },
      comparaison_h: { contraste: 'H.' },
      attachement_duo: { different: 'Diff.' },
      rapport_complet_intro: 'Intro.',
      note_methode: 'Note.',
    },
  }, true);
  assert.equal(rendu.apercu.proximite, 83);
  assert.equal(rendu.apercu.proximite_libelle, 'Proximité de vos profils : 83 %');
  assert.ok(rendu.apercu.proximite_avertissement.includes('Dyrenforth'));
});
