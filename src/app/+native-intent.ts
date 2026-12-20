// Liens reçus de l'extérieur (liens universels iOS, App Links Android) : l'adresse du site devient l'écran de l'appli.
import { personnaliteDepuisUrl, qiDepuisUrl } from '@/nav';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (qiDepuisUrl(path) === 'test') return '/qi';
  const perso = personnaliteDepuisUrl(path);
  if (!perso) return path.includes('affectionplus.com/oauth/') ? '/' : path;
  return `/personnalite?${new URLSearchParams(perso as Record<string, string>).toString()}`;
}
