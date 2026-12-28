// Achat intégré d'un contenu payant d'une page du site (rapport de test, programme) : ouvert par le bouton de la page (app/page.tsx).
// Nom, description et prix viennent du magasin ; le droit est rattaché au compte AffectionPlus (src/achat.ts). Au retour, la page ouvre le contenu.
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';

import { acheter, lireOffre, reprendre, restaurer, signalerAchat, type Offre, type ResultatAchat } from '@/achat';
import { Invitation } from '@/components/espace';
import { Bouton, F, Note } from '@/components/form';
import { erreur as haptiqueErreur, succes as haptiqueSucces } from '@/haptique';
import type { Langue } from '@/i18n';
import { useProfil } from '@/profil';
import qiJson from '@/qi/qi.json';
import { useCouleurs } from '@/theme';

// mêmes messages d'achat que le test de QI (onze langues)
const TEXTES_ACHAT = qiJson as unknown as { langues: Record<Langue, { ui: Record<string, string> }> };

// « Acheter » seul : ces produits sont des rapports, mais aussi des programmes et des tirages
const ACHETER: Record<string, string> = { fr: 'Acheter', en: 'Buy', de: 'Kaufen', es: 'Comprar', it: 'Acquista', pt: 'Comprar', nl: 'Kopen', pl: 'Kup', tr: 'Satın al', uk: 'Купити', mg: 'Vidiana' };

export default function Achat() {
  const { produit = '' } = useLocalSearchParams<{ produit?: string }>();
  const { langue, compte } = useProfil();
  const U = (TEXTES_ACHAT.langues[langue] || TEXTES_ACHAT.langues.fr).ui;
  const c = useCouleurs();
  const router = useRouter();
  const [offre, setOffre] = useState<Offre | null | undefined>(undefined);
  const [occupe, setOccupe] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  const ouvrir = useCallback(() => {
    haptiqueSucces();
    signalerAchat();
    router.back();
  }, [router]);

  useEffect(() => { lireOffre(produit).then(setOffre).catch(() => setOffre(null)); }, [produit]);
  // paiement encaissé mais pas encore accepté par le serveur (appli fermée, réseau coupé)
  useEffect(() => {
    if (!compte) return;
    reprendre(produit).then((r) => { if (r && r.ok) ouvrir(); }).catch(() => undefined);
  }, [compte, produit, ouvrir]);

  const apres = (res: ResultatAchat) => {
    if (res.ok) { ouvrir(); return; }
    if (res.annule) setMsg({ t: U.annule, ok: false });
    else if (res.enAttente) setMsg({ t: U.attente, ok: true });
    else if (res.session) setMsg({ t: U.connexion, ok: false });
    else if (res.autreCompte) { haptiqueErreur(); setMsg({ t: U.autre_compte, ok: false }); }
    else { haptiqueErreur(); setMsg({ t: res.erreur === 'reseau' ? U.hors : U.erreur_achat, ok: false }); }
  };
  const payer = async () => { setMsg(null); setOccupe(true); apres(await acheter(produit)); setOccupe(false); };
  const retrouver = async () => {
    setMsg(null);
    setOccupe(true);
    const res = await restaurer(produit);
    if (res.ok && !res.restaure) setMsg({ t: U.rest_aucun, ok: false });
    else if (res.ok || res.session || res.autreCompte) apres(res);
    else setMsg({ t: U.rest_err, ok: false });
    setOccupe(false);
  };

  return (
    <ScrollView style={{ backgroundColor: c.fond }} contentContainerStyle={[F.contenu, { backgroundColor: c.fond }]}>
      <Stack.Screen options={{ title: '' }} />
      {offre === undefined ? <ActivityIndicator color={c.primaire} /> : null}
      {offre ? (
        <>
          <Text maxFontSizeMultiplier={1.4} style={[F.h2, { color: c.primaireFonce, marginTop: 0 }]} accessibilityRole="header">{offre.titre}</Text>
          {offre.texte ? <Text style={[F.texte, { color: c.texte }]}>{offre.texte}</Text> : null}
        </>
      ) : null}
      {compte ? (
        <>
          {offre !== undefined ? <Bouton titre={offre ? `${ACHETER[langue] || ACHETER.en} — ${offre.prix}` : U.indispo} disabled={occupe || !offre} onPress={payer} /> : null}
          {offre === null ? <Note>{U.plus_tard}</Note> : null}
          <Bouton secondaire titre={U.restaurer} disabled={occupe} onPress={retrouver} />
        </>
      ) : (
        <Invitation texte={U.connexion} lg={langue} />
      )}
      {occupe ? <ActivityIndicator color={c.primaire} style={{ marginTop: 12 }} /> : null}
      {msg ? <Text style={[F.texte, { color: msg.ok ? c.vert : c.coeur, marginTop: 12 }]} accessibilityLiveRegion="polite" accessibilityRole={msg.ok ? undefined : 'alert'}>{msg.t}</Text> : null}
    </ScrollView>
  );
}
