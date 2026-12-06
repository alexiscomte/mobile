/* eslint-disable no-var */
// Copie générée par outils/gen/app_moteurs.py depuis affection/assets/js/personnalite_moteur.js — NE PAS MODIFIER ICI (modifier le site).
const w = {};
/* AffectionPlus - moteur psychometrique Personnalite & Couple.
   Pur JavaScript sans DOM : compatible navigateur (window.AP_PERSO), Node (module.exports)
   et React Native (module ES via outils/gen/app_moteurs.py).
   Bareme : IPIP-NEO-120 (Johnson 2014, https://ipip.ori.org/30FacetNEO-PI-RItems.htm)
   + 4 items H du Mini-IPIP6 (Sibley et al. 2011, https://ipip.ori.org/MiniIPIP6Key.htm).
   Proximite Duo : round(100 - moyenne(|a_i - b_i|) sur O,C,E,A,N, hors H), affichee
   avec avertissement scientifique obligatoire (Dyrenforth et al. 2010 ; Malouff et al. 2010). */
(function (w) {
  "use strict";

  var DOMAINES = ["O", "C", "E", "A", "N"];
  var INDICATEUR_H = "H";
  var ECRANS_GRATUIT = [7, 7, 7, 7, 6];
  var PALIER_ABONNE = 15;
  var QATTACH_STYLES = { sec: true, anx: true, evit: true, craint: true };

  var FACETTES = [
    "O1", "O2", "O3", "O4", "O5", "O6",
    "C1", "C2", "C3", "C4", "C5", "C6",
    "E1", "E2", "E3", "E4", "E5", "E6",
    "A1", "A2", "A3", "A4", "A5", "A6",
    "N1", "N2", "N3", "N4", "N5", "N6"
  ];

  var ITEMS = [
    { id: "O1_1", d: "O", f: "O1", s: 1, g: true },
    { id: "O1_2", d: "O", f: "O1", s: 1, g: false },
    { id: "O1_3", d: "O", f: "O1", s: 1, g: false },
    { id: "O1_4", d: "O", f: "O1", s: 1, g: false },
    { id: "O2_1", d: "O", f: "O2", s: 1, g: false },
    { id: "O2_2", d: "O", f: "O2", s: 1, g: true },
    { id: "O2_3", d: "O", f: "O2", s: -1, g: false },
    { id: "O2_4", d: "O", f: "O2", s: -1, g: false },
    { id: "O3_1", d: "O", f: "O3", s: 1, g: false },
    { id: "O3_2", d: "O", f: "O3", s: 1, g: false },
    { id: "O3_3", d: "O", f: "O3", s: -1, g: true },
    { id: "O3_4", d: "O", f: "O3", s: -1, g: false },
    { id: "O4_1", d: "O", f: "O4", s: 1, g: false },
    { id: "O4_2", d: "O", f: "O4", s: -1, g: false },
    { id: "O4_3", d: "O", f: "O4", s: -1, g: true },
    { id: "O4_4", d: "O", f: "O4", s: -1, g: false },
    { id: "O5_1", d: "O", f: "O5", s: 1, g: false },
    { id: "O5_2", d: "O", f: "O5", s: -1, g: false },
    { id: "O5_3", d: "O", f: "O5", s: -1, g: true },
    { id: "O5_4", d: "O", f: "O5", s: -1, g: false },
    { id: "O6_1", d: "O", f: "O6", s: 1, g: false },
    { id: "O6_2", d: "O", f: "O6", s: 1, g: true },
    { id: "O6_3", d: "O", f: "O6", s: -1, g: false },
    { id: "O6_4", d: "O", f: "O6", s: -1, g: false },

    { id: "C1_1", d: "C", f: "C1", s: 1, g: true },
    { id: "C1_2", d: "C", f: "C1", s: 1, g: false },
    { id: "C1_3", d: "C", f: "C1", s: 1, g: false },
    { id: "C1_4", d: "C", f: "C1", s: 1, g: false },
    { id: "C2_1", d: "C", f: "C2", s: 1, g: false },
    { id: "C2_2", d: "C", f: "C2", s: -1, g: true },
    { id: "C2_3", d: "C", f: "C2", s: -1, g: false },
    { id: "C2_4", d: "C", f: "C2", s: -1, g: false },
    { id: "C3_1", d: "C", f: "C3", s: 1, g: true },
    { id: "C3_2", d: "C", f: "C3", s: 1, g: false },
    { id: "C3_3", d: "C", f: "C3", s: -1, g: false },
    { id: "C3_4", d: "C", f: "C3", s: -1, g: false },
    { id: "C4_1", d: "C", f: "C4", s: 1, g: false },
    { id: "C4_2", d: "C", f: "C4", s: 1, g: true },
    { id: "C4_3", d: "C", f: "C4", s: -1, g: false },
    { id: "C4_4", d: "C", f: "C4", s: -1, g: false },
    { id: "C5_1", d: "C", f: "C5", s: 1, g: false },
    { id: "C5_2", d: "C", f: "C5", s: 1, g: false },
    { id: "C5_3", d: "C", f: "C5", s: -1, g: false },
    { id: "C5_4", d: "C", f: "C5", s: -1, g: true },
    { id: "C6_1", d: "C", f: "C6", s: -1, g: true },
    { id: "C6_2", d: "C", f: "C6", s: -1, g: false },
    { id: "C6_3", d: "C", f: "C6", s: -1, g: false },
    { id: "C6_4", d: "C", f: "C6", s: -1, g: false },

    { id: "E1_1", d: "E", f: "E1", s: 1, g: true },
    { id: "E1_2", d: "E", f: "E1", s: 1, g: false },
    { id: "E1_3", d: "E", f: "E1", s: -1, g: false },
    { id: "E1_4", d: "E", f: "E1", s: -1, g: false },
    { id: "E2_1", d: "E", f: "E2", s: 1, g: false },
    { id: "E2_2", d: "E", f: "E2", s: 1, g: false },
    { id: "E2_3", d: "E", f: "E2", s: -1, g: true },
    { id: "E2_4", d: "E", f: "E2", s: -1, g: false },
    { id: "E3_1", d: "E", f: "E3", s: 1, g: false },
    { id: "E3_2", d: "E", f: "E3", s: 1, g: false },
    { id: "E3_3", d: "E", f: "E3", s: 1, g: false },
    { id: "E3_4", d: "E", f: "E3", s: -1, g: true },
    { id: "E4_1", d: "E", f: "E4", s: 1, g: false },
    { id: "E4_2", d: "E", f: "E4", s: 1, g: false },
    { id: "E4_3", d: "E", f: "E4", s: 1, g: false },
    { id: "E4_4", d: "E", f: "E4", s: -1, g: true },
    { id: "E5_1", d: "E", f: "E5", s: 1, g: false },
    { id: "E5_2", d: "E", f: "E5", s: 1, g: true },
    { id: "E5_3", d: "E", f: "E5", s: 1, g: false },
    { id: "E5_4", d: "E", f: "E5", s: 1, g: false },
    { id: "E6_1", d: "E", f: "E6", s: 1, g: false },
    { id: "E6_2", d: "E", f: "E6", s: 1, g: false },
    { id: "E6_3", d: "E", f: "E6", s: 1, g: false },
    { id: "E6_4", d: "E", f: "E6", s: 1, g: true },

    { id: "A1_1", d: "A", f: "A1", s: 1, g: true },
    { id: "A1_2", d: "A", f: "A1", s: 1, g: false },
    { id: "A1_3", d: "A", f: "A1", s: 1, g: false },
    { id: "A1_4", d: "A", f: "A1", s: -1, g: false },
    { id: "A2_1", d: "A", f: "A2", s: -1, g: true },
    { id: "A2_2", d: "A", f: "A2", s: -1, g: false },
    { id: "A2_3", d: "A", f: "A2", s: -1, g: false },
    { id: "A2_4", d: "A", f: "A2", s: -1, g: false },
    { id: "A3_1", d: "A", f: "A3", s: 1, g: false },
    { id: "A3_2", d: "A", f: "A3", s: 1, g: true },
    { id: "A3_3", d: "A", f: "A3", s: -1, g: false },
    { id: "A3_4", d: "A", f: "A3", s: -1, g: false },
    { id: "A4_1", d: "A", f: "A4", s: -1, g: false },
    { id: "A4_2", d: "A", f: "A4", s: -1, g: true },
    { id: "A4_3", d: "A", f: "A4", s: -1, g: false },
    { id: "A4_4", d: "A", f: "A4", s: -1, g: false },
    { id: "A5_1", d: "A", f: "A5", s: -1, g: true },
    { id: "A5_2", d: "A", f: "A5", s: -1, g: false },
    { id: "A5_3", d: "A", f: "A5", s: -1, g: false },
    { id: "A5_4", d: "A", f: "A5", s: -1, g: false },
    { id: "A6_1", d: "A", f: "A6", s: 1, g: false },
    { id: "A6_2", d: "A", f: "A6", s: 1, g: true },
    { id: "A6_3", d: "A", f: "A6", s: -1, g: false },
    { id: "A6_4", d: "A", f: "A6", s: -1, g: false },

    { id: "N1_1", d: "N", f: "N1", s: 1, g: true },
    { id: "N1_2", d: "N", f: "N1", s: 1, g: false },
    { id: "N1_3", d: "N", f: "N1", s: 1, g: false },
    { id: "N1_4", d: "N", f: "N1", s: 1, g: false },
    { id: "N2_1", d: "N", f: "N2", s: 1, g: true },
    { id: "N2_2", d: "N", f: "N2", s: 1, g: false },
    { id: "N2_3", d: "N", f: "N2", s: 1, g: false },
    { id: "N2_4", d: "N", f: "N2", s: -1, g: false },
    { id: "N3_1", d: "N", f: "N3", s: 1, g: false },
    { id: "N3_2", d: "N", f: "N3", s: 1, g: false },
    { id: "N3_3", d: "N", f: "N3", s: 1, g: false },
    { id: "N3_4", d: "N", f: "N3", s: -1, g: true },
    { id: "N4_1", d: "N", f: "N4", s: 1, g: true },
    { id: "N4_2", d: "N", f: "N4", s: 1, g: false },
    { id: "N4_3", d: "N", f: "N4", s: 1, g: false },
    { id: "N4_4", d: "N", f: "N4", s: -1, g: false },
    { id: "N5_1", d: "N", f: "N5", s: 1, g: false },
    { id: "N5_2", d: "N", f: "N5", s: -1, g: false },
    { id: "N5_3", d: "N", f: "N5", s: -1, g: true },
    { id: "N5_4", d: "N", f: "N5", s: -1, g: false },
    { id: "N6_1", d: "N", f: "N6", s: 1, g: false },
    { id: "N6_2", d: "N", f: "N6", s: 1, g: false },
    { id: "N6_3", d: "N", f: "N6", s: 1, g: false },
    { id: "N6_4", d: "N", f: "N6", s: -1, g: true },

    { id: "H_1", d: "H", f: null, s: -1, g: true },
    { id: "H_2", d: "H", f: null, s: -1, g: true },
    { id: "H_3", d: "H", f: null, s: -1, g: true },
    { id: "H_4", d: "H", f: null, s: -1, g: true }
  ];

  var ORDRE_GRATUIT = [
    "O1_1", "C1_1", "E1_1", "A1_1", "N1_1", "H_1", "O2_2",
    "C2_2", "E2_3", "A2_1", "N2_1", "O3_3", "C3_1", "H_2",
    "E3_4", "A3_2", "N3_4", "O4_3", "C4_2", "E4_4", "A4_2",
    "N4_1", "H_3", "O5_3", "C5_4", "E5_2", "A5_1", "N5_3",
    "O6_2", "C6_1", "E6_4", "A6_2", "N6_4", "H_4"
  ];

  var ITEMS_MAP = {};
  for (var idx = 0; idx < ITEMS.length; idx++) {
    ITEMS_MAP[ITEMS[idx].id] = ITEMS[idx];
  }

  var ORDRE_ABONNE = (function () {
    var parDomaine = { O: [], C: [], E: [], A: [], N: [] };
    for (var i = 0; i < ITEMS.length; i++) {
      if (!ITEMS[i].g && parDomaine[ITEMS[i].d]) {
        parDomaine[ITEMS[i].d].push(ITEMS[i].id);
      }
    }
    var out = [], maxLen = 0, d;
    for (d = 0; d < DOMAINES.length; d++) {
      if (parDomaine[DOMAINES[d]].length > maxLen) { maxLen = parDomaine[DOMAINES[d]].length; }
    }
    for (var k = 0; k < maxLen; k++) {
      for (d = 0; d < DOMAINES.length; d++) {
        var arr = parDomaine[DOMAINES[d]];
        if (k < arr.length) { out.push(arr[k]); }
      }
    }
    return out;
  })();

  var FAMILLES = ["explorateur", "batisseur", "elan", "refuge"];
  var NUANCES_PAR_PAIRE = {
    explorateur: {
      explorateur: "explorateur_libre",
      batisseur: "explorateur_ancre",
      elan: "explorateur_ardent",
      refuge: "explorateur_complice"
    },
    batisseur: {
      batisseur: "batisseur_constant",
      explorateur: "batisseur_creatif",
      elan: "batisseur_chaleureux",
      refuge: "batisseur_attentif"
    },
    elan: {
      elan: "elan_solaire",
      explorateur: "elan_curieux",
      batisseur: "elan_engage",
      refuge: "elan_tendre"
    },
    refuge: {
      refuge: "refuge_profond",
      explorateur: "refuge_curieux",
      batisseur: "refuge_solide",
      elan: "refuge_lumineux"
    }
  };

  function estReponseValide(v) {
    return typeof v === "number" && isFinite(v) && Math.floor(v) === v && v >= 1 && v <= 5;
  }

  function inverser(valeur, signe) {
    if (!estReponseValide(valeur)) { return null; }
    return signe < 0 ? 6 - valeur : valeur;
  }

  function scoreSur100(somme, nb) {
    if (!nb || nb <= 0) { return null; }
    var pct = Math.round((((somme / nb) - 1) / 4) * 100);
    if (pct < 0) { return 0; }
    if (pct > 100) { return 100; }
    return pct;
  }

  function niveau(score) {
    if (typeof score !== "number" || !isFinite(score)) { return "equilibre"; }
    if (score < 35) { return "bas"; }
    if (score > 65) { return "haut"; }
    return "equilibre";
  }

  function poleDeTrait(trait, estHaut) {
    if (trait === "O") { return estHaut ? "explorateur" : "batisseur"; }
    if (trait === "C") { return estHaut ? "batisseur" : "explorateur"; }
    if (trait === "E") { return estHaut ? "elan" : "refuge"; }
    if (trait === "A") { return estHaut ? "refuge" : "explorateur"; }
    return estHaut ? "elan" : "batisseur"; /* N */
  }

  function classifierProfil(domaines) {
    if (!domaines) { return { famille: null, nuance: null, equilibre: false, traitsMarques: [] }; }
    var tousPresents = true, tousEquilibres = true, i, t, v;
    for (i = 0; i < DOMAINES.length; i++) {
      t = DOMAINES[i];
      v = domaines[t];
      if (typeof v !== "number" || !isFinite(v)) { tousPresents = false; break; }
      if (v < 40 || v > 60) { tousEquilibres = false; }
    }
    if (!tousPresents) {
      return { famille: null, nuance: null, equilibre: false, traitsMarques: [] };
    }
    if (tousEquilibres) {
      return { famille: "equilibre", nuance: "equilibre", equilibre: true, traitsMarques: [] };
    }
    var classes = [];
    for (i = 0; i < DOMAINES.length; i++) {
      t = DOMAINES[i];
      v = domaines[t];
      classes.push({ trait: t, score: v, ecart: Math.abs(v - 50), ordre: i });
    }
    classes.sort(function (a, b) {
      if (b.ecart !== a.ecart) { return b.ecart - a.ecart; }
      if (b.score !== a.score) { return b.score - a.score; }
      return a.ordre - b.ordre;
    });
    var p1 = classes[0], p2 = classes[1];
    var fam1 = poleDeTrait(p1.trait, p1.score >= 50);
    var fam2 = poleDeTrait(p2.trait, p2.score >= 50);
    return {
      famille: fam1,
      nuance: NUANCES_PAR_PAIRE[fam1][fam2],
      equilibre: false,
      traitsMarques: [p1.trait, p2.trait]
    };
  }

  function fusionnerReponses(precedentes, nouvelles) {
    var out = {};
    var sources = [precedentes || {}, nouvelles || {}];
    for (var s = 0; s < sources.length; s++) {
      var src = sources[s];
      if (!src || typeof src !== "object") { continue; }
      for (var id in src) {
        if (Object.prototype.hasOwnProperty.call(src, id) && ITEMS_MAP[id] && estReponseValide(src[id])) {
          out[id] = src[id];
        }
      }
    }
    return out;
  }

  function ecransGratuit() {
    var out = [], pos = 0;
    for (var i = 0; i < ECRANS_GRATUIT.length; i++) {
      var n = ECRANS_GRATUIT[i];
      out.push(ORDRE_GRATUIT.slice(pos, pos + n));
      pos += n;
    }
    return out;
  }

  function prochainsItemsAbonne(reponses, taillePalier) {
    var rep = reponses || {};
    var taille = (typeof taillePalier === "number" && taillePalier > 0) ? Math.floor(taillePalier) : PALIER_ABONNE;
    var restants = [], repondus = 0;
    for (var i = 0; i < ORDRE_ABONNE.length; i++) {
      var id = ORDRE_ABONNE[i];
      if (estReponseValide(rep[id])) {
        repondus += 1;
      } else {
        restants.push(id);
      }
    }
    return {
      restants: restants,
      lot: restants.slice(0, taille),
      totalAbonne: ORDRE_ABONNE.length,
      repondusAbonne: repondus
    };
  }

  function calculerScores(reponses) {
    var rep = fusionnerReponses(null, reponses);
    var somD = { O: 0, C: 0, E: 0, A: 0, N: 0, H: 0 };
    var nbD = { O: 0, C: 0, E: 0, A: 0, N: 0, H: 0 };
    var somF = {}, nbF = {};
    var nbGratuit = 0, nbAbonne = 0, nbTotal = 0, i;

    for (i = 0; i < FACETTES.length; i++) {
      somF[FACETTES[i]] = 0;
      nbF[FACETTES[i]] = 0;
    }

    for (i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      var val = rep[it.id];
      if (!estReponseValide(val)) { continue; }
      var note = inverser(val, it.s);
      nbTotal += 1;
      if (it.g) { nbGratuit += 1; } else { nbAbonne += 1; }
      somD[it.d] += note;
      nbD[it.d] += 1;
      if (it.f) {
        somF[it.f] += note;
        nbF[it.f] += 1;
      }
    }

    var domaines = {};
    for (i = 0; i < DOMAINES.length; i++) {
      var d = DOMAINES[i];
      domaines[d] = scoreSur100(somD[d], nbD[d]);
    }
    var scoreH = scoreSur100(somD.H, nbD.H);

    var toutesFacettes = true;
    for (i = 0; i < FACETTES.length; i++) {
      if (nbF[FACETTES[i]] < 4) { toutesFacettes = false; break; }
    }
    var facettes = null;
    if (toutesFacettes) {
      facettes = {};
      for (i = 0; i < FACETTES.length; i++) {
        var f = FACETTES[i];
        facettes[f] = scoreSur100(somF[f], nbF[f]);
      }
    }

    var mode = "en_cours";
    if (nbTotal === ITEMS.length && toutesFacettes && nbD.H === 4) {
      mode = "124";
    } else if (nbGratuit === ORDRE_GRATUIT.length) {
      mode = "34";
    }

    var cls = classifierProfil(domaines);
    return {
      mode: mode,
      nbReponses: nbTotal,
      nbGratuit: nbGratuit,
      nbAbonne: nbAbonne,
      scores: {
        domaines: domaines,
        H: scoreH,
        facettes: facettes,
        famille: cls.famille,
        nuance: cls.nuance,
        equilibre: cls.equilibre
      }
    };
  }

  function normaliserQattach(qattach) {
    if (!qattach) { return null; }
    var s = typeof qattach === "string" ? qattach : (typeof qattach === "object" ? qattach.style : null);
    if (s === "evi") { s = "evit"; }
    if (s === "des") { s = "craint"; }
    return (typeof s === "string" && QATTACH_STYLES[s]) ? s : null;
  }

  function croiserAttachement(scores, qattach) {
    var style = normaliserQattach(qattach);
    if (!style || !scores || !scores.domaines) { return null; }
    var d = scores.domaines;
    return {
      style: style,
      niveauN: niveau(d.N),
      niveauA: niveau(d.A),
      niveauE: niveau(d.E),
      niveauO: niveau(d.O),
      clePrincipale: style
    };
  }

  function relationEcart(ecart) {
    if (ecart <= 15) { return "proche"; }
    if (ecart <= 30) { return "complementaire"; }
    return "contraste";
  }

  function calculerProximite(scoresA, scoresB) {
    if (!scoresA || !scoresB || !scoresA.domaines || !scoresB.domaines) {
      return null;
    }
    var sommeEcarts = 0;
    for (var i = 0; i < DOMAINES.length; i++) {
      var t = DOMAINES[i];
      var a = scoresA.domaines[t];
      var b = scoresB.domaines[t];
      if (typeof a !== "number" || !isFinite(a) || typeof b !== "number" || !isFinite(b)) {
        return null;
      }
      sommeEcarts += Math.abs(a - b);
    }
    var pct = Math.round(100 - (sommeEcarts / DOMAINES.length));
    if (pct < 0) { return 0; }
    if (pct > 100) { return 100; }
    return pct;
  }

  function comparerDuo(scoresA, scoresB) {
    if (!scoresA || !scoresB || !scoresA.domaines || !scoresB.domaines) {
      return null;
    }
    var axes = [], ressemblance = null, ecartMajeur = null, sommeEcarts = 0;
    for (var i = 0; i < DOMAINES.length; i++) {
      var t = DOMAINES[i];
      var a = scoresA.domaines[t];
      var b = scoresB.domaines[t];
      if (typeof a !== "number" || !isFinite(a) || typeof b !== "number" || !isFinite(b)) { return null; }
      var ecart = Math.abs(a - b);
      sommeEcarts += ecart;
      var axe = {
        trait: t,
        a: a,
        b: b,
        ecart: ecart,
        delta: a - b,
        niveauA: niveau(a),
        niveauB: niveau(b),
        relation: relationEcart(ecart)
      };
      axes.push(axe);
      if (!ressemblance || ecart < ressemblance.ecart) {
        ressemblance = {
          trait: t,
          a: a,
          b: b,
          ecart: ecart,
          tendance: niveau(Math.round((a + b) / 2))
        };
      }
      if (!ecartMajeur || ecart > ecartMajeur.ecart) {
        ecartMajeur = {
          trait: t,
          a: a,
          b: b,
          ecart: ecart,
          plusHaut: a >= b ? 0 : 1
        };
      }
    }

    var comparaisonH = null;
    if (typeof scoresA.H === "number" && typeof scoresB.H === "number") {
      var ecartH = Math.abs(scoresA.H - scoresB.H);
      comparaisonH = {
        a: scoresA.H,
        b: scoresB.H,
        ecart: ecartH,
        relation: ecartH <= 20 ? "proche" : "contraste"
      };
    }

    var qa = normaliserQattach(scoresA.qattach);
    var qb = normaliserQattach(scoresB.qattach);
    var croisementAttachement = null;
    if (qa || qb) {
      croisementAttachement = {
        a: qa,
        b: qb,
        memeStyle: Boolean(qa && qb && qa === qb)
      };
    }

    var proximite = Math.round(100 - (sommeEcarts / DOMAINES.length));
    if (proximite < 0) { proximite = 0; }
    if (proximite > 100) { proximite = 100; }

    return {
      proximite: proximite,
      ressemblance: ressemblance,
      ecartMajeur: ecartMajeur,
      comparaisonH: comparaisonH,
      axes: axes,
      conseilCle: ecartMajeur.trait,
      croisementAttachement: croisementAttachement
    };
  }

  function niveauCombine(score1, score2) {
    var moy = Math.round(((typeof score1 === "number" ? score1 : 50) + (typeof score2 === "number" ? score2 : 50)) / 2);
    return niveau(moy);
  }

  function composerBlocsGratuits(scores, txt) {
    if (!scores || !scores.domaines || !txt) { return null; }
    var blocs = [], i, t, niv;
    for (i = 0; i < DOMAINES.length; i++) {
      t = DOMAINES[i];
      niv = niveau(scores.domaines[t]);
      if (txt.blocs_amour && txt.blocs_amour[t] && txt.blocs_amour[t][niv]) {
        blocs.push({ cle: t, niveau: niv, texte: txt.blocs_amour[t][niv] });
      }
    }
    if (typeof scores.H === "number" && txt.blocs_amour && txt.blocs_amour.H) {
      niv = niveau(scores.H);
      if (txt.blocs_amour.H[niv]) {
        blocs.push({ cle: "H", niveau: niv, texte: txt.blocs_amour.H[niv] });
      }
    }
    var nuanceInfo = (txt.nuances && scores.nuance) ? txt.nuances[scores.nuance] : null;
    var familleInfo = (txt.familles && scores.famille) ? txt.familles[scores.famille] : null;
    var morceaux = [];
    if (nuanceInfo && nuanceInfo.description) { morceaux.push(nuanceInfo.description); }
    for (i = 0; i < blocs.length; i++) { morceaux.push(blocs[i].texte); }
    return {
      famille: familleInfo,
      nuance: nuanceInfo,
      equilibre: Boolean(scores.equilibre),
      blocs: blocs,
      noteH: txt.indicateur_h ? txt.indicateur_h.note_courte : "",
      texteComplet: morceaux.join("\n\n")
    };
  }

  function composerRapportAbonne(scores, qattach, txt) {
    if (!scores || !scores.domaines || !txt) { return null; }
    var facettesOut = [];
    if (scores.facettes && txt.facettes) {
      for (var i = 0; i < FACETTES.length; i++) {
        var f = FACETTES[i];
        var val = scores.facettes[f];
        var niv = niveau(val);
        var blocF = txt.facettes[f] || {};
        facettesOut.push({
          code: f,
          domaine: f.charAt(0),
          nom: blocF.nom || f,
          score: val,
          niveau: niv,
          texte: blocF[niv] || ""
        });
      }
    }
    var d = scores.domaines;
    var ac = txt.amour_couple || {};
    var st = normaliserQattach(qattach);
    var nivComm = niveauCombine(d.E, d.A);
    var nivConflits = niveauCombine(d.A, 100 - d.N);
    var nivJalousie = niveauCombine(d.N, 100 - d.A);
    var nivIntimite = niveauCombine(d.O, d.E);
    var nivArgent = niveauCombine(d.C, typeof scores.H === "number" ? scores.H : 50);
    var nivQuotidien = niveauCombine(d.C, 100 - d.O);

    return {
      facettes: facettesOut,
      amour_couple: {
        communication: (ac.communication && ac.communication[nivComm]) || "",
        conflits: (ac.conflits && ac.conflits[nivConflits]) || "",
        jalousie: (ac.jalousie && ac.jalousie[nivJalousie]) || "",
        intimite_rythme: (ac.intimite_rythme && ac.intimite_rythme[nivIntimite]) || "",
        argent: (ac.argent && ac.argent[nivArgent]) || "",
        quotidien: (ac.quotidien && ac.quotidien[nivQuotidien]) || "",
        croisement_attachement: (ac.croisement_attachement && ac.croisement_attachement[st || "absent"]) || ""
      }
    };
  }

  function composerDuoTexte(comp, txt, complet) {
    if (!comp || !txt || !txt.duo) { return null; }
    var dt = txt.duo;
    var rTrait = comp.ressemblance.trait;
    var rTend = comp.ressemblance.tendance;
    var eTrait = comp.ecartMajeur.trait;
    var proximiteVal = (typeof comp.proximite === "number" && isFinite(comp.proximite)) ? comp.proximite : null;
    var libProximite = (dt.proximite_libelle && proximiteVal !== null)
      ? String(dt.proximite_libelle).replace(/\{pct\}/g, String(proximiteVal))
      : "";
    var avertProximite = dt.proximite_avertissement || dt.note_methode || "";
    var apercu = {
      proximite: proximiteVal,
      proximite_libelle: libProximite,
      proximite_avertissement: avertProximite,
      ressemblance: {
        trait: rTrait,
        tendance: rTend,
        texte: (dt.ressemblance_par_trait && dt.ressemblance_par_trait[rTrait] && dt.ressemblance_par_trait[rTrait][rTend]) || ""
      },
      ecart: {
        trait: eTrait,
        plusHaut: comp.ecartMajeur.plusHaut,
        texte: (dt.ecart_par_trait && dt.ecart_par_trait[eTrait] && dt.ecart_par_trait[eTrait].texte) || ""
      },
      conseil: (dt.ecart_par_trait && dt.ecart_par_trait[eTrait] && dt.ecart_par_trait[eTrait].conseil) || "",
      note_methode: dt.note_methode || ""
    };

    var rapportComplet = null;
    if (complet) {
      var axesTxt = [];
      for (var i = 0; i < comp.axes.length; i++) {
        var ax = comp.axes[i];
        axesTxt.push({
          trait: ax.trait,
          a: ax.a,
          b: ax.b,
          relation: ax.relation,
          libelle_relation: (dt.axes_relation && dt.axes_relation[ax.relation]) || ax.relation,
          conseil: (dt.ecart_par_trait && dt.ecart_par_trait[ax.trait] && dt.ecart_par_trait[ax.trait].conseil) || ""
        });
      }
      var hTxt = "";
      if (comp.comparaisonH && dt.comparaison_h) {
        hTxt = dt.comparaison_h[comp.comparaisonH.relation] || "";
      }
      var attTxt = "";
      if (comp.croisementAttachement && dt.attachement_duo) {
        var ca = comp.croisementAttachement;
        if (ca.a && ca.b) {
          attTxt = ca.memeStyle ? (dt.attachement_duo.meme || "") : (dt.attachement_duo.different || "");
        } else {
          attTxt = dt.attachement_duo.partiel || "";
        }
      }
      rapportComplet = {
        proximite: proximiteVal,
        proximite_libelle: libProximite,
        proximite_avertissement: avertProximite,
        intro: dt.rapport_complet_intro || "",
        axes: axesTxt,
        comparaison_h: hTxt,
        attachement: attTxt,
        note_methode: dt.note_methode || ""
      };
    }

    return { apercu: apercu, rapport_complet: rapportComplet };
  }

  var API = {
    DOMAINES: DOMAINES,
    INDICATEUR_H: INDICATEUR_H,
    FACETTES: FACETTES,
    ITEMS: ITEMS,
    ORDRE_GRATUIT: ORDRE_GRATUIT,
    ORDRE_ABONNE: ORDRE_ABONNE,
    ECRANS_GRATUIT: ECRANS_GRATUIT,
    PALIER_ABONNE: PALIER_ABONNE,
    FAMILLES: FAMILLES,
    NUANCES_PAR_PAIRE: NUANCES_PAR_PAIRE,
    estReponseValide: estReponseValide,
    inverser: inverser,
    scoreSur100: scoreSur100,
    niveau: niveau,
    classifierProfil: classifierProfil,
    fusionnerReponses: fusionnerReponses,
    ecransGratuit: ecransGratuit,
    prochainsItemsAbonne: prochainsItemsAbonne,
    calculerScores: calculerScores,
    normaliserQattach: normaliserQattach,
    croiserAttachement: croiserAttachement,
    calculerProximite: calculerProximite,
    comparerDuo: comparerDuo,
    composerBlocsGratuits: composerBlocsGratuits,
    composerRapportAbonne: composerRapportAbonne,
    composerDuoTexte: composerDuoTexte
  };

  w.AP_PERSO = API;
  if (typeof module !== "undefined" && module && module.exports && (typeof globalThis === "undefined" || w === globalThis)) {
    module.exports = API;
  }
})(w);
export const AP_PERSO = w.AP_PERSO;
