// Journal des paiements (28/12/2026, affection/paiement_journal.js) : ce que seule l'appli voit (magasin, produit introuvable, abandon, réseau).
// Aucune donnée personnelle ni jeton : l'étape, l'issue, le produit, le code d'erreur du magasin et la version de l'appli.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { url } from '@/site';

const court = (p?: string | null) => String(p || '').replace('com.affectionplus.app.', '').slice(0, 40);

export function tracerPaiement(etape: string, issue: string, produit?: string | null, detail?: string): void {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  try {
    fetch(url('api/paiement-trace'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ etape, issue: issue.replace(/[^\w.:-]/g, '_').slice(0, 60), produit: court(produit), provenance: 'appli-' + Platform.OS,
        detail: [detail, 'appli ' + (Constants.expoConfig?.version || '?')].filter(Boolean).join(' · ').slice(0, 250) }),
    }).catch(() => undefined);
  } catch { /* le journal n'arrête jamais un paiement */ }
}

let surveille = false;
/** Une seule écoute pour tous les achats (annuaire, dossiers, QI, tests) : chaque réponse du magasin, réussie ou non, est notée. */
export async function surveillerAchats(): Promise<void> {
  if (surveille || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
  surveille = true;
  try {
    const m = await import('expo-iap');
    m.purchaseUpdatedListener((p) => {
      const a = p as { productId?: string; purchaseState?: string };
      tracerPaiement('magasin', a.purchaseState === 'pending' ? 'attente' : 'paye', a.productId);
    });
    m.purchaseErrorListener((e) => {
      const x = e as { code?: string; message?: string; productId?: string };
      tracerPaiement('magasin', x.code === m.ErrorCode.UserCancelled ? 'annule' : String(x.code || 'erreur'), x.productId, x.message);
    });
  } catch (e) {
    tracerPaiement('magasin', 'module', '', String((e as Error)?.message || e));
  }
}
