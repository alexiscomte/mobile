'use strict';
// Test de QI de l'appli principale (20/12/2026) :
// - src/qi-achat.ts : intention serveur liée au compte (appAccountToken sur iOS, obfuscatedProfileId sur Android), compte exigé avant l'achat,
//   transaction finalisée en NON consommable après l'accord du serveur seulement, droit déjà ouvert = aucun achat, restauration, rapport lu avec la session
// - src/qi/qi_gen.js : copie conforme du site (comparée au fichier du site s'il est présent)
// - src/nav.ts : la page du test ouvre l'écran natif, le comparatif reste une page web
// - src/qi/qi.json : neuf langues, mêmes clés, aucun prix écrit
// journal des paiements (src/trace.ts) : sans effet dans les essais
const TRACE = { tracerPaiement() {}, async surveillerAchats() {} };
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const SRC = path.join(__dirname, '..', 'src');
const PRODUIT = 'com.affectionplus.app.qi';
const compiler = (nom) => ts.transpileModule(fs.readFileSync(path.join(SRC, nom), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  .replace(/Promise\.resolve\(\)\.then\(\(\) => __importStar\(require\('expo-iap'\)\)\)/g, "Promise.resolve(require('expo-iap'))")
  .replace(/import\('expo-iap'\)/g, "Promise.resolve(require('expo-iap'))");
const CODE_ACHAT = compiler('qi-achat.ts');

function banc(plateforme, o = {}) {
  const a = { api: [], finish: [], request: [], restore: 0 };
  const iap = {
    initConnection: async () => true,
    fetchProducts: async () => o.produits || [{ id: PRODUIT, displayPrice: '12,99 €' }],
    finishTransaction: async (x) => { a.finish.push(x); },
    requestPurchase: async (x) => { a.request.push(x); if (o.surDemande) o.surDemande(a); },
    getAvailablePurchases: async () => o.disponibles || [],
    getPendingTransactionsIOS: async () => o.enAttente || [],
    restorePurchases: async () => { a.restore += 1; },
    purchaseUpdatedListener: (f) => { a.ecoute = f; return { remove() {} }; },
    purchaseErrorListener: (f) => { a.ecouteErreur = f; return { remove() {} }; },
    ErrorCode: { UserCancelled: 'user-cancelled' },
  };
  const reponses = o.reponses || {};
  const req = (m) => {
    if (m === 'react-native') return { Platform: { OS: plateforme } };
    if (m === '@/trace') return TRACE;
    if (m === 'expo-iap') return iap;
    if (m === '@/compte') return {
      compteActuel: () => (o.sansCompte ? null : { session: 's' }),
      appelApi: async (chemin, corps, methode) => {
        a.api.push([chemin, corps, methode]);
        const r = reponses[chemin];
        return typeof r === 'function' ? r(corps) : r || { ok: true, statut: 200 };
      },
    };
    throw new Error('module ' + m);
  };
  const mod = { exports: {} };
  vm.runInThisContext('(function (exports, require, module) {\n' + CODE_ACHAT + '\n})')(mod.exports, req, mod);
  return { m: mod.exports, a };
}
const INTENTION = { ok: true, statut: 200, jeton: '11111111-2222-4333-8444-555555555555', produit: PRODUIT, jeton_compte: '99999999-2222-4333-8444-555555555555' };

test('prix lu dans le magasin, jamais écrit', async () => {
  assert.equal(await banc('ios').m.lirePrixQi(), '12,99 €');
  assert.equal(await banc('ios', { produits: [] }).m.lirePrixQi(), '');
  assert.equal(await banc('web').m.lirePrixQi(), '');
});

test('iOS : intention du compte dans appAccountToken, serveur puis finishTransaction non consommable', async () => {
  const { m, a } = banc('ios', {
    reponses: { 'api/qi/intention': INTENTION },
    surDemande: (x) => setTimeout(() => x.ecoute({ productId: PRODUIT, purchaseToken: 'jws-1' }), 0),
  });
  const r = await m.acheterQi();
  assert.deepEqual(r, { ok: true });
  assert.deepEqual(a.api[0], ['api/qi/intention', { plateforme: 'apple' }, undefined]);
  const d = a.request[0].request.apple;
  assert.equal(d.sku, PRODUIT);
  assert.equal(d.appAccountToken, INTENTION.jeton);
  assert.equal(d.andDangerouslyFinishTransactionAutomatically, false);
  assert.deepEqual(a.api[1], ['api/qi/apple/transaction', { signedTransaction: 'jws-1' }, undefined]);
  assert.equal(a.finish.length, 1);
  assert.equal(a.finish[0].isConsumable, false);
});

test('Android : jeton dans obfuscatedProfileId, compte dans obfuscatedAccountId', async () => {
  const { m, a } = banc('android', {
    reponses: { 'api/qi/intention': INTENTION },
    surDemande: (x) => setTimeout(() => x.ecoute({ productId: PRODUIT, purchaseToken: 'tok', purchaseState: 'purchased' }), 0),
  });
  assert.equal((await m.acheterQi()).ok, true);
  const d = a.request[0].request.google;
  assert.deepEqual(d.skus, [PRODUIT]);
  assert.equal(d.obfuscatedProfileId, INTENTION.jeton);
  assert.equal(d.obfuscatedAccountId, INTENTION.jeton_compte);
  assert.deepEqual(a.api[1], ['api/qi/google/transaction', { purchaseToken: 'tok' }, undefined]);
  assert.equal(a.finish[0].isConsumable, false);
});

test('sans compte : aucun appel, connexion demandée ; droit déjà ouvert : aucun paiement', async () => {
  const sans = banc('ios', { sansCompte: true });
  assert.deepEqual(await sans.m.acheterQi(), { ok: false, session: true, erreur: 'session' });
  assert.equal(sans.a.api.length + sans.a.request.length, 0);
  const deja = banc('ios', { reponses: { 'api/qi/intention': { ok: false, statut: 409, erreur: 'deja' } } });
  assert.deepEqual(await deja.m.acheterQi(), { ok: true, deja: true });
  assert.equal(deja.a.request.length, 0);
});

test('annulation et refus du serveur : transaction laissée ouverte', async () => {
  const annule = banc('ios', { reponses: { 'api/qi/intention': INTENTION }, surDemande: (x) => setTimeout(() => x.ecouteErreur({ code: 'user-cancelled' }), 0) });
  assert.deepEqual(await annule.m.acheterQi(), { ok: false, annule: true });
  const refus = banc('ios', { reponses: { 'api/qi/apple/transaction': { ok: false, statut: 503, erreur: 'indisponible' } } });
  assert.equal((await refus.m.traiterQi({ productId: PRODUIT, purchaseToken: 'jws' })).ok, false);
  assert.equal(refus.a.finish.length, 0);
  const autre = banc('ios', { reponses: { 'api/qi/apple/transaction': { ok: false, statut: 403, erreur: 'autre_compte' } } });
  assert.equal((await autre.m.traiterQi({ productId: PRODUIT, purchaseToken: 'jws' })).autreCompte, true);
  const att = banc('android');
  assert.equal((await att.m.traiterQi({ productId: PRODUIT, purchaseToken: 't', purchaseState: 'pending' })).enAttente, true);
  assert.equal(att.a.api.length, 0);
  assert.equal((await banc('ios').m.traiterQi({ productId: 'com.affectionplus.app.dossier.unite', purchaseToken: 'x' })).ok, false, 'autre produit ignoré');
});

test('paiement encaissé pas encore accepté : repris avant tout nouvel achat', async () => {
  const { m, a } = banc('ios', { enAttente: [{ productId: PRODUIT, purchaseToken: 'jws-ancien' }] });
  assert.deepEqual(await m.acheterQi(), { ok: true });
  assert.equal(a.request.length, 0);
  assert.deepEqual(a.api[0], ['api/qi/apple/transaction', { signedTransaction: 'jws-ancien' }, undefined]);
});

test('restauration : achats du magasin renvoyés au serveur ; aucun achat ; compte exigé', async () => {
  const r = banc('ios', { disponibles: [{ productId: 'autre', purchaseToken: 'x' }, { productId: PRODUIT, purchaseToken: 'jws-r' }] });
  assert.deepEqual(await r.m.restaurerQi(), { ok: true, restaure: true });
  assert.equal(r.a.restore, 1);
  assert.deepEqual(r.a.api.map((x) => x[0]), ['api/qi/apple/transaction']);
  assert.deepEqual(await banc('android').m.restaurerQi(), { ok: true, restaure: false });
  assert.equal((await banc('ios', { sansCompte: true }).m.restaurerQi()).session, true);
});

test('droit et rapport lus avec la session : passation { s, v, langue, r, t }', async () => {
  const d = banc('ios', { reponses: { 'api/dossiers/droits': { ok: true, statut: 200, privileges: [], achats: [{ dossier: 'qi-rapport', statut: 'paye' }] } } });
  assert.equal(await d.m.lireDroitQi(), true);
  assert.deepEqual(d.a.api[0], ['api/dossiers/droits', undefined, 'GET']);
  assert.equal(await banc('ios', { reponses: { 'api/dossiers/droits': { ok: true, statut: 200, privileges: ['paid_tests_access'], achats: [] } } }).m.lireDroitQi(), true);
  assert.equal(await banc('ios', { reponses: { 'api/dossiers/droits': { ok: true, statut: 200, privileges: [], achats: [{ dossier: 'qi-rapport', statut: 'rembourse' }] } } }).m.lireDroitQi(), false);
  assert.equal(await banc('ios', { reponses: { 'api/dossiers/droits': { ok: false, statut: 0 } } }).m.lireDroitQi(), null);
  const r = banc('ios', { reponses: { 'api/qi/rapport': { ok: true, statut: 200, code: 'X' } } });
  const p = { s: 5, v: 1, r: Array(24).fill(-1), t: Array(24).fill(3) };
  const res = await r.m.lireRapportQi(p, 'de');
  assert.equal(res.ok, true);
  assert.deepEqual(r.a.api[0], ['api/qi/rapport', { s: 5, v: 1, langue: 'de', r: p.r, t: p.t }, undefined]);
  assert.equal((await banc('ios', { sansCompte: true }).m.lireRapportQi(p, 'fr')).statut, 401);
});

test('générateur : copie conforme du site, série déterministe', () => {
  const local = fs.readFileSync(path.join(SRC, 'qi', 'qi_gen.js'), 'utf8');
  const site = '/Users/alexis/Developer/affection/assets/js/qi_gen.js';
  const corps = local.replace(/^\/\* COPIE CONFORME[\s\S]*?\*\/\n/, '');
  if (fs.existsSync(site)) assert.equal(corps, fs.readFileSync(site, 'utf8'), 'src/qi/qi_gen.js diffère du site : recopier le fichier');
  const G = require(path.join(SRC, 'qi', 'qi_gen.js'));
  assert.deepEqual(G.generer(12345), G.generer(12345));
  assert.equal(G.generer(12345).length, 24);
  const it = G.generer(9);
  const sc = G.score(it, it.map((x) => x.bonne));
  assert.ok(sc.qi >= 55 && sc.qi <= 145);
});

test('textes : neuf langues au moins (onze une fois qi.py relancé), mêmes clés, aucun prix écrit', () => {
  const d = JSON.parse(fs.readFileSync(path.join(SRC, 'qi', 'qi.json'), 'utf8'));
  const cles = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().map((k) => k + ':' + cles(o[k])).join(',') : '');
  const lg = Object.keys(d.langues);
  const base = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'tr'];
  assert.deepEqual(lg.filter((l) => base.includes(l)).sort(), base);
  assert.deepEqual(lg.filter((l) => !base.includes(l)).sort(), lg.length > base.length ? ['mg', 'uk'] : []);
  for (const l of lg) assert.equal(cles(d.langues[l]), cles(d.langues.fr), l);
  assert.doesNotMatch(JSON.stringify(d), /\d\s?(€|\$|£|EUR|USD|zł|TL)|(€|\$|£)\s?\d/);
});

test('liens : la page du test ouvre l’écran natif, le comparatif la vue web, dans les neuf langues', () => {
  const code = compiler('nav.ts');
  const req = (m) => {
    if (m === './moteur/comparateur') return { choixDepuisUrl: () => null };
    if (m === './site') return { SITE: 'https://affectionplus.com/', page: () => ({ t: '' }), url: (r) => 'https://affectionplus.com/' + r + '?app=1', urlPage: () => '' };
    throw new Error('module ' + m);
  };
  const mod = { exports: {} };
  vm.runInThisContext('(function (exports, require, module) {\n' + code + '\n})')(mod.exports, req, mod);
  const { qiDepuisUrl, cheminQi, ouvrirArticle } = mod.exports;
  const tests = { fr: 'fr/se-connaitre/test-de-qi.html', en: 'en/know-yourself/iq-test.html', de: 'de/selbsterkenntnis/iq-test.html', es: 'es/conocerse/test-de-ci.html',
    it: 'it/conoscersi/test-del-qi.html', pt: 'pt/conhecer-se/teste-de-qi.html', nl: 'nl/jezelf-kennen/iq-test.html', pl: 'pl/poznaj-siebie/test-iq.html', tr: 'tr/kendini-tani/iq-testi.html' };
  for (const [lg, rel] of Object.entries(tests)) {
    assert.equal(qiDepuisUrl(rel), 'test', rel);
    assert.equal(qiDepuisUrl('https://affectionplus.com/' + rel + '?app=1#x'), 'test', rel);
    assert.equal(cheminQi(lg), rel);
    // la page existe sur le site (dépôt présent)
    if (fs.existsSync('/Users/alexis/Developer/affection/' + lg)) assert.ok(fs.existsSync('/Users/alexis/Developer/affection/' + rel), rel);
  }
  assert.equal(qiDepuisUrl('fr/se-connaitre/tests-de-qi-payants-comparatif.html'), 'etude');
  assert.equal(qiDepuisUrl('fr/se-connaitre/index.html'), null);
  assert.equal(qiDepuisUrl('https://example.com/fr/se-connaitre/test-de-qi.html'), null);
  const vu = [];
  const router = { push: (x) => vu.push(x) };
  ouvrirArticle(router, 'en/know-yourself/iq-test.html');
  ouvrirArticle(router, 'fr/se-connaitre/tests-de-qi-payants-comparatif.html');
  assert.equal(vu[0], '/qi');
  assert.equal(vu[1].pathname, '/page');
  assert.equal(vu[1].params.url, 'https://affectionplus.com/fr/se-connaitre/tests-de-qi-payants-comparatif.html?app=1');
});
