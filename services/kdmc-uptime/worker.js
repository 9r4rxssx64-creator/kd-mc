/**
 * kdmc-uptime — surveillance du domaine kd-mc.com
 *
 * POURQUOI CE WORKER EXISTE
 * -------------------------
 * Le 15/08/2026, les 7 workflows de surveillance ont été rangés dans
 * .github/workflows-desactives/ pour retirer les crons qui avaient fait
 * suspendre le compte GitHub. Personne ne les a remis ailleurs.
 * Résultat mesuré le 05/09 : dernier relevé le 14/08 à 18h52 → 22 jours
 * SANS aucun contrôle. Et même avant, la sonde ne couvrait que 13 des
 * 26 sous-domaines (arbre, cuisine, lingua, studio, shops… jamais testés).
 *
 * Sa place est ICI et pas sur GitHub : règle « jamais de tâche programmée
 * sur GitHub Actions » (fait n°10/11 de ETAT-INFRA.md). Un cron Cloudflare
 * est hors quota GitLab CI et n'expose pas le compte.
 *
 * CONTRAINTES DU COMPTE (respectées, pas devinées)
 * ------------------------------------------------
 * - Pas de Durable Object (error 1042 sur ce compte, leçons #132/#133), pas de
 *   KV à id placeholder (ça casse `wrangler deploy`). L'état vit dans le KV
 *   ACCOUNTS déjà provisionné du compte (même namespace que le routeur, Outlook,
 *   Monaco — id réel dans wrangler.toml), préfixe `upt:`. Repli Cache API si le
 *   binding manque. Pourquoi pas le Cache API seul (relecture 05/09) : il est
 *   PAR DATACENTER → un passage lancé depuis un autre lieu ne voyait pas l'état
 *   précédent, chaque panne était « nouvelle » à chaque fois → notification à
 *   chaque passage, jamais de « de retour ».
 * - Fail-open sur la notification : sans jeton le worker continue de sonder et
 *   de servir son état. Une surveillance qui tombe en panne parce qu'un secret
 *   manque ne surveille rien.
 * - Pas de cron à lui (plan gratuit : 5 par compte, tous pris) : le cron de
 *   kdmc-outlook appelle /run toutes les 2 h par Service Binding.
 *
 * ENDPOINTS
 *   GET  /         → état du dernier passage (JSON, public, sans URL internes)
 *   GET  /health   → {ok:true} (pour être soi-même surveillé)
 *   (lot E2) + santé profonde d'apex-chat-api par service binding, et battement vers un
 *   service EXTERNE (HEARTBEAT_URL) qui alerte Kevin même si tout le compte Cloudflare tombe.
 *   POST /run      → force un passage. Réservé : en-tête x-uptime-key =
 *                    sha256(UPTIME_RUN_KEY + ':uptime-run'), 1 passage / 5 min.
 *                    Public, c'était un amplificateur ×33 sur le quota gratuit
 *                    (100 000 requêtes/jour, tout le compte) + push en rafale.
 */

const RUN_MIN_INTERVAL_MS = 5 * 60 * 1000;
const LASTRUN_URL = 'https://kdmc-uptime.internal/lastrun/v1';
const KV_STATE_KEY = 'upt:state:v1';

async function sha256hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** La clé attendue sur /run : dérivée du secret, jamais le secret lui-même sur le fil. */
async function expectedRunKey(env) {
  const base = env && env.UPTIME_RUN_KEY;
  if (!base) return null;
  return sha256hex(base + ':uptime-run');
}

/* ------------------------------------------------------------------ *
 * LES CIBLES
 *
 * ⚠️ Cette liste DOIT rester le miroir exact de ROUTES dans
 *    services/kdmc-router/worker.js. C'est précisément la dérive qui a
 *    laissé 13 adresses sans surveillance pendant des mois : on ajoutait
 *    un sous-domaine au routeur, jamais à la sonde, et rien ne le disait.
 *    Le test tests/uptime-couverture.test.mjs échoue désormais si un
 *    sous-domaine du routeur manque ici. Ajouter une app = 3 endroits :
 *    wrangler.toml du routeur + ROUTES du routeur + CETTE liste.
 * ------------------------------------------------------------------ */
const SITES = [
  'kd-mc.com',
  'www.kd-mc.com',
  'cmcteams.kd-mc.com',
  'cmcteams-light.kd-mc.com',
  'departs.kd-mc.com',
  'apex-ai.kd-mc.com',
  'apex-chat.kd-mc.com',
  'dashboard.kd-mc.com',
  'sourcing.kd-mc.com',
  'coffre.kd-mc.com',
  'la-detente.kd-mc.com',
  'chez-lolo.kd-mc.com',
  'bot.kd-mc.com',
  'beatbot.kd-mc.com',
  'rotaplan.kd-mc.com',   /* offre B2B Rotaplan (page de vente) — ajoutée 15.09.2026 */
  'kit.kd-mc.com',        /* Kit IA (indépendants) — produit numérique, 16.09 */
  'croupier.kd-mc.com',   /* Devenir croupier — guide de métier */
  'carnet.kd-mc.com',     /* Mon Carnet — carnet simple + « En commun » de la famille (8.12.2026) */
  'javis.kd-mc.com',    /* Javis — app installable de Bee */
  'tor.kd-mc.com',        /* « Tor en clair » — routée le 15.09 sans être surveillée */
  'dossiers.kd-mc.com',   /* routée sans être surveillée — une adresse hors sonde tombe SANS que personne le sache (22.09) */
  'autorisations.kd-mc.com',
  'staging.kd-mc.com',    /* environnement de test (22.10), admin seul */
  'arbre.kd-mc.com',
  'lingua.kd-mc.com',
  'studio.kd-mc.com',
  'worldmonitor.kd-mc.com',
  'osint.kd-mc.com',
  'ia.kd-mc.com',
  'outils.kd-mc.com',
  'shops.kd-mc.com',
  'cuisine.kd-mc.com',
  'cocina.kd-mc.com',
  'cujina.kd-mc.com',
];

/* Workers critiques : leur /health est sondé PAR LA CI (étape « Santé des workers »
   de deploy-kdmc-uptime.yml), PAS d'ici — et c'est une contrainte, pas un choix.
   MESURÉ le 5.09 (passage n°11) : les 6 adresses `*.workers.dev` répondaient 404 en
   10-21 ms pendant que les 26 adresses du domaine répondaient normalement. 10-21 ms =
   la requête n'est jamais sortie du réseau Cloudflare : un Worker n'atteint pas une
   URL workers.dev du MÊME compte (même famille que l'erreur 1042 côté Outlook, qui a
   exigé un Service Binding). Résultat : 6 fausses pannes à chaque passage — exactement
   le genre d'alerte qu'on finit par ne plus lire.
   Le runner GitHub, lui, a un vrai réseau : c'est lui qui les sonde et qui le prouve.
   `apex-v13-backend` retiré : il n'existe pas sur le compte (workers_list du 5.09). */
/* kdmc-vente encaisse et livre : s'il tombe, un client paie et ne reçoit rien.
   C'est la panne la plus chère du domaine — surveillée comme telle. */
const WORKERS = [
  'apex-secrets-proxy',
  'kdmc-ais',
  'kdmc-live',
  'kdmc-rag',
  'apex-auth-worker',
  'kdmc-vente',
  'kdmc-social',
];

/* Ces adresses exigent une session admin : un 401/403 est la BONNE réponse,
   pas une panne. Les confondre produirait une alerte permanente que plus
   personne ne lirait — c'est comme ça qu'on cesse de lire les alertes. */
const ADMIN_GATED = new Set(['autorisations.kd-mc.com', 'beatbot.kd-mc.com', 'staging.kd-mc.com']);

const TIMEOUT_MS = 12000;
const STATE_URL = 'https://kdmc-uptime.internal/state/v1';

/* Ce que CE worker sonde : les 26 adresses du domaine — celles que Kevin ouvre
   vraiment depuis son menu. Les workers passent par la CI (voir WORKERS ci-dessus). */
function targets() {
  return SITES.map((host) => ({
    id: host,
    url: 'https://' + host + '/',
    kind: 'site',
    adminGated: ADMIN_GATED.has(host),
  }));
}

/** Sonde une cible. Ne jette jamais : une exception ici tuerait tout le passage. */
export async function probe(t) {
  const started = Date.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(t.url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctl.signal,
      // 15.10.2026 : demander la PAGE comme un navigateur. Sans `accept: text/html`, la porte du
      // domaine (« aucune consultation sans compte ») répond 401 texte aux 9 apps protégées → 9 fausses
      // pannes à chaque passage, et le battement externe aurait envoyé /fail toutes les 2 h.
      headers: { 'user-agent': 'kdmc-uptime/1.0 (+https://kd-mc.com)', accept: 'text/html,application/xhtml+xml' },
      cf: { cacheTtl: 0, cacheEverything: false },
    });
    const ms = Date.now() - started;
    const code = res.status;
    try { if (res.body) await res.body.cancel(); } catch (_) { /* rien */ }
    // 401/403 sur une page admin = verrou qui fonctionne, donc en bonne santé.
    // 429 sur un worker = il est VIVANT et se protège (apex-v13-backend limite par IP
    // avant /health) : ce n'est pas une panne.
    // 401/403 marqué `x-kdmc-porte` = la porte du ROUTEUR qui demande un compte : le domaine répond,
    // le verrou marche. Un 401 SANS cette marque (l'app elle-même qui casse) reste une panne.
    const porte = (code === 401 || code === 403) && !!(res.headers && res.headers.get && res.headers.get('x-kdmc-porte'));
    const ok = code < 400 || porte || (t.adminGated && (code === 401 || code === 403)) || (t.kind === 'worker' && code === 429);
    return { id: t.id, url: t.url, kind: t.kind, code: String(code), ms, ok };
  } catch (e) {
    const ms = Date.now() - started;
    const aborted = e && (e.name === 'AbortError' || /abort/i.test(String(e && e.message)));
    return {
      id: t.id,
      url: t.url,
      kind: t.kind,
      code: aborted ? 'timeout' : 'erreur',
      ms,
      ok: false,
      // Cause EXACTE conservée (règle « toujours détailler les erreurs »).
      detail: String((e && e.message) || e).slice(0, 200),
    };
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ *
 * APEX CHAT : la santé PROFONDE de l'API (lot E2, audit A5 F6, 15.10.2026)
 *
 * Avant : seule la PAGE apex-chat.kd-mc.com était sondée (servie par le routeur) — l'API, D1 et
 * les Durable Objects pouvaient être en panne sans que rien ne le dise. Une URL *.workers.dev du
 * même compte n'est pas joignable d'ici (voir WORKERS) : on passe par un SERVICE BINDING
 * (APEX_CHAT_API → apex-chat-api, voie supportée, comme Outlook → uptime). /api/health vérifie
 * D1 + Durable Object et dit si la sauvegarde a plus de 30 h (26 h jusqu'au 22.12.2026, trop court : voir api-worker.js) : « stale » compte comme une panne
 * (une sauvegarde qui ne se fait plus est une panne silencieuse). Sans le binding : non sondé.
 * ------------------------------------------------------------------ */
export const APEX_API_ID = 'apex-chat-api (santé D1 + DO + sauvegarde)';
/* 17.10.2026 (Kevin, capture Healthchecks : « Apex Chat DOWN » 16.10 18:00 → UP 20:00, sans cause écrite) : un seul raté
 * de quelques secondes valait 2 h d'alerte (un passage toutes les 2 h), et l'alerte ne disait pas POURQUOI. Mesuré après coup :
 * aucun déploiement, aucun incident Cloudflare D1/DO, sauvegarde du jour faite — cause introuvable faute de trace.
 * Maintenant : (1) un DEUXIÈME essai quelques secondes plus tard avant de déclarer la panne (une vraie panne échoue deux fois) ;
 * (2) la cause (d1:ko, do:ko, backup:stale, timeout, code HTTP) part dans le battement externe ; (3) journal des pannes en KV. */
export const APEX_REESSAI_MS = 4000;
async function probeApexApiUneFois(env) {
  const started = Date.now();
  const t = { id: APEX_API_ID, url: 'service:apex-chat-api/api/health', kind: 'service' };
  try {
    const res = await Promise.race([
      env.APEX_CHAT_API.fetch('https://apex-chat-api/api/health'),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), TIMEOUT_MS)),
    ]);
    const body = await res.json().catch(() => null);
    const checks = (body && body.checks) || {};
    const ko = Object.entries(checks).filter(([k, v]) => v === 'ko' || (k === 'backup' && v === 'stale')).map(([k, v]) => k + ':' + v);
    const ok = res.status === 200 && !!body && body.ok === true && ko.length === 0;
    const r = { ...t, code: String(res.status), ms: Date.now() - started, ok };
    if (!ok) r.detail = ko.length ? ko.join(' ') : 'réponse inattendue';
    return r;
  } catch (e) {
    return { ...t, code: /timeout/.test(String(e && e.message)) ? 'timeout' : 'erreur', ms: Date.now() - started, ok: false, detail: String((e && e.message) || e).slice(0, 200) };
  }
}
export async function probeApexApi(env) {
  const r1 = await probeApexApiUneFois(env);
  if (r1.ok) return r1;
  const attente = Number.isFinite(Number(env && env.APEX_REESSAI_MS)) ? Number(env.APEX_REESSAI_MS) : APEX_REESSAI_MS;
  if (attente > 0) await new Promise((res) => setTimeout(res, attente));
  const r2 = await probeApexApiUneFois(env);
  const premier = `${r1.code}${r1.detail ? ' ' + r1.detail : ''}`.slice(0, 120);
  return r2.ok ? { ...r2, reessai: true, premier } : { ...r2, premier };
}

/* ------------------------------------------------------------------ *
 * BATTEMENT HORS CLOUDFLARE (lot E2, audit A5 F6)
 *
 * Toutes les alertes passaient par apex-push-worker, sur le MÊME compte Cloudflare : le jour où
 * le compte dépasse son quota (erreur 1027, vécu le 27.09) ou tombe, la sonde, le push et l'app
 * se taisent ENSEMBLE — et le silence ressemble à « tout va bien ».
 * Parade gratuite, sans cron GitHub : un « interrupteur de l'homme mort » externe (ex.
 * healthchecks.io, offre gratuite). À chaque passage (toutes les 2 h), on l'appelle :
 *   - tout va bien → HEARTBEAT_URL ;   - une panne → HEARTBEAT_URL + '/fail' (alerte immédiate) ;
 *   - plus rien (Cloudflare en panne, quota épuisé, cron mort) → le service externe ne reçoit plus
 *     rien et PRÉVIENT KEVIN PAR E-MAIL après le délai de grâce. Aucune dépendance au compte.
 * Le corps n'envoie que des nombres et des noms d'adresses publiques, jamais un secret.
 * ------------------------------------------------------------------ */
/** « id (code cause) » pour chaque cible en panne : une alerte qui dit POURQUOI (jamais un secret : codes et noms de contrôles). */
export function causes(state) {
  const parId = new Map((state.results || []).map((r) => [r.id, r]));
  return (state.down || []).map((id) => {
    const r = parId.get(id);
    const c = r ? [r.code, r.detail].filter(Boolean).join(' ').slice(0, 100) : '';
    return c ? `${id} (${c})` : id;
  });
}
export const JOURNAL_MAX = 30;

export async function battement(env, state) {
  const url = env && env.HEARTBEAT_URL;
  if (!url) return { envoye: false, pourquoi: 'HEARTBEAT_URL non configuré' };
  const panne = state.down.length > 0;
  try {
    const r = await fetch(url.replace(/\/+$/, '') + (panne ? '/fail' : ''), {
      method: 'POST',
      headers: { 'content-type': 'text/plain; charset=utf-8' },
      body: `${state.ok}/${state.total} cibles en bonne santé` + (panne ? ` — en panne : ${causes(state).join(', ')}` : ''),
    });
    return { envoye: r.ok, code: r.status, panne };
  } catch (e) {
    return { envoye: false, pourquoi: String((e && e.message) || e).slice(0, 120), panne };
  }
}

async function readState(env) {
  try {
    if (env && env.ACCOUNTS) {
      const s = await env.ACCOUNTS.get(KV_STATE_KEY, 'json');
      if (s) return s;
    }
  } catch (_) { /* KV indisponible → repli cache */ }
  try {
    const hit = await caches.default.match(STATE_URL);
    if (!hit) return null;
    return await hit.json();
  } catch (_) {
    return null;
  }
}

async function writeState(env, state) {
  try {
    if (env && env.ACCOUNTS) await env.ACCOUNTS.put(KV_STATE_KEY, JSON.stringify(state));
  } catch (_) { /* best-effort */ }
  try {
    await caches.default.put(
      STATE_URL,
      new Response(JSON.stringify(state), {
        headers: {
          'content-type': 'application/json',
          'cache-control': 'max-age=86400',
        },
      }),
    );
  } catch (_) {
    /* best-effort : perdre l'état ne doit pas faire échouer le passage */
  }
}

/**
 * Notifie l'iPhone via apex-push-worker. Best-effort et silencieux :
 * pas de jeton → on ne notifie pas, mais on continue de sonder.
 */
export async function notify(env, title, body) {
  const url = env && env.KDMC_PUSH_URL;
  const token = env && env.KDMC_PUSH_TOKEN;
  // 15.10.2026 : par le Service Binding APEX_PUSH en priorité. Mesuré (run kd-mc 38750076367) : la
  // sonde, qui ne vit que sur *.workers.dev, recevait « 404 error code: 1042 » en appelant
  // apex-push-worker par son URL workers.dev (même compte) → aucune notification ne partait.
  const lien = env && env.APEX_PUSH && typeof env.APEX_PUSH.fetch === 'function' ? env.APEX_PUSH : null;
  if ((!url && !lien) || !token) return { sent: false, why: 'push non configuré' };
  try {
    // /send-all + {payload:{…}} : c'est le contrat réel d'apex-push-worker (le routeur fait
    // pareil, kdmc-router/worker.js). Relecture 05/09 : /send + {title, body} répondait
    // 400 « no_userIds » → aucune notification n'était jamais partie.
    const cible = lien ? 'https://apex-push-worker/send-all' : url.replace(/\/+$/, '') + '/send-all';
    const r = await (lien ? lien.fetch.bind(lien) : fetch)(cible, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + token,
      },
      body: JSON.stringify({ payload: { title, body, tag: 'kdmc-uptime', url: 'https://kdmc-uptime.9r4rxssx64.workers.dev/' } }),
    });
    const out = { sent: r.ok, code: r.status };
    if (!r.ok) out.why = (await r.text().catch(() => '')).slice(0, 120);
    return out;
  } catch (e) {
    return { sent: false, why: String((e && e.message) || e).slice(0, 120) };
  }
}

export async function runPass(env) {
  const list = targets();
  const results = [];
  // Par paquets de 6 = la limite de connexions simultanées d'un worker : au-delà,
  // la 7e attend en file pendant que son chrono de 12 s court déjà → faux « timeout ».
  for (let i = 0; i < list.length; i += 6) {
    const chunk = list.slice(i, i + 6);
    results.push(...(await Promise.all(chunk.map(probe))));
  }
  if (env && env.APEX_CHAT_API && typeof env.APEX_CHAT_API.fetch === 'function') results.push(await probeApexApi(env));

  const prev = await readState(env);
  const prevDown = new Set((prev && prev.down) || []);
  const down = results.filter((r) => !r.ok).map((r) => r.id);
  const nowDown = new Set(down);

  const tombees = down.filter((id) => !prevDown.has(id));
  const revenues = [...prevDown].filter((id) => !nowDown.has(id));

  const ts = new Date().toISOString();
  const parId = new Map(results.map((r) => [r.id, r]));
  const journal = [
    ...tombees.map((id) => ({ ts, id, etat: 'panne', cause: [parId.get(id).code, parId.get(id).detail].filter(Boolean).join(' ').slice(0, 120) })),
    ...revenues.map((id) => ({ ts, id, etat: 'retour' })),
    ...results.filter((r) => r.reessai).map((r) => ({ ts, id: r.id, etat: 'raté rattrapé', cause: r.premier })),
    ...(((prev && prev.journal) || [])),
  ].slice(0, JOURNAL_MAX);
  const state = {
    ts,
    total: results.length,
    ok: results.filter((r) => r.ok).length,
    down,
    results,
    journal,
  };
  await writeState(env, state);

  let push = { sent: false, why: 'rien à signaler' };
  if (tombees.length) {
    const lignes = results
      .filter((r) => tombees.includes(r.id))
      .map((r) => `${r.id} → ${r.code}`)
      .join('\n');
    push = await notify(
      env,
      `⚠️ ${tombees.length} adresse(s) ne répondent plus`,
      lignes,
    );
  } else if (revenues.length) {
    push = await notify(env, `✅ ${revenues.length} adresse(s) de nouveau en ligne`, revenues.join('\n'));
  }

  const hors = await battement(env, state);
  return { ...state, tombees, revenues, push, battement: hors };
}

function json(obj, status, opts) {
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  };
  // CORS ouvert seulement sur les lectures publiques (/ et /health), jamais sur /run.
  if (opts && opts.cors) headers['access-control-allow-origin'] = '*';
  return new Response(JSON.stringify(obj, null, 2), { status: status || 200, headers });
}

/** Vue publique de l'état : ni URL internes (recensement), ni détails d'erreur longs. */
function publicView(state) {
  return {
    ...state,
    results: (state.results || []).map(({ url, detail, ...r }) => (detail ? { ...r, detail: String(detail).slice(0, 80) } : r)),
  };
}

/** Anti-rafale : au plus un passage toutes les 5 min (best-effort, Cache API par lieu). */
async function tooSoon() {
  try {
    const hit = await caches.default.match(LASTRUN_URL);
    if (hit && Date.now() - Number(await hit.text()) < RUN_MIN_INTERVAL_MS) return true;
    await caches.default.put(LASTRUN_URL, new Response(String(Date.now()), { headers: { 'cache-control': 'max-age=300' } }));
  } catch (_) { /* pas de cache → on laisse passer */ }
  return false;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runPass(env));
  },

  async fetch(request, env) {
    const path = new URL(request.url).pathname;

    if (path === '/health') {
      return json({ ok: true, service: 'kdmc-uptime', cibles: targets().length }, 200, { cors: true });
    }

    if (path === '/run') {
      if (request.method !== 'POST') return json({ ok: false, error: 'POST requis' }, 405);
      const expected = await expectedRunKey(env);
      if (!expected) return json({ ok: false, error: 'UPTIME_RUN_KEY non configuré sur le worker' }, 503);
      if ((request.headers.get('x-uptime-key') || '') !== expected) return json({ ok: false, error: 'non autorisé' }, 401);
      if (await tooSoon()) return json({ ok: false, error: 'trop tôt : 1 passage / 5 min' }, 429);
      return json(await runPass(env));
    }

    if (path === '/' || path === '') {
      const state = await readState(env);
      if (!state) {
        return json({
          ok: true,
          etat: 'aucun passage enregistré pour le moment',
          note: 'Le prochain passage est déclenché toutes les 2 h par le cron de kdmc-outlook.',
          cibles: targets().length,
        }, 200, { cors: true });
      }
      /* 16.10 (audit sécurité, P2-2) : sans la clé, seulement les COMPTES (combien vont bien, combien en panne) — plus la
         liste des 33 services, leurs temps de réponse ni lequel est tombé (une carte pour qui veut attaquer). Le détail :
         en-tête x-uptime-key (même clé que POST /run). Les alertes push disent déjà quel service est tombé. */
      const cle = await expectedRunKey(env);
      if (!cle || (request.headers.get('x-uptime-key') || '') !== cle) {
        return json({ ok: true, ts: state.ts, total: state.total, en_ligne: state.ok, en_panne: Array.isArray(state.down) ? state.down.length : 0 }, 200, { cors: true });
      }
      return json({ ok: true, ...publicView(state) }, 200, { cors: true });
    }

    return json({ ok: false, error: 'chemin inconnu', chemins: ['/', '/health', 'POST /run'] }, 404);
  },
};
