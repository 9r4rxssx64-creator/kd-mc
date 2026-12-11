#!/usr/bin/env node
/* LA CONNEXION « ANONYME » DE FIREBASE : la lire (par défaut), et — seulement avec le oui de Kevin — l'éteindre (11.12.2026)
 *
 * Pourquoi : Kevin « Il n'est pas censé y avoir de compte invité nulle part ». Les règles (ANON_LOCK) ferment les DONNÉES aux comptes
 * invités ; ce réglage ferme la PORTE : une fois « Anonyme » éteint dans Firebase Authentication, plus personne ne peut créer de compte
 * invité (accounts:signUp sans identifiants répond OPERATION_NOT_ALLOWED), quelle que soit la page.
 *   node tools/firebase/auth-anonyme.cjs                          → lecture seule : dit si « Anonyme » est allumé (GET, aucune écriture)
 *   MODE=desactiver CONFIRMER=oui-kevin node …                    → éteint « Anonyme » (PATCH signIn.anonymous.enabled=false)
 *   MODE=activer    CONFIRMER=oui-kevin node …                    → le rallume (retour arrière)
 * Sans CONFIRMER=oui-kevin, toute écriture est REFUSÉE. Le jeton Google ne s'imprime jamais.
 * Droits : le compte de service du déploiement des règles (FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY) ; s'il n'a pas le droit de
 * lire la configuration d'authentification, l'outil dit le code HTTP exact (403) : le geste reste alors à Kevin (lien cliquable). */
const PROJET = 'cmcteams-c16ab';
const URL_CONFIG = 'https://identitytoolkit.googleapis.com/admin/v2/projects/' + PROJET + '/config';
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform';

async function lire(token, f) {
  const r = await f(URL_CONFIG, { headers: { Authorization: 'Bearer ' + token } });
  let j = null; try { j = await r.json(); } catch { j = null; }
  const etat = j && j.signIn && j.signIn.anonymous ? j.signIn.anonymous.enabled : undefined;
  return { http: r.status, ok: r.ok, anonyme: r.ok ? (etat === true ? 'allume' : etat === false ? 'eteint' : 'inconnu') : 'illisible', erreur: r.ok ? '' : String((j && j.error && (j.error.status || j.error.message)) || '').slice(0, 160) };
}

async function ecrire(token, actif, f) {
  const r = await f(URL_CONFIG + '?updateMask=signIn.anonymous.enabled', {
    method: 'PATCH', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ signIn: { anonymous: { enabled: !!actif } } })
  });
  let j = null; try { j = await r.json(); } catch { j = null; }
  return { http: r.status, ok: r.ok, erreur: r.ok ? '' : String((j && j.error && (j.error.status || j.error.message)) || '').slice(0, 160) };
}

/* Cœur testable : f = fetch, getToken = () => jeton. Rend { code, lignes }. */
async function executer({ mode, confirmer, f, getToken }) {
  const m = String(mode || 'lire').toLowerCase();
  const lignes = [];
  if (!['lire', 'desactiver', 'activer'].includes(m)) return { code: 2, lignes: ['MODE inconnu : lire | desactiver | activer'] };
  if (m !== 'lire' && confirmer !== 'oui-kevin') return { code: 2, lignes: ['REFUS : une écriture exige CONFIRMER=oui-kevin (le oui de Kevin). Rien n\'a été modifié.'] };
  const token = await getToken();
  const avant = await lire(token, f);
  lignes.push('Avant : HTTP ' + avant.http + ' · connexion Anonyme = ' + avant.anonyme + (avant.erreur ? ' · ' + avant.erreur : ''));
  if (!avant.ok) return { code: 1, lignes: lignes.concat(['Lecture impossible avec ce compte de service : le réglage se change dans la console Firebase (Authentication › Sign-in method › Anonyme).']) };
  if (m === 'lire') return { code: 0, lignes };
  const voulu = m === 'activer';
  const w = await ecrire(token, voulu, f);
  lignes.push('Écriture : HTTP ' + w.http + (w.erreur ? ' · ' + w.erreur : ''));
  if (!w.ok) return { code: 1, lignes };
  const apres = await lire(token, f);
  lignes.push('Après : HTTP ' + apres.http + ' · connexion Anonyme = ' + apres.anonyme);
  return { code: apres.anonyme === (voulu ? 'allume' : 'eteint') ? 0 : 1, lignes };
}

module.exports = { executer, lire, ecrire, URL_CONFIG, SCOPE };

if (require.main === module) {
  const { getAccessToken } = require('./sa-token.cjs');
  executer({ mode: process.env.MODE, confirmer: process.env.CONFIRMER, f: fetch, getToken: () => getAccessToken(SCOPE) })
    .then((o) => { for (const l of o.lignes) console.log('::notice title=auth-anonyme::' + l); process.exit(o.code); })
    .catch((e) => { console.log('::error title=auth-anonyme::' + String(e && e.message || e).slice(0, 300)); process.exit(1); });
}
