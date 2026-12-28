/* global __dirname */
// Fenêtre de jeûne : le moteur de l'appli donne la même chose que celui du site ; minuteur ; effacement avec les données personnelles.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const lire = (f) => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const N = {};
new Function('exports', ts.transpileModule(lire('moteur/jeune.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(N);
const H = 3600000;

const candidats = [process.env.AP_SITE, path.resolve(__dirname, '../../affection'), path.resolve(__dirname, '../../../affection')].filter(Boolean);
const site = candidats.map((d) => path.join(d, 'assets/js/jeune_moteur.js')).find((f) => fs.existsSync(f));

test('même fenêtre, mêmes repas et même minuteur que le site', { skip: !site }, () => {
  const S = require(site), n = new Date(2026, 11, 28, 8, 0).getTime();
  for (const lever of ['05:00', '07:15', '18:00']) for (const coucher of ['22:00', '23:30', '10:00']) for (const repas of S.REPAS) for (const exp of S.EXP) {
    const r = { lever, coucher, repas, exp }, a = N.premiereSemaine(r);
    assert.equal(!!a, !!S.lire(r));
    if (!a) continue;
    const b = S.semaine(r, 1);
    assert.deepEqual([a.manger, a.jeuner, a.debut, a.fin, a.repas, a.sortes], [b.manger, b.jeuner, b.debut, b.fin, b.repas, S.sortes(r, 1)]);
  }
  for (const h of [0, 5, 12, 24, 25]) assert.deepEqual(N.etat(n - h * H, 12, n), S.etat(n - h * H, 12, n));
  const l = [{ d: n - 12 * H, f: n, h: 12 }, { d: n - 34 * H, f: n - 24 * H, h: 12 }, { d: n - 0.5 * H, f: n, h: 12 }, null, { d: 'x' }];
  assert.deepEqual(N.bilan(l, n), S.bilan(l, n));
  assert.equal(N.dernier('21:30', n), S.dernier('21:30', n));
  assert.equal(N.duree(665), S.duree(665));
});

test('bilan : ni erreur de touche, ni oubli', () => {
  const n = Date.now(), b = N.bilan([{ d: n - 12 * H, f: n, h: 12 }, { d: n - 0.5 * H, f: n, h: 12 }, { d: n - 30 * H, f: n, h: 12 }], n);
  assert.deepEqual([b.nombre, b.tenus, b.moyenne], [1, 1, 720]);
  assert.equal(N.dernier('', n), null);
});

test('textes complets, et suivi effacé avec les données personnelles', () => {
  const T = JSON.parse(lire('moteur/jeune_txt.json'));
  for (const m of lire('components/jeune-suivi.tsx').matchAll(/\bT\.(\w+)/g)) assert.ok(T[m[1]], m[1]);
  for (const k of ['matin', 'midi', 'leger', 'soir']) { assert.ok(T.m_noms[k]); assert.ok(T.repas_idees[k].length >= 4); }
  for (const f of ['compte.ts', 'profil.tsx', 'site.ts']) assert.match(lire(f), /'ap\.jeune', ?'ap\.jeune\.suivi'/);
});
