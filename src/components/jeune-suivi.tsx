// Fenêtre de jeûne : minuteur, sept derniers jours et idées de repas (gratuits), comme sur la page du site (assets/js/jeune.js).
// Gardé sur l'appareil seulement (« ap.jeune.suivi »). Textes : src/moteur/jeune_txt.json, écrit par outils/gen/jeune.py.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Alert, AppState, StyleSheet, Text, View } from 'react-native';

import { Bouton, Champ, Erreur, F, Note } from '@/components/form';
import { bilan, dernier, duree, etat, heure, propres, type Jeune, type Sorte } from '@/moteur/jeune';
import T from '@/moteur/jeune_txt.json';
import { COULEURS } from '@/theme';

const CLE = 'ap.jeune.suivi';
type Suivi = { debut: number; jeunes: Jeune[] };
const remplir = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (m, k) => String(v[k] ?? m));

export function Minuteur({ objectif }: { objectif: number }) {
  const [s, setS] = useState<Suivi | null>(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [saisie, setSaisie] = useState<string | null>(null);   // null : champ « heure de début » fermé
  const [erreur, setErreur] = useState('');
  const [dit, setDit] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(CLE).catch(() => null).then((v) => {
      let x: Partial<Suivi> = {};
      try { x = (v && JSON.parse(v)) || {}; } catch { /* illisible : on repart de zéro */ }
      setS({ debut: x.debut && x.debut > 0 && x.debut <= Date.now() ? x.debut : 0, jeunes: propres(x.jeunes) });
    });
    const battre = () => setMaintenant(Date.now());
    const t = setInterval(battre, 15000);
    const abo = AppState.addEventListener('change', (e) => { if (e === 'active') battre(); });
    return () => { clearInterval(t); abo.remove(); };
  }, []);
  if (!s) return null;

  const noter = (x: Suivi, message = '') => {
    setS(x); setDit(message); setSaisie(null); setErreur(''); setMaintenant(Date.now());
    AsyncStorage.setItem(CLE, JSON.stringify(x)).catch(() => undefined);
  };
  const finir = () => {
    const f = Date.now(), jeunes = propres([...s.jeunes, { d: s.debut, f, h: objectif }]);
    noter({ debut: 0, jeunes }, f - s.debut < 3600000 ? T.t_court : T.t_note);
  };
  const valider = () => {
    const t = dernier(saisie || '', Date.now());
    if (t === null) { setErreur(T.t_manque); return; }
    noter({ ...s, debut: t });
  };
  const effacer = () => Alert.alert(T.t_effacer, T.t_effacer_sur, [
    { text: 'Annuler', style: 'cancel' }, { text: 'Effacer', style: 'destructive', onPress: () => noter({ ...s, jeunes: [] }, T.t_efface) }]);

  const e = s.debut ? etat(s.debut, objectif, Math.max(maintenant, s.debut)) : null;
  const fin = new Date(s.debut + objectif * 3600000);
  const b = bilan(s.jeunes, maintenant);
  const champ = (titre: string) => saisie === null ? <Bouton titre={titre} onPress={() => setSaisie('')} secondaire /> : (
    <View>
      <Champ label={titre + ' (par exemple 20:30)'} value={saisie} onChangeText={setSaisie} keyboardType="numbers-and-punctuation" maxLength={5}
        returnKeyType="done" onSubmitEditing={valider} autoFocus />
      <Erreur>{erreur}</Erreur>
      <Bouton titre={T.t_valider} onPress={valider} secondaire />
    </View>
  );

  return (
    <View style={styles.carte}>
      <Text style={F.h3} accessibilityRole="header">{T.t_h}</Text>
      {!e ? (
        <View>
          <Text style={styles.p}>{remplir(T.t_pret, { h: objectif })}</Text>
          <Bouton titre={T.t_commencer} onPress={() => noter({ ...s, debut: Date.now() })} />
          {champ(T.t_deja)}
        </View>
      ) : e.oubli ? (
        <View>
          <Text style={styles.p}>{T.t_oubli}</Text>
          <Bouton titre={T.t_oubli_ok} onPress={() => noter({ ...s, debut: 0 })} />
        </View>
      ) : (
        <View>
          <Text style={styles.temps} accessibilityRole="timer">{duree(e.ecoule)}</Text>
          <View style={styles.barre} accessible accessibilityRole="progressbar" accessibilityLabel={T.t_aria}
            accessibilityValue={{ min: 0, max: 100, now: Math.min(100, Math.round(e.ecoule / objectif / 0.6)) }}>
            <View style={[styles.plein, { width: `${Math.min(100, e.ecoule / objectif / 0.6)}%` }]} />
          </View>
          <Text style={styles.p}>{e.atteint ? T.t_atteint : remplir(T.t_reste, { reste: duree(e.reste), heure: heure(fin.getHours() * 60 + fin.getMinutes()) })}</Text>
          <Bouton titre={T.t_manger} onPress={finir} />
          {champ(T.t_corriger)}
          <Bouton titre={T.t_annuler} onPress={() => noter({ ...s, debut: 0 }, T.t_efface)} secondaire />
        </View>
      )}
      <Text style={dit ? styles.p : styles.vide} accessibilityLiveRegion="polite">{dit}</Text>
      {b.nombre ? (
        <View>
          <Text style={F.h3} accessibilityRole="header">{T.t_sept}</Text>
          <Text style={styles.p}>{remplir(b.nombre > 1 ? T.t_bilan : T.t_bilan1, { n: b.nombre, tenus: b.tenus, moyenne: duree(b.moyenne) })}</Text>
          {b.jeunes.slice().reverse().map((j) => {
            const m = Math.round((j.f - j.d) / 60000);
            return (
              <Text key={j.f} style={styles.ligne}>
                {new Date(j.f).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} <Text style={styles.gras}>{duree(m)}</Text>
                {m >= j.h * 60 ? ' ' + remplir(T.t_tenu, { h: j.h }) : ''}
              </Text>
            );
          })}
          <Bouton titre={T.t_effacer} onPress={effacer} secondaire />
        </View>
      ) : null}
      <Note>{T.t_prive}</Note>
    </View>
  );
}

export function RepasFaciles({ sortes, heures }: { sortes: Sorte[]; heures: string[] }) {
  const [tour, setTour] = useState(() => Math.floor(Date.now() / 86400000));
  return (
    <View style={styles.carte}>
      <Text style={F.h3} accessibilityRole="header">{T.m_h}</Text>
      {sortes.map((k, i) => {
        const l = T.repas_idees[k], [plat, facon] = l[tour % l.length];
        return (
          <View key={k}>
            <Text style={styles.quand}>{remplir(T.m_vers, { nom: T.m_noms[k], h: heures[i] })}</Text>
            <Text style={styles.p}><Text style={styles.gras}>{plat}</Text> {facon}</Text>
          </View>
        );
      })}
      <Bouton titre={T.m_autre} onPress={() => setTour(tour + 1)} secondaire />
      <Note>{T.m_note}</Note>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { marginTop: 14, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: COULEURS.bordure },
  p: { fontSize: 16, lineHeight: 23, color: COULEURS.texte, marginBottom: 8 },
  vide: { height: 0 },
  temps: { fontSize: 38, fontWeight: '800', color: COULEURS.primaire, fontVariant: ['tabular-nums'] },
  barre: { height: 12, borderRadius: 6, backgroundColor: COULEURS.fondDoux, borderWidth: 1, borderColor: COULEURS.bordure, overflow: 'hidden', marginVertical: 10 },
  plein: { height: '100%', backgroundColor: COULEURS.primaire },
  quand: { fontSize: 16, fontWeight: '700', color: COULEURS.primaire, marginTop: 6, marginBottom: 2 },
  gras: { fontWeight: '700' },
  ligne: { fontSize: 16, lineHeight: 23, color: COULEURS.texte, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COULEURS.bordure },
});
