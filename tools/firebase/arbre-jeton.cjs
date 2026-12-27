/* Jeton Google du compte de service pour les robots de l'arbre (11.12 : connexion Anonyme de Firebase ÉTEINTE, plus aucun compte invité).
   Écrit ARBRE_FB_TOKEN dans l'environnement des étapes suivantes du workflow (GITHUB_ENV), MASQUÉ dans les journaux.
   Le jeton ne s'affiche jamais, ne va dans aucun fichier du dépôt, aucun message. Secrets : FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY. */
const fs = require('node:fs');
const { getAccessToken } = require('./sa-token.cjs');

(async () => {
  const sortie = process.env.GITHUB_ENV;
  if (!sortie) throw new Error('GITHUB_ENV absent : ce script ne tourne que dans un workflow');
  const brut = await getAccessToken();
  if (!brut || /[\r\n]/.test(brut)) throw new Error('jeton du compte de service illisible');
  const t = String(brut).replaceAll(/[\r\n]/g, '');   // jamais de retour à la ligne : la commande de masquage ne peut pas en recevoir une autre
  console.log('::add-mask::' + t);
  fs.appendFileSync(sortie, 'ARBRE_FB_TOKEN=' + t + '\n');
  console.log('✅ jeton du compte de service prêt (masqué, jamais affiché)');
})().catch((e) => {
  /* 27.12.2026 (leçon 1253) : rien venu de l'extérieur n'est écrit dans le journal — mais l'erreur est
     CLASSÉE, et la phrase imprimée est la nôtre. L'ancien message fixe accusait les secrets alors que la
     ligne d'avant disait « clé: OK » et que la vraie cause était le réseau de la machine. */
  console.error(require('./cause-jeton.cjs').causeDuRefus(e).message);
  process.exit(1);
});
