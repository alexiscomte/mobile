// Fenêtre de jeûne intermittent, natif (français) : question de santé, horaires, première semaine, minuteur et repas
// (components/jeune-suivi). Les horaires sont gardés sur l'appareil, jamais la réponse de santé ; rien ne part vers le serveur. Textes repris de la page du site (outils/gen/jeune.py).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Bouton, Champ, Erreur, F, Note } from '@/components/form';
import { Minuteur, RepasFaciles } from '@/components/jeune-suivi';
import { premiereSemaine, type Experience, type Horaires, type Repas } from '@/moteur/jeune';
import { page, url } from '@/site';
import { COULEURS } from '@/theme';

const CLE = 'ap.jeune';   // { r: horaires }, gardés une fois la fenêtre affichée
const EXCLUS = ['moins de 18 ans, ou plus de 70 ans', 'grossesse, projet de grossesse ou allaitement', 'trouble du comportement alimentaire, actuel ou passé',
  'diabète, ou antécédents de malaises par manque de sucre', 'traitement quotidien, maladie du cœur, des reins ou du foie', 'poids déjà bas (IMC inférieur à 18,5)'];
const REPAS: [Repas, string][] = [['matin', 'Le petit-déjeuner : je peux dîner tôt'], ['soir', 'Le dîner : je peux décaler le premier repas']];
const EXP: [Experience, string][] = [['jamais', 'Non, jamais'], ['douze', 'Je laisse déjà 12 heures environ entre le dîner et le petit-déjeuner'],
  ['quatorze', 'Je jeûne déjà 14 heures ou plus sans difficulté']];
const SOURCES: [string, string][] = [
  ['Cochrane, 2026 : jeûne intermittent et surpoids (en anglais)', 'https://pubmed.ncbi.nlm.nih.gov/41692034/'],
  ['BMJ, 2025 : comparaison des formes de jeûne (en anglais)', 'https://pubmed.ncbi.nlm.nih.gov/40533200/'],
  ['Johns Hopkins Medicine : qui ne doit pas jeûner (en anglais)', 'https://www.hopkinsmedicine.org/health/expert-qa/intermittent-fasting-what-is-it-and-how-does-it-work'],
];

function Choix({ titre, actif, onPress }: { titre: string; actif: boolean; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.choix, actif && styles.choixActif, pressed && styles.presse]} onPress={onPress}
      accessibilityRole="button" accessibilityState={{ selected: actif }}>
      <Text style={[styles.choixTxt, actif && styles.choixTxtActif]}>{titre}</Text>
    </Pressable>
  );
}

export default function Jeune() {
  const [sante, setSante] = useState<'question' | 'oui' | 'non'>('question');
  const [lever, setLever] = useState('07:00');
  const [coucher, setCoucher] = useState('23:00');
  const [repas, setRepas] = useState<Repas | ''>('');
  const [exp, setExp] = useState<Experience | ''>('');
  const [res, setRes] = useState<ReturnType<typeof premiereSemaine>>(null);
  const [erreur, setErreur] = useState('');
  const router = useRouter();
  // le plan de quatre semaines est sur la page du site, vendu par achat intégré
  const planSemaines = () => router.push({ pathname: '/page', params: { url: url(page('jeune', 'fr').u), titre: '' } });

  // horaires déjà donnés (donc question de santé déjà passée) : on retrouve sa fenêtre et son minuteur
  useEffect(() => {
    AsyncStorage.getItem(CLE).then((v) => {
      const r = v ? (JSON.parse(v) as { r?: Horaires }).r : undefined;
      if (!r || !REPAS.some(([k]) => k === r.repas) || !EXP.some(([k]) => k === r.exp)) return;
      const s = premiereSemaine(r);
      if (!s) return;
      setLever(r.lever); setCoucher(r.coucher); setRepas(r.repas); setExp(r.exp); setRes(s); setSante('non');
    }).catch(() => undefined);
  }, []);

  const voir = () => {
    if (!repas || !exp) { setErreur('Répondez aux deux questions à choix.'); return; }
    const s = premiereSemaine({ lever, coucher, repas, exp });
    if (!s) { setErreur('Vérifiez vos horaires (par exemple 07:00) : entre le lever et le coucher, il faut de 14 à 20 heures.'); return; }
    setErreur(''); setRes(s);
    AsyncStorage.setItem(CLE, JSON.stringify({ r: { lever, coucher, repas, exp } })).catch(() => undefined);
  };
  const changer = (f: () => void) => { f(); setRes(null); setErreur(''); };

  return (
    <>
      <Stack.Screen options={{ title: page('jeune', 'fr').t }} />
      <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive">
        {sante === 'question' ? (
          <View>
            <Text style={F.h3} accessibilityRole="header">Avant de commencer</Text>
            <Text style={styles.p}>Le jeûne intermittent ne convient pas à tout le monde. Une de ces situations vous concerne-t-elle ?</Text>
            {EXCLUS.map((x) => <Text key={x} style={styles.p}>• {x}</Text>)}
            <Bouton titre="Non, aucune" onPress={() => setSante('non')} />
            <Bouton titre="Oui, ou je ne sais pas" onPress={() => setSante('oui')} secondaire />
          </View>
        ) : sante === 'oui' ? (
          <View>
            <Text style={F.h3} accessibilityRole="header">Parlez-en d’abord à un médecin</Text>
            <Text style={styles.p}>Dans votre situation, nous ne proposons pas de fenêtre : sauter des repas peut être dangereux. Votre médecin ou un diététicien peut vous dire ce qui vous convient.</Text>
            <Text style={styles.p}>Malaise, confusion, évanouissement : appelez le 15 ou le 112.</Text>
            <Bouton titre="Revenir à la question" onPress={() => setSante('question')} secondaire />
          </View>
        ) : (
          <View>
            {res ? null : (<>
            <Champ label="Heure de lever, un jour ordinaire" value={lever} onChangeText={(v) => changer(() => setLever(v))} keyboardType="numbers-and-punctuation" maxLength={5} />
            <Champ label="Heure de coucher" value={coucher} onChangeText={(v) => changer(() => setCoucher(v))} keyboardType="numbers-and-punctuation" maxLength={5} />
            <Text style={F.h3}>Quel repas vous tient le plus à cœur ?</Text>
            {REPAS.map(([k, t]) => <Choix key={k} titre={t} actif={repas === k} onPress={() => changer(() => setRepas(k))} />)}
            <Text style={F.h3}>Avez-vous déjà jeûné ?</Text>
            {EXP.map(([k, t]) => <Choix key={k} titre={t} actif={exp === k} onPress={() => changer(() => setExp(k))} />)}
            <Bouton titre="Voir ma fenêtre" onPress={voir} />
            <Erreur>{erreur}</Erreur>
            </>)}
            {res ? (
              <View style={styles.carte} accessibilityLiveRegion="polite">
                <Text style={F.h3} accessibilityRole="header">Votre fenêtre pour la première semaine</Text>
                <Text style={styles.fenetre}>De {res.debut} à {res.fin}</Text>
                <Text style={styles.p}>{res.manger} heures pour manger, {res.jeuner} heures sans manger.</Text>
                <Text style={styles.p}>Repas vers {res.repas.join(', ')}.</Text>
                <Text style={styles.p}>• Gardez vos repas habituels : seuls les horaires changent.</Text>
                <Text style={styles.p}>• Hors de la fenêtre : eau, thé ou café sans sucre ni lait.</Text>
                <Text style={styles.p}>• Ne mangez pas deux fois plus au dernier repas pour « tenir ».</Text>
                <Text style={styles.p}>• Vertiges, maux de tête qui durent, anxiété : mangez, et arrêtez.</Text>
                <Bouton titre="Changer mes horaires" onPress={() => setRes(null)} secondaire />
              </View>
            ) : null}
            {res ? <Minuteur objectif={res.jeuner} /> : null}
            {res ? <RepasFaciles sortes={res.sortes} heures={res.repas} /> : null}
          </View>
        )}
        {res ? <Bouton titre="Plan sur quatre semaines" onPress={planSemaines} /> : null}
        <Note>Information générale, pas un suivi médical. Le jeûne intermittent ne fait pas mieux qu’une réduction classique des calories.</Note>
        {SOURCES.map(([t, u]) => (
          <Pressable key={u} onPress={() => WebBrowser.openBrowserAsync(u)} accessibilityRole="link" style={styles.source}>
            <Text style={styles.lien}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  contenu: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, paddingBottom: 60 },
  p: { fontSize: 16, lineHeight: 23, color: COULEURS.texte, marginBottom: 8 },
  choix: { borderWidth: 1.5, borderColor: COULEURS.bordure, borderRadius: 12, padding: 14, minHeight: 48, marginBottom: 8 },
  choixActif: { borderColor: COULEURS.primaire, backgroundColor: COULEURS.fondDoux },
  presse: { opacity: 0.7 },
  choixTxt: { fontSize: 16, color: COULEURS.texte },
  choixTxtActif: { fontWeight: '700', color: COULEURS.primaire },
  carte: { marginTop: 14, padding: 14, borderRadius: 14, borderWidth: 2, borderColor: COULEURS.primaire },
  fenetre: { fontSize: 26, fontWeight: '800', color: COULEURS.primaire, marginBottom: 6 },
  source: { minHeight: 44, justifyContent: 'center' },
  lien: { fontSize: 15, color: COULEURS.primaire, textDecorationLine: 'underline' },
});
