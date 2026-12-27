/* POURQUOI CE FICHIER (27.12.2026, leçon 1253).
   Le 27.12 au soir, la lecture de l'arbre a échoué sur le runner de Kevin avec ce seul message :
   « ❌ jeton du compte de service indisponible : vérifier les secrets FIREBASE_CLIENT_EMAIL /
   FIREBASE_PRIVATE_KEY ». La ligne d'avant disait pourtant « clé: OK der-pkcs8 » — la clé était donc
   LUE et VALIDE, et le refus venait de l'échange de jeton avec `oauth2.googleapis.com`, c'est-à-dire du
   RÉSEAU de la machine, le même défaut qui avait déjà fait perdre quatre écritures (leçon 1251). Le
   message envoyait chercher du côté des secrets, là où il n'y avait rien à trouver.

   Le `catch` qui produisait ce message n'écrivait rien de l'erreur, et c'était un bon réflexe : rien de
   ce qui vient de l'extérieur ne doit atterrir dans le journal d'un robot. Mais taire l'erreur ENTIÈRE
   fait payer la sécurité par l'aveuglement. Ce module tranche autrement : il CLASSE l'erreur dans une
   liste fermée de causes et ne rend que NOS propres phrases, plus, au plus, un code d'erreur réseau ou
   un statut HTTP — deux valeurs que nous produisons nous-mêmes et qui ne portent aucun texte étranger.

   Règle générale : un message d'échec dit CE QU'IL SAIT ET SEULEMENT ÇA. « Vérifiez les secrets » quand
   la clé vient d'être lue avec succès est une accusation portée au hasard. */

/* Les codes que Node pose sur une erreur réseau. « fetch failed » les porte dans `e.cause.code`. */
const CODES_RESEAU = new Set([
  'ETIMEDOUT', 'ENETUNREACH', 'EHOSTUNREACH', 'ECONNREFUSED', 'ECONNRESET',
  'EAI_AGAIN', 'ENOTFOUND', 'EPIPE', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT',
]);

/** Le code réseau porté par l'erreur, en remontant la chaîne des `cause`. */
function codeReseau(e) {
  for (let x = e, n = 0; x && n < 5; x = x.cause, n++) {
    const c = String(x.code || x.errno || '').toUpperCase();
    if (CODES_RESEAU.has(c)) return c;
    if (x.name === 'AbortError' || x.name === 'TimeoutError') return 'DELAI';
  }
  return null;
}

/** Le statut HTTP que NOUS avons écrit dans le message de `sa-token.cjs` (un nombre, rien d'autre). */
function statutHttp(e) {
  const m = /OAuth token KO : HTTP (\d{3})/.exec(String(e?.message || ''));
  return m ? Number(m[1]) : null;
}

/**
 * Classe l'échec et rend la phrase à imprimer. AUCUN texte venu de l'extérieur n'en fait partie :
 * seulement nos phrases, un code d'erreur de Node et un statut HTTP.
 * @returns {{cause: string, message: string}}
 */
function causeDuRefus(e) {
  const msg = String(e?.message || '');

  if (msg.startsWith('Secrets manquants')) {
    return { cause: 'secret_absent', message: "❌ jeton du compte de service : les secrets FIREBASE_CLIENT_EMAIL et/ou FIREBASE_PRIVATE_KEY ne sont PAS posés sur ce dépôt." };
  }
  if (/FIREBASE_PRIVATE_KEY illisible/.test(msg)) {
    return { cause: 'cle_illisible', message: "❌ jeton du compte de service : la clé privée a été trouvée mais ne se lit pas (ni PEM ni DER pkcs8) — c'est bien le secret FIREBASE_PRIVATE_KEY qu'il faut reposer." };
  }
  if (/GITHUB_ENV absent/.test(msg)) {
    return { cause: 'hors_workflow', message: "❌ jeton du compte de service : ce script ne tourne que dans un workflow (GITHUB_ENV absent)." };
  }

  const reseau = codeReseau(e);
  if (reseau) {
    return {
      cause: 'reseau',
      message: "❌ jeton du compte de service : LE RÉSEAU DE CETTE MACHINE n'atteint pas oauth2.googleapis.com (" + reseau
        + "). Les secrets ne sont PAS en cause — la clé a été lue juste avant. Même défaut que les quatre écritures perdues du 27.12 (leçon 1251) : si c'est le runner de Kevin, relancer sur une machine de secours avec l'entrée « machine », et confier le réseau à pc-config.",
    };
  }

  const http = statutHttp(e);
  if (http !== null) {
    const horloge = http === 400 || http === 401;
    return {
      cause: 'oauth_refus',
      message: "❌ jeton du compte de service : Google a REFUSÉ la demande (HTTP " + http + "). Le réseau a donc répondu : regarder du côté du compte de service"
        + (horloge ? ", de ses droits, et de l'HORLOGE de la machine (un décalage fait rejeter l'assertion signée)." : " et de ses droits."),
    };
  }

  if (/jeton du compte de service illisible/.test(msg)) {
    return { cause: 'jeton_illisible', message: "❌ jeton du compte de service : Google a répondu, mais le jeton reçu est vide ou contient un retour à la ligne." };
  }

  return { cause: 'inconnue', message: "❌ jeton du compte de service indisponible, cause NON classée : relire le journal du pas précédent (la clé y dit si elle a été lue)." };
}

module.exports = { causeDuRefus, codeReseau, statutHttp, CODES_RESEAU };
