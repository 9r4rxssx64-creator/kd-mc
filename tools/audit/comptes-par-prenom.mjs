#!/usr/bin/env node
/* TROUVER UN COMPTE DU DOMAINE PAR SES MOTS — lecture seule (Kevin 9.12.2026 : « Intègre ma mère et ma sœur, leur compte existant »).
 *
 * Pour relier une personne à un espace (ex. le carnet partagé) il faut l'uid de SON compte existant. Ce robot liste les clés `nm:<nom normalisé>`
 * du KV ACCOUNTS, garde celles qui contiennent TOUS les mots d'une recherche (ex. « prenom1 » ou « prenom2 nom »), puis lit la fiche `acc:<uid>` :
 * nom affiché, compte en attente ou non, dernière visite, apps. Rien n'est écrit.
 * Aucun nom n'est écrit dans ce fichier : les mots cherchés arrivent par l'entrée du robot `coffre-comptes-par-prenom.yml` (dépôt PRIVÉ : son journal
 * contient des noms, il ne va jamais au public). Jamais : code, empreinte, e-mail, téléphone, adresse IP.
 * Test : tests/comptes-par-prenom.test.mjs (fonctions pures `mots`, `correspond`, `resume`).
 */
export const mots = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

/** La clé `nm:xxx` contient-elle tous les mots de la recherche (mot entier) ? */
export function correspond(cle, recherche) {
  const w = new Set(mots(String(cle).replace(/^nm:/, '')));
  const r = mots(recherche);
  return r.length > 0 && r.every((m) => w.has(m));
}

/** Ce qu'on imprime d'une fiche : jamais de secret ni de contact. */
export function resume(uid, cle, acc) {
  const a = acc || {};
  const jour = (t) => (t ? new Date(t).toISOString().slice(0, 10) : '?');
  const apps = Array.isArray(a.apps) ? a.apps.join(',') : (a.apps && typeof a.apps === 'object' ? Object.keys(a.apps).join(',') : '');
  return { uid, cle: String(cle).replace(/^nm:/, ''), nom: a.name || a.nom || '?', attente: !!a.attente_admin, vu: jour(a.last_seen), apps: apps || '-', telephone: !!(a.fiche && a.fiche.telephone) };   /* oui / non seulement, jamais le numéro */
}

if (process.argv[1] && /(^|[\\/])comptes-par-prenom\.mjs$/.test(process.argv[1])) {
  const { CLOUDFLARE_API_TOKEN: T, CLOUDFLARE_ACCOUNT_ID: A, NS, RECHERCHES } = process.env;
  if (!T || !A || !NS) { console.log('::error title=Comptes::jeton, compte ou espace KV manquant'); process.exit(1); }
  const recherches = String(RECHERCHES || '').split(';').map((x) => x.trim()).filter((x) => mots(x).length);
  if (!recherches.length) { console.log('::error title=Comptes::aucune recherche (entrée « recherches », séparées par ;)'); process.exit(1); }
  const base = `https://api.cloudflare.com/client/v4/accounts/${A}/storage/kv/namespaces/${NS}`;
  const H = { authorization: 'Bearer ' + T };
  const cles = [];
  let curseur = '';
  for (let page = 0; page < 20; page++) {
    const r = await fetch(base + '/keys?prefix=nm%3A&limit=1000' + (curseur ? '&cursor=' + encodeURIComponent(curseur) : ''), { headers: H });
    if (!r.ok) { console.log('::error title=Comptes::liste des noms refusée HTTP ' + r.status); process.exit(1); }
    const j = await r.json();
    for (const k of j.result || []) cles.push(k.name);
    curseur = (j.result_info && j.result_info.cursor) || '';
    if (!curseur) break;
  }
  const lire = async (cle) => {
    const r = await fetch(base + '/values/' + encodeURIComponent(cle), { headers: H });
    return r.ok ? r.text() : null;
  };
  console.log(`${cles.length} noms au registre`);
  for (const q of recherches) {
    const trouves = cles.filter((c) => correspond(c, q)).slice(0, 10);
    console.log(`— recherche « ${q} » : ${trouves.length} nom(s)`);
    for (const c of trouves) {
      const uid = (await lire(c)) || '';
      let acc = null;
      if (uid) { try { acc = JSON.parse((await lire('acc:' + uid)) || 'null'); } catch { acc = null; } }
      const s = resume(uid, c, acc);
      console.log(`   uid=${s.uid} · clé=${s.cle} · nom=${s.nom} · attente=${s.attente} · vu=${s.vu} · apps=${s.apps} · tel=${s.telephone ? "oui" : "non"}`);
    }
  }
}
