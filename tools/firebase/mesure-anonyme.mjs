#!/usr/bin/env node
/* Mesure RÉELLE, lecture seule : que lit un compte ANONYME (créé avec la clé Web publique, comme le fait le code d'Apex AI) ?
   Crée un compte anonyme, lit les NOMS de clés (shallow) de chaque chemin sensible, EFFACE le compte, imprime des codes HTTP.
   Ne lit aucune valeur, n'écrit rien. À lancer AVANT et APRÈS ANON_LOCK=on (workflow deploy-cmcteams-rules.yml) : le verdict doit passer de 200 à 401
   pour cmcteams et coffre_vault (apex reste 401 au parent : l'accès se fait par clé). SABOTAGE=1 : simule un état « tout ouvert » pour tester le verdict. */
const DB = 'https://cmcteams-c16ab-default-rtdb.europe-west1.firebasedatabase.app';
const KEY = 'AIzaSyDciW-0sIIg9msdmgZjQHBksqzsfA6DCMs'; // clé Web PUBLIQUE (déjà dans index.html et firebase-auth-bridge.ts)
const CHEMINS = ['', 'apex', 'Apex', 'coffre_vault', 'cmcteams', 'cmcteams_prive', 'cmcteams_secret', 'arbre'];

export function verdict(res, attendu) {
  const ko = [];
  for (const [chemin, etat] of Object.entries(attendu)) {
    const reel = res[chemin];
    if (reel === undefined) ko.push(`${chemin || '(racine)'} : non mesuré`);
    else if ((etat === 'ferme') !== (reel === 401 || reel === 403)) ko.push(`${chemin || '(racine)'} : attendu ${etat}, mesuré HTTP ${reel}`);
  }
  return ko;
}

async function mesurer() {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
  const d = await r.json().catch(() => ({}));
  if (!d.idToken) return { anonymeAutorise: false, detail: (d.error && d.error.message) || `HTTP ${r.status}`, res: {} };
  const res = {};
  try {
    for (const c of CHEMINS) {
      const x = await fetch(`${DB}/${c}.json?shallow=true&auth=${encodeURIComponent(d.idToken)}`);
      res[c] = process.env.SABOTAGE === '1' ? 200 : x.status;
    }
  } finally {
    await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: d.idToken }) }).catch(() => {});
  }
  return { anonymeAutorise: true, res };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = await mesurer();
  if (!m.anonymeAutorise) { console.log(`connexion anonyme REFUSÉE par le projet (${m.detail}) : le fournisseur Anonyme est coupé`); process.exit(0); }
  for (const c of CHEMINS) console.log(`${(c || '(racine)').padEnd(16)} HTTP ${m.res[c]}  ${m.res[c] === 200 ? '← LISIBLE par un compte anonyme' : 'fermé'}`);
  console.log('compte anonyme de mesure effacé.');
  const ferme = process.argv.includes('--attendu-ferme');
  if (ferme) { const ko = verdict(m.res, { cmcteams: 'ferme', coffre_vault: 'ferme', cmcteams_prive: 'ferme', cmcteams_secret: 'ferme' }); if (ko.length) { console.log('KO : ' + ko.join(' | ')); process.exit(1); } console.log('OK : plus rien de sensible lisible par un compte anonyme'); }
}
