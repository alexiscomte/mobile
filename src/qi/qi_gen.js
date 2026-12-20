/* COPIE CONFORME de /Users/alexis/Developer/affection/assets/js/qi_gen.js (site AffectionPlus), à garder IDENTIQUE au site :
   le serveur (qi_api.js) régénère les 24 questions à partir de la graine et vérifie les réponses ; une seule différence et le rapport
   détaillé corrigerait d'autres questions que celles affichées dans l'appli. Après toute modification du site, recopier le fichier
   (le test tests/qi.test.cjs compare les deux quand le dépôt du site est présent). Ne rien modifier sous cette ligne. */
/* AffectionPlus — test de QI (20/12/2026) : générateur des questions, commun à la page (qi.js) et au serveur (qi_api.js).
   Aucune question n'est copiée d'un test protégé (Raven, WAIS…) : chaque série est tirée d'une graine par des règles écrites ici.
   Quatre domaines × six questions de difficulté croissante :
     mat  matrices 3 × 3 (raisonnement abstrait)        6 choix
     num  suites de nombres (raisonnement numérique)    6 choix
     ana  analogies de figures A → B, C → ? (logique)   6 choix
     rot  rotation mentale (visualisation dans l'espace) 4 choix
   Score : modèle logistique à trois paramètres (a fixe, b fixé a priori par niveau, c = 1 / nombre de choix), estimation bayésienne (EAP)
   sur une grille, a priori N(0, 1). QI = 100 + 15 θ. Étalonnage PROVISOIRE (difficultés posées a priori), à recalculer sur les passations
   anonymes enregistrées par /api/qi/fin. */
(function (racine, fabrique) {
  if (typeof module === "object" && module.exports) module.exports = fabrique();
  else racine.APQiGen = fabrique();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var VERSION = 1;
  var DOMAINES = ["mat", "num", "ana", "rot"];
  var PAR_DOMAINE = 6;
  var DUREE = 25 * 60;                       // secondes pour l'ensemble
  var A = 1.4;                               // discrimination commune
  // difficulté a priori de chaque niveau (0..5), par domaine
  var B = {
    mat: [-2.0, -1.2, -0.4, 0.4, 1.1, 1.8],
    num: [-2.2, -1.3, -0.5, 0.3, 1.0, 1.7],
    ana: [-1.8, -1.0, -0.2, 0.5, 1.2, 1.9],
    rot: [-1.5, -0.8, -0.2, 0.4, 1.0, 1.6]
  };

  function alea(graine) {
    var a = graine >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ent(R, n) { return Math.floor(R() * n); }
  function choisir(R, t) { return t[ent(R, t.length)]; }
  function melanger(R, t) {
    var c = t.slice();
    for (var i = c.length - 1; i > 0; i--) { var j = ent(R, i + 1); var x = c[i]; c[i] = c[j]; c[j] = x; }
    return c;
  }
  function cle(o) { return JSON.stringify(o); }
  /* Place la bonne réponse parmi les leurres (déjà distincts) : { options, bonne } */
  function ranger(R, juste, leurres) {
    var opts = melanger(R, [juste].concat(leurres));
    var k = cle(juste), bonne = 0;
    for (var i = 0; i < opts.length; i++) if (cle(opts[i]) === k) bonne = i;
    return { options: opts, bonne: bonne };
  }

  /* ------------------------------------------------------------ matrices 3 × 3
     case = { f: forme 0..4, n: nombre 1..5, r: remplissage 0..2, t: taille 0..2 }
     règle par attribut : fixe | ligne (même valeur dans une ligne, trois valeurs différentes d'une ligne à l'autre)
                          | prog (augmente d'un cran vers la droite) | distr (chaque ligne contient les trois valeurs) */
  var NIVEAUX_MAT = [
    { n: "prog" },
    { f: "ligne", n: "prog" },
    { f: "distr", t: "prog" },
    { f: "distr", r: "distr", n: "prog" },
    { f: "distr", r: "ligne", n: "progd", t: "distr" },
    { f: "distr", r: "distr", n: "progd", t: "distr" }
  ];
  var VALEURS = { f: [0, 1, 2, 3, 4], n: [1, 2, 3], r: [0, 1, 2], t: [0, 1, 2] };
  function matrice(R, niveau) {
    var regles = NIVEAUX_MAT[niveau], grille = [], params = {};
    ["f", "n", "r", "t"].forEach(function (at) {
      var regle = regles[at] || "fixe";
      var trois = melanger(R, VALEURS[at]).slice(0, 3);
      var p = { regle: regle };
      if (regle === "fixe") p.v = at === "n" ? choisir(R, [1, 2]) : at === "t" ? choisir(R, [1, 2]) : trois[0];
      else if (regle === "ligne") p.vals = trois;
      else if (regle === "distr") { p.vals = trois; p.k = choisir(R, [1, 2]); }
      else if (regle === "prog") p.base = at === "n" ? choisir(R, [1, 2]) : 0;
      else if (regle === "progd") p.base = 1;            // nombre : +1 vers la droite et +1 d'une ligne à la suivante
      if (at === "f" && regle === "fixe") p.v = choisir(R, VALEURS.f);
      params[at] = p;
    });
    function valeur(at, l, c) {
      var p = params[at];
      if (p.regle === "fixe") return p.v;
      if (p.regle === "ligne") return p.vals[l];
      if (p.regle === "distr") return p.vals[(c + l * p.k) % 3];
      if (p.regle === "prog") return p.base + c;
      return p.base + c + l;                              // progd
    }
    for (var l = 0; l < 3; l++) for (var c = 0; c < 3; c++)
      grille.push({ f: valeur("f", l, c), n: valeur("n", l, c), r: valeur("r", l, c), t: valeur("t", l, c) });
    var juste = grille[8];
    // leurres : les autres cases de la dernière ligne et colonne, puis un attribut changé (d'abord les attributs qui varient)
    var vus = {}, leurres = [];
    vus[cle(juste)] = 1;
    function ajouter(x) { var k = cle(x); if (!vus[k] && x.n >= 1 && x.n <= 5) { vus[k] = 1; leurres.push(x); } }
    var variants = ["f", "n", "r", "t"].filter(function (at) { return params[at].regle !== "fixe"; });
    var fixes = ["f", "n", "r", "t"].filter(function (at) { return params[at].regle === "fixe"; });
    var bornes = { f: [0, 4], n: [1, 5], r: [0, 2], t: [0, 2] };
    function voisin(at, delta) {
      var x = { f: juste.f, n: juste.n, r: juste.r, t: juste.t };
      x[at] = x[at] + delta;
      if (x[at] < bornes[at][0] || x[at] > bornes[at][1]) return null;
      return x;
    }
    var essais = [];
    variants.forEach(function (at) { essais.push(voisin(at, 1), voisin(at, -1)); });
    essais = melanger(R, essais.filter(Boolean));
    if (niveau >= 2) ajouter(grille[7]);
    essais.forEach(ajouter);
    if (niveau >= 3) { ajouter(grille[5]); ajouter(grille[6]); }
    // deux attributs changés à la fois (leurres plus fins aux niveaux hauts)
    for (var i = 0; i < variants.length && leurres.length < 5; i++) for (var j = i + 1; j < variants.length && leurres.length < 5; j++) {
      var x = voisin(variants[i], 1) || voisin(variants[i], -1);
      if (x) { var y = { f: x.f, n: x.n, r: x.r, t: x.t }; y[variants[j]] = juste[variants[j]] > bornes[variants[j]][0] ? juste[variants[j]] - 1 : juste[variants[j]] + 1; ajouter(y); }
    }
    fixes.forEach(function (at) { if (leurres.length < 5) ajouter(voisin(at, 1) || voisin(at, -1) || juste); });
    var garde = 0;
    while (leurres.length < 5 && garde++ < 200) ajouter({ f: ent(R, 5), n: 1 + ent(R, 4), r: ent(R, 3), t: ent(R, 3) });
    var o = ranger(R, juste, leurres.slice(0, 5));
    var regle = {};
    ["f", "n", "r", "t"].forEach(function (at) { if (params[at].regle !== "fixe") regle[at] = params[at].regle; });
    return { type: "mat", cases: grille.slice(0, 8), options: o.options, bonne: o.bonne, regle: regle };
  }

  /* ------------------------------------------------------------ suites de nombres */
  function suite(R, niveau) {
    var t = [], sorte, p = {}, i, n = 7;
    if (niveau === 0) { sorte = "arith"; p.a = 2 + ent(R, 20); p.d = 2 + ent(R, 8); for (i = 0; i < n; i++) t.push(p.a + i * p.d); }
    else if (niveau === 1) { sorte = "geom"; p.a = 1 + ent(R, 4); p.k = choisir(R, [2, 3]); n = p.k === 3 ? 6 : 7; for (i = 0; i < n; i++) t.push(p.a * Math.pow(p.k, i)); }
    else if (niveau === 2) { sorte = "ecarts"; p.a = 1 + ent(R, 15); p.d = 1 + ent(R, 4); t.push(p.a); for (i = 1; i < n; i++) t.push(t[i - 1] + p.d + i - 1); }
    else if (niveau === 3) {
      sorte = "alterne"; p.a = 2 + ent(R, 30); p.b = 40 + ent(R, 40); p.d1 = 2 + ent(R, 6); p.d2 = -(2 + ent(R, 6)); n = 8;
      for (i = 0; i < n; i++) t.push(i % 2 === 0 ? p.a + (i / 2) * p.d1 : p.b + ((i - 1) / 2) * p.d2);
    } else if (niveau === 4) {
      sorte = "deuxops"; p.a = 1 + ent(R, 5); p.k = 2; p.d = 1 + ent(R, 5); p.ordre = ent(R, 2); t.push(p.a);
      for (i = 1; i < n; i++) t.push((i % 2 === 1) === (p.ordre === 0) ? t[i - 1] * p.k : t[i - 1] + p.d);
    } else {
      sorte = choisir(R, ["fibo", "carres"]);
      if (sorte === "fibo") { p.a = 1 + ent(R, 5); p.b = p.a + 1 + ent(R, 5); t.push(p.a, p.b); for (i = 2; i < n; i++) t.push(t[i - 1] + t[i - 2]); }
      else { p.k = ent(R, 7) - 1; p.debut = 1 + ent(R, 3); for (i = 0; i < n; i++) t.push((p.debut + i) * (p.debut + i) + p.k); }
    }
    var montres = t.slice(0, n - 1), juste = t[n - 1];
    var dern = montres[montres.length - 1], avant = montres[montres.length - 2];
    var vus = {}, leurres = [];
    vus[juste] = 1;
    function ajouter(x) { if (typeof x === "number" && isFinite(x) && x === Math.round(x) && !vus[x]) { vus[x] = 1; leurres.push(x); } }
    ajouter(dern + (dern - avant));                     // continuer le dernier écart
    ajouter(dern + (dern - avant) + 1);
    ajouter(juste + 1); ajouter(juste - 1);
    ajouter(juste + 2); ajouter(juste - 2);
    ajouter(juste * 2); ajouter(juste + 10); ajouter(juste - 10);
    var o = ranger(R, juste, melanger(R, leurres.slice(0, 7)).slice(0, 5));
    return { type: "num", termes: montres, options: o.options, bonne: o.bonne, regle: { sorte: sorte, p: p } };
  }

  /* ------------------------------------------------------------ analogies de figures
     figure = { f: forme 0..3 (flèche, drapeau, « L », demi-lune : toutes asymétriques), o: orientation 0..3 (quarts de tour), p: plein 0|1,
                d: nombre de points 0..3, g: grande 0|1 }
     opérations : tour (quart de tour horaire), demi (demi-tour), plein (inverser), plus (un point de plus), moins (un point de moins), taille */
  var NIVEAUX_ANA = [["plein"], ["tour"], ["tour", "plein"], ["demi", "plus"], ["tour", "plein", "plus"], ["antitour", "plein", "moins", "taille"]];
  function appliquer(x, ops) {
    var y = { f: x.f, o: x.o, p: x.p, d: x.d, g: x.g };
    ops.forEach(function (op) {
      if (op === "tour") y.o = (y.o + 1) % 4;
      else if (op === "antitour") y.o = (y.o + 3) % 4;
      else if (op === "demi") y.o = (y.o + 2) % 4;
      else if (op === "plein") y.p = 1 - y.p;
      else if (op === "plus") y.d = y.d + 1;
      else if (op === "moins") y.d = y.d - 1;
      else if (op === "taille") y.g = 1 - y.g;
    });
    return y;
  }
  function analogie(R, niveau) {
    var ops = NIVEAUX_ANA[niveau];
    var formes = melanger(R, [0, 1, 2, 3]);
    var dmin = ops.indexOf("moins") >= 0 ? 1 : 0, dmax = ops.indexOf("plus") >= 0 ? 2 : 3;
    function figure(f) { return { f: f, o: ent(R, 4), p: ent(R, 2), d: dmin + ent(R, dmax - dmin + 1), g: ent(R, 2) }; }
    var a = figure(formes[0]), c = figure(formes[1]);
    var b = appliquer(a, ops), juste = appliquer(c, ops);
    var vus = {}, leurres = [];
    vus[cle(juste)] = 1;
    function ajouter(x) { var k = cle(x); if (!vus[k] && x.d >= 0 && x.d <= 4) { vus[k] = 1; leurres.push(x); } }
    // une opération oubliée, ou faite à l'envers, ou une opération en trop
    var inverses = { tour: "antitour", antitour: "tour", demi: "tour", plein: null, plus: "moins", moins: "plus", taille: null };
    var cand = [];
    ops.forEach(function (op, i) {
      var sans = ops.filter(function (_, j) { return j !== i; });
      cand.push(appliquer(c, sans));
      if (inverses[op]) cand.push(appliquer(c, sans.concat([inverses[op]])));
    });
    cand.push(c);
    ["tour", "demi", "plein", "plus", "taille"].forEach(function (op) { if (ops.indexOf(op) < 0) cand.push(appliquer(juste, [op])); });
    cand.push(appliquer(a, ops));                       // appliquer à la mauvaise figure : B lui-même
    melanger(R, cand).forEach(ajouter);
    var garde = 0;
    while (leurres.length < 5 && garde++ < 200) ajouter(appliquer(juste, [choisir(R, ["tour", "plein", "plus", "taille", "demi"])]));
    var o = ranger(R, juste, leurres.slice(0, 5));
    return { type: "ana", a: a, b: b, c: c, options: o.options, bonne: o.bonne, regle: { ops: ops } };
  }

  /* ------------------------------------------------------------ rotation mentale
     forme = liste de carrés [x, y] reliés ; modèle à gauche, quatre propositions : une seule est le modèle tourné, les autres sont son reflet tourné */
  var TAILLES_ROT = [4, 5, 5, 6, 7, 8];
  function normaliser(cs) {
    var mx = Math.min.apply(null, cs.map(function (c) { return c[0]; })), my = Math.min.apply(null, cs.map(function (c) { return c[1]; }));
    return cs.map(function (c) { return [c[0] - mx, c[1] - my]; }).sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
  }
  function tourner(cs, k) { var r = cs; for (var i = 0; i < k; i++) r = r.map(function (c) { return [-c[1], c[0]]; }); return normaliser(r); }
  function miroir(cs) { return normaliser(cs.map(function (c) { return [-c[0], c[1]]; })); }
  function polyomino(R, n) {
    for (var essai = 0; essai < 500; essai++) {
      var cs = [[0, 0]], pris = { "0,0": 1 };
      while (cs.length < n) {
        var base = choisir(R, cs), dir = choisir(R, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
        var x = [base[0] + dir[0], base[1] + dir[1]], k = x.join(",");
        if (!pris[k]) { pris[k] = 1; cs.push(x); }
      }
      cs = normaliser(cs);
      var rots = [0, 1, 2, 3].map(function (r) { return cle(tourner(cs, r)); });
      var distinctes = rots.filter(function (v, i) { return rots.indexOf(v) === i; }).length === 4;
      var mir = miroir(cs);
      var chirale = [0, 1, 2, 3].every(function (r) { return rots.indexOf(cle(tourner(mir, r))) < 0; });
      var largeur = Math.max.apply(null, cs.map(function (c) { return Math.max(c[0], c[1]); }));
      if (distinctes && chirale && largeur <= 4) return cs;
    }
    return [[0, 0], [1, 0], [2, 0], [2, 1]];
  }
  function rotation(R, niveau) {
    var modele = polyomino(R, TAILLES_ROT[niveau]);
    var k = 1 + ent(R, 3), mir = miroir(modele);
    var juste = tourner(modele, k);
    var autres = melanger(R, [0, 1, 2, 3]).slice(0, 3).map(function (r) { return tourner(mir, r); });
    var o = ranger(R, juste, autres);
    return { type: "rot", modele: modele, options: o.options, bonne: o.bonne, regle: { quart: k } };
  }

  var FAB = { mat: matrice, num: suite, ana: analogie, rot: rotation };

  /** Série complète d'une graine : 24 questions, domaine par domaine, de la plus facile à la plus difficile. */
  function generer(graine) {
    var R = alea(graine), items = [];
    DOMAINES.forEach(function (dom) {
      for (var niv = 0; niv < PAR_DOMAINE; niv++) {
        var it = FAB[dom](R, niv);
        it.dom = dom; it.niveau = niv; it.diff = B[dom][niv];      // jamais « b » : c'est la figure B des analogies
        it.n = items.length;
        items.push(it);
      }
    });
    return items;
  }

  function proba(theta, b, c) { return c + (1 - c) / (1 + Math.exp(-A * (theta - b))); }
  /** Estimation EAP : justes = tableau de booléens (même ordre que items). Rend { theta, et } (et = écart type a posteriori). */
  function estimer(items, justes) {
    var somme = 0, somme2 = 0, masse = 0;
    for (var th = -4; th <= 4.0001; th += 0.02) {
      var lv = Math.exp(-th * th / 2);
      for (var i = 0; i < items.length; i++) {
        var c = 1 / items[i].options.length, p = proba(th, items[i].diff, c);
        lv *= justes[i] ? p : 1 - p;
      }
      masse += lv; somme += th * lv; somme2 += th * th * lv;
    }
    var m = somme / masse;
    return { theta: m, et: Math.sqrt(Math.max(0, somme2 / masse - m * m)) };
  }
  function phi(z) {                                     // loi normale centrée réduite (Abramowitz et Stegun 26.2.17)
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  function borner(x) { return Math.max(55, Math.min(145, Math.round(x))); }
  /** Score affiché : QI estimé, intervalle à 90 %, centile, nombre de bonnes réponses. */
  function score(items, reponses) {
    var justes = items.map(function (it, i) { return reponses[i] === it.bonne; });
    var e = estimer(items, justes);
    return {
      qi: borner(100 + 15 * e.theta),
      bas: borner(100 + 15 * (e.theta - 1.645 * e.et)),
      haut: borner(100 + 15 * (e.theta + 1.645 * e.et)),
      centile: Math.max(1, Math.min(99, Math.round(100 * phi(e.theta)))),
      justes: justes.filter(Boolean).length,
      total: items.length,
      theta: Math.round(e.theta * 1000) / 1000
    };
  }
  /** Même calcul, domaine par domaine (six questions : intervalle large). */
  function parDomaine(items, reponses) {
    return DOMAINES.map(function (dom) {
      var idx = items.map(function (it, i) { return it.dom === dom ? i : -1; }).filter(function (i) { return i >= 0; });
      var s = score(idx.map(function (i) { return items[i]; }), idx.map(function (i) { return reponses[i]; }));
      s.dom = dom;
      return s;
    });
  }
  function nouvelleGraine() { return 1 + Math.floor(Math.random() * 2147483646); }

  return { VERSION: VERSION, DOMAINES: DOMAINES, PAR_DOMAINE: PAR_DOMAINE, DUREE: DUREE, generer: generer, score: score, parDomaine: parDomaine,
           estimer: estimer, nouvelleGraine: nouvelleGraine, _tourner: tourner, _miroir: miroir, _appliquer: appliquer };
});
