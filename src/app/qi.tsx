// Test de QI dans l'appli principale (20/12/2026) : écran natif repris de l'appli dédiée « Test Personnalité & Couple » (ecrans/qi.tsx).
// 24 questions tirées d'une graine, 25 minutes ; score estimé gratuit calculé sur le téléphone, sans compte (src/qi/qi_gen.js, copie conforme
// du site) ; rapport détaillé (profil par domaine, correction expliquée, vitesse, attestation) lu avec la session du compte AffectionPlus :
// ouvert aux abonnés et aux acheteurs récents d'un autre test, sinon achat intégré unique relié au compte (src/qi-achat.ts).
// Les dessins reprennent exactement ceux de la page du site (assets/js/qi.js), redessinés avec react-native-svg.
// Aucun prix écrit : il n'apparaît que dans l'écran de paiement du magasin. Les réponses ne quittent le téléphone que lorsque la personne
// ouvre le rapport détaillé (aucun envoi pour l'étalonnage depuis l'appli).
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G as Groupe, Line, Path, Polygon, Polyline, Rect, Text as TexteSvg } from 'react-native-svg';

import { Invitation } from '@/components/espace';
import { Bouton, F, Note } from '@/components/form';
import { erreur as haptiqueErreur, succes as haptiqueSucces } from '@/haptique';
import type { Langue } from '@/i18n';
import { useProfil } from '@/profil';
import {
  ACHAT_POSSIBLE, acheterQi, lireDroitQi, lirePrixQi, lireRapportQi, reprendreQi, restaurerQi,
  type PassationQi, type RapportQi, type ResultatQi,
} from '@/qi-achat';
import qiJson from '@/qi/qi.json';
import G, { type CaseMat, type DomaineQi, type FigAna, type ItemQi, type Polyomino, type ScoreQi } from '@/qi/qi_gen';
import { useCouleurs } from '@/theme';

type Ui = Record<string, string> & { accueil_pts: string[]; offre_pts: string[]; domaines: Record<DomaineQi, { nom: string; consigne: string }> };
const DONNEES = qiJson as unknown as { langues: Record<Langue, { ui: Ui }> };
const CLE = 'ap.qi:passation';
const CLE_RAPPORT = 'ap.qi:rapport';
/** {nom} des textes remplacés par les valeurs. */
const tpl = (s: unknown, v?: Record<string, string | number>) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? String(v[k]) : ''));
const LETTRES = 'ABCDEF';
type Vue = 'intro' | 'question' | 'resultat' | 'rapport';
/** Passation gardée sur le téléphone (même forme que sur le site) : graine, version, réponses, durées, QI, date. */
type Gardee = PassationQi & { qi: number; d: string };

const mmss = (s: number) => {
  const x = Math.max(0, Math.round(s));
  return Math.floor(x / 60) + ':' + ('0' + (x % 60)).slice(-2);
};

/* ---------------------------------------------------------------- dessins (mêmes formes et proportions que le site) */
const POS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[30, 50], [70, 50]], 3: [[50, 28], [28, 70], [72, 70]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
};
const BASE: Record<number, number> = { 1: 30, 2: 18, 3: 16, 4: 15, 5: 12 };
const CHEMINS = [
  'M20 44h38v-14l24 20-24 20v-14h-38z',
  'M28 18v66M28 20h44l-12 14 12 14h-44z',
  'M28 18h16v50h30v16h-46z',
  'M50 16a34 34 0 0 1 0 68a22 34 0 0 0 0-68z',
];

/** Forme d'une case de matrice. Le remplissage rayé du site (motif à 45°, trait 2 tous les 5) est dessiné par des diagonales
 *  découpées à la forme : react-native-svg n'applique pas patternTransform de la même façon sur iOS et Android. */
function Forme({ f, cx, cy, t, r, coul, id }: { f: number; cx: number; cy: number; t: number; r: number; coul: string; id: string }) {
  const trait = { stroke: coul, strokeWidth: 2.2, strokeLinejoin: 'round' as const };
  let geo: React.ReactElement;
  if (f === 0) geo = <Circle cx={cx} cy={cy} r={t} />;
  else if (f === 1) geo = <Rect x={cx - t * 0.9} y={cy - t * 0.9} width={t * 1.8} height={t * 1.8} />;
  else {
    let pts: [number, number][];
    if (f === 2) pts = [[cx, cy - t * 1.05], [cx + t * 1.05, cy + t * 0.8], [cx - t * 1.05, cy + t * 0.8]];
    else if (f === 3) pts = [[cx, cy - t * 1.15], [cx + t, cy], [cx, cy + t * 1.15], [cx - t, cy]];
    else { pts = []; for (let i = 0; i < 6; i++) pts.push([cx + t * Math.cos((Math.PI / 3) * i), cy + t * Math.sin((Math.PI / 3) * i)]); }
    geo = <Polygon points={pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')} />;
  }
  if (r !== 1) return React.cloneElement(geo as React.ReactElement<Record<string, unknown>>, { fill: r === 2 ? coul : 'none', ...trait });
  const x0 = cx - t * 1.3;
  const x1 = cx + t * 1.3;
  const raies: React.ReactElement[] = [];
  for (let c = -2.6 * t; c <= 2.6 * t; c += 7.07) {
    raies.push(<Line key={c} x1={x0} y1={cy + (x0 - cx) + c} x2={x1} y2={cy + (x1 - cx) + c} stroke={coul} strokeWidth={2} />);
  }
  return (
    <>
      <Defs><ClipPath id={id}>{geo}</ClipPath></Defs>
      <Groupe clipPath={`url(#${id})`}>{raies}</Groupe>
      {React.cloneElement(geo as React.ReactElement<Record<string, unknown>>, { fill: 'none', ...trait })}
    </>
  );
}

function Interrogation({ y, coul }: { y: number; coul: string }) {
  return <TexteSvg x={50} y={y} textAnchor="middle" fontSize={44} fill={coul}>?</TexteSvg>;
}

function CaseMatrice({ c, taille, coul }: { c: CaseMat | null; taille: number; coul: string }) {
  // identifiant de découpe propre à chaque dessin : sur Android, deux <ClipPath> du même id dans deux dessins se mélangent (rayures égarées)
  const uid = React.useId().replace(/[^A-Za-z0-9]/g, '');
  return (
    <Svg width={taille} height={taille} viewBox="0 0 100 100" accessible={false}>
      {c ? POS[c.n].map((p, i) => <Forme key={i} id={`qi-raye-${uid}-${i}`} f={c.f} cx={p[0]} cy={p[1]} t={BASE[c.n] * [0.55, 0.78, 1][c.t]} r={c.r} coul={coul} />) : <Interrogation y={64} coul={coul} />}
    </Svg>
  );
}

function FigureAnalogie({ x, taille, coul }: { x: FigAna | null; taille: number; coul: string }) {
  return (
    <Svg width={taille} height={taille * 1.2} viewBox="0 0 100 120" accessible={false}>
      {x ? (
        <>
          <Groupe transform={`rotate(${90 * x.o} 50 50) translate(50 50) scale(${x.g ? 1 : 0.62}) translate(-50 -50)`}>
            <Path d={CHEMINS[x.f]} fill={x.p ? coul : 'none'} stroke={coul} strokeWidth={x.g ? 3 : 4.5} strokeLinejoin="round" />
          </Groupe>
          {Array.from({ length: x.d }, (_, i) => <Circle key={i} cx={50 - (x.d - 1) * 9 + i * 18} cy={110} r={5} fill={coul} />)}
        </>
      ) : <Interrogation y={72} coul={coul} />}
    </Svg>
  );
}

function FigureRotation({ cs, taille, coul }: { cs: Polyomino; taille: number; coul: string }) {
  let mx = 0;
  let my = 0;
  cs.forEach((c) => { mx = Math.max(mx, c[0]); my = Math.max(my, c[1]); });
  const u = Math.min(84 / (mx + 1), 84 / (my + 1), 20);
  const ox = 50 - ((mx + 1) * u) / 2;
  const oy = 50 - ((my + 1) * u) / 2;
  return (
    <Svg width={taille} height={taille} viewBox="0 0 100 100" accessible={false}>
      {cs.map((c, i) => <Rect key={i} x={ox + c[0] * u} y={oy + c[1] * u} width={u} height={u} fill={coul} fillOpacity={0.22} stroke={coul} strokeWidth={2} />)}
    </Svg>
  );
}

function DessinOption({ it, o, taille, coul }: { it: ItemQi; o: unknown; taille: number; coul: string }) {
  if (it.type === 'mat') return <CaseMatrice c={o as CaseMat} taille={taille} coul={coul} />;
  if (it.type === 'ana') return <FigureAnalogie x={o as FigAna} taille={taille * 0.85} coul={coul} />;
  if (it.type === 'rot') return <FigureRotation cs={o as Polyomino} taille={taille} coul={coul} />;
  return <Text style={[s.nombre, { color: coul }]}>{String(o)}</Text>;
}

/** Énoncé de la question : grille, suite, analogie ou modèle à tourner. */
function Enonce({ it, U, largeur, coul }: { it: ItemQi; U: Ui; largeur: number; coul: string }) {
  const c = useCouleurs();
  if (it.type === 'mat') {
    const k = Math.min(104, Math.floor((largeur - 16) / 3));
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={U.aria_grille} style={[s.grille, { width: k * 3 + 8 }]}>
        {[...it.cases, null].map((x, i) => (
          <View key={i} style={[s.case, { width: k, height: k, borderColor: c.bordure, backgroundColor: x ? c.fond : c.fondDoux }]}>
            <CaseMatrice c={x} taille={k - 8} coul={coul} />
          </View>
        ))}
      </View>
    );
  }
  if (it.type === 'num') {
    return (
      <Text accessibilityLabel={`${U.aria_suite} : ${it.termes.join(', ')}, ?`} style={[s.suite, { color: c.texte }]}>
        {it.termes.join('   ') + '   ?'}
      </Text>
    );
  }
  if (it.type === 'ana') {
    // quatre cases (bord 2 + marge 4 chacune), trois écarts de 4 et le séparateur « :: » : la ligne tient dans la largeur utile
    const k = Math.min(76, Math.floor((largeur - 60) / 4));
    const cases: [string, FigAna | null][] = [['A', it.a], ['B', it.b], ['C', it.c], ['?', null]];
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={U.aria_analogie} style={s.analogie}>
        {cases.map((p, i) => (
          <React.Fragment key={p[0]}>
            <View style={[s.anaCase, { borderColor: c.bordure }]}>
              <FigureAnalogie x={p[1]} taille={k} coul={coul} />
              <Text style={[s.legende, { color: c.texteMuet }]}>{p[0]}</Text>
            </View>
            {i === 1 ? <Text style={[s.sep, { color: c.texteMuet }]}>::</Text> : null}
          </React.Fragment>
        ))}
      </View>
    );
  }
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={U.modele} style={[s.modele, { borderColor: c.bordure }]}>
      <FigureRotation cs={it.modele} taille={Math.min(140, largeur / 2)} coul={coul} />
      <Text style={[s.legende, { color: c.texteMuet }]}>{U.modele}</Text>
    </View>
  );
}

/** Courbe en cloche des QI (55 à 145) et trait du score, comme sur le site. */
function Cloche({ qi, U, largeur }: { qi: number; U: Ui; largeur: number }) {
  const c = useCouleurs();
  const pts: string[] = [];
  for (let x = 55; x <= 145; x += 1) {
    const z = (x - 100) / 15;
    pts.push((((x - 55) * 300) / 90).toFixed(1) + ',' + (95 - 85 * Math.exp((-z * z) / 2)).toFixed(1));
  }
  const X = ((qi - 55) * 300) / 90;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={tpl(U.aria_cloche, { qi })}>
      <Svg width={largeur} height={(largeur * 110) / 300} viewBox="0 0 300 110">
        <Polyline points={pts.join(' ')} fill="none" stroke={c.texte} strokeWidth={2} />
        {[70, 85, 100, 115, 130].map((v) => {
          const x = ((v - 55) * 300) / 90;
          return (
            <React.Fragment key={v}>
              <Line x1={x} x2={x} y1={95} y2={100} stroke={c.texte} />
              <TexteSvg x={x} y={109} fontSize={9} textAnchor="middle" fill={c.texte}>{String(v)}</TexteSvg>
            </React.Fragment>
          );
        })}
        <Line x1={X} x2={X} y1={8} y2={95} stroke={c.primaire} strokeWidth={3} />
      </Svg>
    </View>
  );
}

/* ---------------------------------------------------------------- écran */
type Etat = { s: number; items: ItemQi[]; r: number[]; t: number[]; i: number; debut: number; vu: number };

/** Date du dernier résultat écrite dans la langue de l'écran (« 20 décembre 2026 »), jamais AAAA-MM-JJ ; date brute si Intl manque. */
function dateLisible(iso: string, langue: string): string {
  try {
    const d = new Date(iso + 'T12:00:00');
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString(langue, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return iso;
  }
}

export default function EcranQi() {
  const { langue, compte } = useProfil();
  const c = useCouleurs();
  const { width } = useWindowDimensions();
  const largeur = Math.min(width, 640) - 32;
  const U = (DONNEES.langues[langue] || DONNEES.langues.fr).ui;
  const scrollRef = useRef<ScrollView>(null);

  const [vue, setVue] = useState<Vue>('intro');
  const [pass, setPass] = useState<Etat | null>(null);
  const [maintenant, setMaintenant] = useState(0);
  const [gardee, setGardee] = useState<Gardee | null>(null);
  const [score, setScore] = useState<ScoreQi | null>(null);
  const [tempsEcoule, setTempsEcoule] = useState(false);
  const [rapport, setRapport] = useState<RapportQi | null>(null);
  const [debloque, setDebloque] = useState(false);
  const [prix, setPrix] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  const remonter = () => scrollRef.current?.scrollTo({ y: 0, animated: false });

  useEffect(() => {
    AsyncStorage.getItem(CLE).then((b) => {
      const g = b ? (JSON.parse(b) as Gardee) : null;
      if (g && g.s && g.v === G.VERSION && Array.isArray(g.r)) setGardee(g);
    }).catch(() => undefined);
    lirePrixQi().then(setPrix).catch(() => undefined);
  }, []);
  // droit déjà ouvert (achat, abonnement, autre test acheté depuis moins de 30 jours) : lu au serveur pour le compte connecté ; un paiement
  // encaissé mais pas encore accepté par le serveur (appli fermée, réseau coupé) est d'abord repris
  useEffect(() => {
    if (!compte) return undefined;
    let actif = true;
    (async () => {
      const r = await reprendreQi().catch(() => null);
      const d = r && r.ok ? true : await lireDroitQi().catch(() => null);
      if (actif && d !== null) setDebloque(d);
    })();
    return () => { actif = false; };
  }, [compte]);
  const ouvert = debloque && !!compte;

  const montrerResultat = (g: Gardee, finTemps: boolean) => {
    setGardee(g);
    setScore(G.score(G.generer(g.s), g.r));
    setTempsEcoule(finTemps);
    setRapport(null);
    setMsg(null);
    setVue('resultat');
    remonter();
  };

  /** Ajoute le temps passé sur la question affichée, puis va à la question i (ou termine si i dépasse la dernière). */
  const avancer = (p: Etat, i: number, finTemps = false) => {
    const m = Date.now();
    const t = p.t.slice();
    t[p.i] += Math.round((m - p.vu) / 1000);
    setMaintenant(m);
    if (i >= p.items.length || finTemps) {
      const sc = G.score(p.items, p.r);
      const g: Gardee = { s: p.s, v: G.VERSION, r: p.r.slice(), t, qi: sc.qi, d: new Date(m).toISOString().slice(0, 10) };
      AsyncStorage.setItem(CLE, JSON.stringify(g)).catch(() => undefined);
      setPass(null);
      montrerResultat(g, finTemps);
      return;
    }
    setPass({ ...p, t, i: Math.max(0, i), vu: m });
    remonter();
  };

  // chronomètre : une seconde, sur l'horloge réelle (le temps passe aussi quand l'appli est en arrière-plan, comme sur le site)
  const seconde = useEffectEvent(() => {
    if (!pass) return;
    const m = Date.now();
    if (G.DUREE - (m - pass.debut) / 1000 <= 0) avancer(pass, pass.items.length, true);
    else setMaintenant(m);
  });
  useEffect(() => {
    if (vue !== 'question') return undefined;
    const id = setInterval(seconde, 1000);
    return () => clearInterval(id);
  }, [vue]);

  const commencer = () => {
    const graine = G.nouvelleGraine();
    const items = G.generer(graine);
    const m = Date.now();
    setPass({ s: graine, items, r: items.map(() => -1), t: items.map(() => 0), i: 0, debut: m, vu: m });
    setMaintenant(m);
    setMsg(null);
    setVue('question');
    remonter();
  };
  const repondre = (p: Etat, k: number) => {
    const r = p.r.slice();
    r[p.i] = k;
    avancer({ ...p, r }, p.i + 1);
  };
  const terminer = (p: Etat) => {
    Alert.alert(U.terminer, U.terminer_confirmer, [
      { text: U.annuler, style: 'cancel' },
      { text: U.terminer, style: 'destructive', onPress: () => avancer(p, p.items.length) },
    ]);
  };

  const ouvrirRapport = async (g: Gardee | null = gardee) => {
    if (!g) return;
    setMsg(null);
    setOccupe(true);
    const cle = JSON.stringify([g.s, g.r, langue]);
    const r = await lireRapportQi({ s: g.s, v: g.v, r: g.r, t: g.t }, langue);
    if (r.ok && r.rapport) {
      setRapport(r.rapport);
      setVue('rapport');
      AsyncStorage.setItem(CLE_RAPPORT, JSON.stringify({ cle, rapport: r.rapport })).catch(() => undefined);
    } else if (r.statut === 401) {
      setMsg({ t: U.connexion, ok: false });
    } else if (r.statut === 0) {
      const brut = await AsyncStorage.getItem(CLE_RAPPORT).catch(() => null);
      const memo = brut ? (JSON.parse(brut) as { cle: string; rapport: RapportQi }) : null;
      if (memo && memo.cle === cle) { setRapport(memo.rapport); setVue('rapport'); } else setMsg({ t: U.hors, ok: false });
    } else {
      setDebloque(false);
      setMsg({ t: U.erreur_achat, ok: false });
    }
    setOccupe(false);
    remonter();
  };
  const apresAchat = async (res: ResultatQi, texteOk: string) => {
    if (res.ok) {
      haptiqueSucces();
      setDebloque(true);
      if (!res.deja) setMsg({ t: texteOk, ok: true });
      await ouvrirRapport();
    } else if (res.annule) setMsg({ t: U.annule, ok: false });
    else if (res.enAttente) setMsg({ t: U.attente, ok: true });
    else if (res.session) setMsg({ t: U.connexion, ok: false });
    else if (res.autreCompte) { haptiqueErreur(); setMsg({ t: U.autre_compte, ok: false }); }
    else { haptiqueErreur(); setMsg({ t: res.erreur === 'reseau' ? U.hors : U.erreur_achat, ok: false }); }
  };
  const acheter = async () => { setMsg(null); setOccupe(true); await apresAchat(await acheterQi(), U.succes); setOccupe(false); };
  const restaurer = async () => {
    setMsg(null);
    setOccupe(true);
    const res = await restaurerQi();
    if (res.ok && !res.restaure) setMsg({ t: U.rest_aucun, ok: false });
    else if (res.ok || res.session || res.autreCompte) await apresAchat(res, U.rest_ok);
    else setMsg({ t: U.rest_err, ok: false });
    setOccupe(false);
  };

  const e = pass;
  const it = e && vue === 'question' ? e.items[e.i] : null;
  const reste = e ? G.DUREE - (maintenant - e.debut) / 1000 : G.DUREE;
  const colonnes = it && it.options.length === 4 ? 2 : 3;
  const tailleOpt = Math.min(110, Math.floor((largeur - (colonnes - 1) * 8) / colonnes) - 24);

  return (
    <ScrollView ref={scrollRef} style={{ backgroundColor: c.fond }} contentContainerStyle={[F.contenu, { backgroundColor: c.fond }]}>
      {vue === 'intro' ? (
        <>
          <Text maxFontSizeMultiplier={1.4} style={[s.h1, { color: c.primaireFonce }]} accessibilityRole="header">{U.titre}</Text>
          <Text style={[F.texte, { color: c.texte }]}>{U.intro}</Text>
          {U.accueil_pts.map((p) => <Text key={p} style={[F.texte, { color: c.texte }]}>• {p}</Text>)}
          <Bouton titre={U.commencer} onPress={commencer} />
          {gardee ? <Bouton secondaire titre={tpl(U.revoir, { qi: gardee.qi, date: dateLisible(gardee.d, langue) })} onPress={() => montrerResultat(gardee, false)} /> : null}
          <Note>{U.note}</Note>
        </>
      ) : null}

      {vue === 'question' && e && it ? (
        <>
          <View style={s.barreHaut}>
            <Text style={[F.muet, s.flex, { color: c.texteMuet }]}>{tpl(U.question, { n: e.i + 1, total: e.items.length })} · {U.domaines[it.dom].nom}</Text>
            <Text
              accessibilityLabel={`${U.temps_restant} ${mmss(reste)}`}
              style={[s.temps, { color: reste < 120 ? c.coeur : c.texte }]}
            >
              {mmss(reste)}
            </Text>
          </View>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: e.items.length, now: e.i }} style={[s.barre, { backgroundColor: c.grille }]}>
            <View style={[s.barrePleine, { backgroundColor: c.primaire, width: `${(100 * e.i) / e.items.length}%` }]} />
          </View>
          <Text maxFontSizeMultiplier={1.4} style={[F.h2, { color: c.primaireFonce }]} accessibilityRole="header">{U.domaines[it.dom].consigne}</Text>
          <Enonce it={it} U={U} largeur={largeur} coul={c.texte} />
          <View style={s.options} accessibilityLabel={U.choix}>
            {(it.options as unknown[]).map((o, k) => {
              const choisie = e.r[e.i] === k;
              const etiquette = `${U.option} ${LETTRES[k]}` + (it.type === 'num' ? ` : ${String(o)}` : '');
              return (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={etiquette}
                  accessibilityState={{ selected: choisie }}
                  onPress={() => repondre(e, k)}
                  style={({ pressed }) => [
                    s.option,
                    { width: `${100 / colonnes - 3}%`, borderColor: choisie ? c.primairePlein : c.bordure, backgroundColor: choisie ? c.fondDoux : c.fond },
                    pressed && F.presse,
                  ]}
                >
                  <Text style={[s.lettre, { color: c.texteMuet }]}>{LETTRES[k]}</Text>
                  <DessinOption it={it} o={o} taille={tailleOpt} coul={c.texte} />
                </Pressable>
              );
            })}
          </View>
          <View style={s.nav}>
            {e.i > 0 ? <Lien titre={U.precedente} onPress={() => avancer(e, e.i - 1)} /> : null}
            <Lien titre={U.passer} onPress={() => avancer(e, e.i + 1)} />
            <Lien titre={U.terminer} onPress={() => terminer(e)} />
          </View>
        </>
      ) : null}

      {vue === 'resultat' && gardee && score ? (
        <>
          {tempsEcoule ? <Text style={[F.texte, { color: c.texte }]} accessibilityRole="alert">{U.temps_ecoule}</Text> : null}
          <Text maxFontSizeMultiplier={1.4} style={[s.h1, { color: c.primaireFonce }]} accessibilityRole="header">{U.res_h}</Text>
          <View accessible accessibilityLabel={`${score.qi} ${U.res_qi}`} style={s.scoreLigne}>
            <Text maxFontSizeMultiplier={1.4} style={[s.scoreN, { color: c.primaire }]}>{String(score.qi)}</Text>
            <Text style={[F.texte, { color: c.texte }]}>{U.res_qi}</Text>
          </View>
          <Text style={[F.texte, { color: c.texte }]}>{tpl(U.res_intervalle, { bas: score.bas, haut: score.haut })}</Text>
          <Text style={[F.texte, { color: c.texte }]}>{tpl(U.res_justes, { justes: score.justes, total: score.total })}</Text>
          <Text style={[F.texte, { color: c.texte }]}>{tpl(U.res_centile, { centile: score.centile })}</Text>
          <Cloche qi={score.qi} U={U} largeur={largeur} />
          <View style={[s.encadre, { backgroundColor: c.avertFond, borderColor: c.avertBord }]}>
            <Text style={[F.texte, { color: c.avertTexte, marginBottom: 0 }]}>{U.res_prudence}</Text>
          </View>
          <View style={[s.encadre, { backgroundColor: c.fondDoux, borderColor: c.bordure }]}>
            {ouvert ? (
              <>
                <Text style={[F.h2, { color: c.vert, marginTop: 0 }]} accessibilityRole="header">{U.debloque}</Text>
                <Bouton titre={U.ouvrir} disabled={occupe} onPress={() => ouvrirRapport()} />
              </>
            ) : (
              <>
                <Text style={[F.h2, { color: c.primaireFonce, marginTop: 0 }]} accessibilityRole="header">{U.offre_h}</Text>
                {U.offre_pts.map((p) => <Text key={p} style={[F.texte, { color: c.texte }]}>• {p}</Text>)}
                {compte ? (
                  <>
                    <Bouton titre={prix ? U.acheter : U.indispo} disabled={occupe || !prix} onPress={acheter} />
                    <Note>{prix ? U.mention : ACHAT_POSSIBLE ? U.plus_tard : U.indispo}</Note>
                    <Note>{U.mois}</Note>
                    <Bouton secondaire titre={U.restaurer} disabled={occupe || !ACHAT_POSSIBLE} onPress={restaurer} />
                  </>
                ) : (
                  <>
                    <Note>{U.mois}</Note>
                    <Invitation texte={U.connexion} lg={langue} />
                  </>
                )}
              </>
            )}
            {occupe ? <ActivityIndicator color={c.primaire} style={{ marginTop: 12 }} accessibilityLabel={U.calcul} /> : null}
            {msg ? <Text style={[s.msg, { color: msg.ok ? c.vert : c.coeur }]} accessibilityLiveRegion="polite" accessibilityRole={msg.ok ? undefined : 'alert'}>{msg.t}</Text> : null}
          </View>
          <Bouton secondaire titre={U.refaire} onPress={commencer} />
        </>
      ) : null}

      {vue === 'rapport' && rapport && gardee ? (
        <VueRapport U={U} j={rapport} g={gardee} largeur={largeur} retour={() => { setVue('resultat'); remonter(); }} />
      ) : null}
    </ScrollView>
  );
}

function Lien({ titre, onPress }: { titre: string; onPress: () => void }) {
  const c = useCouleurs();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={titre} hitSlop={10} onPress={onPress} style={({ pressed }) => [s.lienNav, pressed && F.presse]}>
      <Text style={[s.lienNavTxt, { color: c.primaire }]}>{titre}</Text>
    </Pressable>
  );
}

/* ---------------------------------------------------------------- rapport détaillé (textes du serveur) */
function VueRapport({ U, j, g, largeur, retour }: { U: Ui; j: RapportQi; g: Gardee; largeur: number; retour: () => void }) {
  const c = useCouleurs();
  const T = j.textes;
  const items = G.generer(g.s);
  const nom = (dom: string) => j.domaines.find((x) => x.dom === dom)?.nom || U.domaines[dom as DomaineQi]?.nom || dom;
  const titre = (t: string) => <Text style={[F.h2, { color: c.primaireFonce }]} accessibilityRole="header">{t}</Text>;
  const para = (t: string, cle?: string) => <Text key={cle} style={[F.texte, { color: c.texte }]}>{t}</Text>;
  const petite = Math.min(70, Math.floor(largeur / 3) - 28);
  return (
    <>
      <Text maxFontSizeMultiplier={1.4} style={[s.h1, { color: c.primaireFonce }]} accessibilityRole="header">{T.titre}</Text>
      <View style={[s.encadre, { backgroundColor: c.fondDoux, borderColor: c.bordure }]}>
        <Text style={[F.h3, { color: c.primaireFonce, marginTop: 0 }]} accessibilityRole="header">{T.attestation}</Text>
        <View accessible accessibilityLabel={`${j.score.qi} ${U.res_qi}`} style={s.scoreLigne}>
          <Text maxFontSizeMultiplier={1.4} style={[s.scoreN, { color: c.primaire }]}>{String(j.score.qi)}</Text>
          <Text style={[F.texte, { color: c.texte }]}>{U.res_qi}</Text>
        </View>
        {para(tpl(T.intervalle, { bas: j.score.bas, haut: j.score.haut }) + ' · ' + tpl(T.centile, { centile: j.score.centile }))}
        {para(tpl(T.passe_le, { date: g.d, code: j.code }))}
        <Text style={[F.texte, { color: c.texteMuet, marginBottom: 0 }]}>{T.valeur}</Text>
      </View>
      {titre(j.bande.titre)}
      {para(j.bande.texte)}

      {titre(T.profil)}
      {para(tpl(T.profil_lecture, { fort: nom(j.fort), faible: nom(j.faible) }))}
      {j.domaines.map((x) => (
        <View key={x.dom} style={s.dom}>
          <Text style={[F.h3, { color: c.primaireFonce }]} accessibilityRole="header">{`${x.nom} — ${x.qi} (${x.justes}/${x.total})`}</Text>
          <View accessible accessibilityRole="image" accessibilityLabel={`${x.nom} : ${x.qi}`} style={[s.jauge, { backgroundColor: c.grille }]}>
            <View style={[s.jaugePleine, { backgroundColor: c.secondaire, width: `${Math.max(2, Math.min(100, Math.round((100 * (x.qi - 55)) / 90)))}%` }]} />
          </View>
          {para(x.desc)}
          <Text style={[F.texte, { color: c.texte, fontStyle: 'italic' }]}>{(x.dom === j.faible ? T.a_travailler + ' ' : '') + x.conseil}</Text>
        </View>
      ))}

      {titre(T.vitesse)}
      {para(tpl(T.vitesse_texte, { total: mmss(j.vitesse.total), limite: mmss(j.vitesse.limite), mediane: j.vitesse.mediane, sans: j.vitesse.sans }))}

      {titre(T.corrige)}
      {j.items.map((x) => {
        const it = items[x.n];
        if (!it) return null;
        const etat = x.juste ? T.juste : x.reponse < 0 ? T.sans_reponse : tpl(T.faux, { lettre: LETTRES[x.reponse], bonne: LETTRES[x.bonne] });
        return (
          <View key={x.n} style={[s.encadre, { backgroundColor: x.juste ? c.fondMuet : c.fondDoux, borderColor: x.juste ? c.vert : c.bordure }]}>
            <Text style={[F.h3, { color: c.primaireFonce, marginTop: 0 }]} accessibilityRole="header">{`${x.n + 1}. ${nom(x.dom)} · ${etat}`}</Text>
            <Enonce it={it} U={U} largeur={largeur - 32} coul={c.texte} />
            <View style={s.options}>
              {(it.options as unknown[]).map((o, k) => {
                const bonne = k === x.bonne;
                const fausse = k === x.reponse && !x.juste;
                const etiquette = `${U.option} ${LETTRES[k]}` + (it.type === 'num' ? ` : ${String(o)}` : '') + (bonne ? `, ${U.bonne}` : '') + (fausse ? `, ${U.votre}` : '');
                return (
                  <View
                    key={k}
                    accessible
                    accessibilityLabel={etiquette}
                    style={[s.option, s.optionPetite, { width: `${100 / (it.options.length === 4 ? 2 : 3) - 3}%`, borderColor: bonne ? c.vert : fausse ? c.coeur : c.bordure, borderWidth: bonne || fausse ? 3 : 1 }]}
                  >
                    <Text style={[s.lettre, { color: c.texteMuet }]}>{LETTRES[k]}</Text>
                    <DessinOption it={it} o={o} taille={petite} coul={c.texte} />
                  </View>
                );
              })}
            </View>
            <Text style={[F.texte, { color: c.texte, marginBottom: 0 }]}>{x.explication}</Text>
          </View>
        );
      })}

      {titre(T.methode_h)}
      {para(T.methode)}
      <Bouton secondaire titre={U.retour_resultat} onPress={retour} />
    </>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  barreHaut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  temps: { fontSize: 18, lineHeight: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  barre: { height: 6, borderRadius: 3, overflow: 'hidden', marginVertical: 8 },
  barrePleine: { height: 6, borderRadius: 3 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignSelf: 'center', marginVertical: 8 },
  case: { borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  suite: { fontSize: 24, lineHeight: 32, fontWeight: '600', textAlign: 'center', marginVertical: 16, fontVariant: ['tabular-nums'] },
  analogie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginVertical: 8 },
  anaCase: { borderWidth: 1, borderRadius: 6, alignItems: 'center', paddingHorizontal: 2, paddingBottom: 2 },
  legende: { fontSize: 13, lineHeight: 18, fontWeight: '600', textAlign: 'center' },
  sep: { fontSize: 20, fontWeight: '700', marginHorizontal: 2 },
  modele: { alignSelf: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 8, marginVertical: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginVertical: 8 },
  option: { borderWidth: 2, borderRadius: 10, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, minHeight: 64 },
  optionPetite: { borderRadius: 8, minHeight: 0, paddingVertical: 4 },
  lettre: { fontSize: 13, lineHeight: 18, fontWeight: '700', alignSelf: 'flex-start' },
  nombre: { fontSize: 24, lineHeight: 34, fontWeight: '600', marginVertical: 6, fontVariant: ['tabular-nums'] },
  nav: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20, marginTop: 8 },
  lienNav: { paddingVertical: 10, paddingHorizontal: 6, minHeight: 44, justifyContent: 'center' },
  lienNavTxt: { fontSize: 16, lineHeight: 22, fontWeight: '600', textDecorationLine: 'underline' },
  scoreLigne: { flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' },
  scoreN: { fontSize: 56, lineHeight: 64, fontWeight: '800' },
  dom: { marginBottom: 8 },
  jauge: { height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  jaugePleine: { height: 10, borderRadius: 5 },
  h1: { fontSize: 26, lineHeight: 32, fontWeight: '800', marginTop: 4, marginBottom: 10 },
  encadre: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 12, marginBottom: 4 },
  msg: { marginTop: 12, fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
