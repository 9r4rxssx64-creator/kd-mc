#!/usr/bin/env node
/* Vérif RÉELLE de l'AFFICHAGE de toutes les apps du domaine, sur téléphone ET ordinateur (Kevin 25.10.2026 : « Dans bcp d'apps du domaine,
 * que ce soit sur tel ou ordi, il y a pas mal d'erreurs d'affichage. Des boutons qui en cachent d'autres, manque une flèche retour, le haut
 * est caché dans l'écran, page mal positionnée… Vérifie tout partout en réel »).
 *
 * Vrai Chromium, vraies adresses *.kd-mc.com, 7 écrans (iPhone SE, iPhone 13, iPhone paysage, Android, tablette, portable, grand écran).
 * Connecté EN ADMIN si l'empreinte du code est fournie (KDMC_ADMIN_PIN_SHA256, secret CI — jamais écrite ni affichée), sinon en anonyme.
 * LECTURE SEULE : toute requête qui écrit (POST/PUT/PATCH/DELETE) est bloquée, sauf la connexion admin et les lectures de session du domaine.
 *
 * Mesures, par app et par écran (au chargement, page en haut) :
 *   cache    : bouton/lien visible dont le CENTRE est recouvert par un autre élément (le doigt touche l'autre) — « des boutons qui en cachent d'autres » ;
 *   haut     : contenu visible coupé AU-DESSUS de l'écran (top < 0) alors que la page est en haut — « le haut est caché » ;
 *   deborde  : la page est plus large que l'écran (défilement horizontal) — « page mal positionnée » ;
 *   petit    : boutons < 44 px (au doigt) — téléphones seulement ;
 *   js       : erreurs JavaScript ;
 *   ms       : temps jusqu'au chargement.
 * La « flèche retour » se juge par app (navigation interne) : listée à part pour les pages ouvertes depuis un lien (`?depuis=`), pas mesurable en aveugle.
 *
 * Dépôt public : AUCUN texte de page n'est imprimé (il peut contenir des noms) — seulement balise#id.classe des éléments en cause et des nombres.
 *   node tools/plateformes/verif-affichage-domaine.mjs [hote…]     (sans argument : les 33 adresses)
 *   SORTIE=fichier.json  → détail complet en JSON (local / artefact privé seulement).
 */
import { chromium, webkit, devices } from 'playwright';
import { writeFileSync } from 'node:fs';

export const ADRESSES = ['kd-mc.com', 'www', 'cmcteams', 'cmcteams-light', 'apex-ai', 'apex-chat', 'arbre', 'autorisations', 'beatbot', 'bot',
  'carnet', 'chez-lolo', 'cocina', 'coffre', 'croupier', 'cuisine', 'cujina', 'dashboard', 'departs', 'dossiers', 'ia', 'javis', 'kit', 'la-detente',
  'lingua', 'osint', 'outils', 'rotaplan', 'shops', 'sourcing', 'staging', 'studio', 'tor', 'worldmonitor'];
export const url = (h) => 'https://' + (h.includes('.') ? h : h + '.kd-mc.com') + '/';

export const ECRANS = [
  { nom: 'iphone-se', tel: true, ...devices['iPhone SE'] },
  { nom: 'iphone-13', tel: true, explorer: true, ...devices['iPhone 13'] },
  { nom: 'iphone-paysage', tel: true, ...devices['iPhone 13 landscape'] },
  { nom: 'android', tel: true, ...devices['Pixel 7'] },
  { nom: 'tablette', tel: true, ...devices['iPad Mini'] },
  { nom: 'portable', tel: false, explorer: true, viewport: { width: 1280, height: 720 } },
  { nom: 'grand-ecran', tel: false, viewport: { width: 1440, height: 900 } },
];

/* Exécuté DANS la page. Ne renvoie jamais de texte de page : des sélecteurs courts et des nombres. */
export function mesurer(tel) {
  const W = innerWidth, H = innerHeight;
  const court = (e) => {
    if (!e || !e.tagName) return '?';
    let s = e.tagName.toLowerCase();
    if (e.id) s += '#' + String(e.id).slice(0, 24);
    if (e.tagName === 'IFRAME') { try { s += '[' + new URL(e.src, location.href).pathname.slice(0, 30) + ']'; } catch (_) { /* adresse illisible */ } }
    const c = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
    if (c.length) s += '.' + c.map((x) => x.slice(0, 18)).join('.');
    return s;
  };
  const visible = (e) => {
    const st = getComputedStyle(e);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) return false;
    const r = e.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  };
  const cliquables = [...document.querySelectorAll('a[href], button, [role="button"], input:not([type="hidden"]), select, textarea, [onclick], summary')]
    .filter(visible);
  const caches = [], petits = [], toasts = [], parFlottant = {}, flotEx = [], aDefiler = [];
  /* 12.11 (cmcteams-pdf, pont 2125 : la barre « J'arrive » de la light et la barre du bas de CMCteams étaient comptées « cachées » alors qu'elles sont SOUS LE PLI,
     atteignables au défilement) : un contrôle recouvert par une barre FIXE ou COLLANTE de l'app est d'abord amené au centre de l'écran ; s'il n'y est plus recouvert,
     il est « à faire défiler », pas caché ; s'il l'est encore (page qui ne défile pas, dernier bouton sans marge sous la barre), il est caché. Le défilement est remis
     tel quel ensuite. Les flottants du domaine (abeille, « Vue admin », pastille, installeur) gardent la règle stricte : ils ne recouvrent jamais rien (Kevin 6.11). */
  const fixe = (n) => { for (let a = n; a && a !== document.body && a !== document.documentElement; a = a.parentElement) { let ps = ''; try { ps = getComputedStyle(a).position; } catch (_) { /* style illisible */ } if (ps === 'fixed' || ps === 'sticky') return true; } return false; };
  const defilable = (e) => {   /* le VISITEUR peut-il faire défiler ce contrôle ? (scrollIntoView déplacerait même un corps overflow:hidden : ce n'est pas un défilement du visiteur) */
    for (let a = e.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) { let o = ''; try { o = getComputedStyle(a).overflowY; } catch (_) { /* style illisible */ } if (/(auto|scroll)/.test(o) && a.scrollHeight > a.clientHeight + 2) return true; }
    const se = document.scrollingElement || document.documentElement; let oh = '', ob = '';
    try { oh = getComputedStyle(document.documentElement).overflowY; ob = document.body ? getComputedStyle(document.body).overflowY : ''; } catch (_) { /* style illisible */ }
    return !/(hidden|clip)/.test(oh + ' ' + ob) && se.scrollHeight > se.clientHeight + 2;
  };
  let apresDefilement = '';
  const encoreRecouvertApresDefilement = (e) => {
    apresDefilement = '';
    if (!defilable(e)) { apresDefilement = ' · le visiteur ne peut pas faire défiler ce contrôle'; return true; }
    const se = document.scrollingElement || document.documentElement; const avant = [[se, se.scrollTop, se.scrollLeft]];
    for (let a = e.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) avant.push([a, a.scrollTop, a.scrollLeft]);
    try { e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); } catch (_) { try { e.scrollIntoView(); } catch (_2) { /* pas de défilement */ } }
    const r2 = e.getBoundingClientRect(); const x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2;
    const d2 = (x2 >= 0 && y2 >= 0 && x2 < W && y2 < H) ? document.elementFromPoint(x2, y2) : null;
    /* 12.11 nuit (pont 2344, Bee v1.38) : juste après un défilement INSTANTANÉ, le cadre de Bee n'a pas encore eu ses 350 ms pour se replacer ailleurs (bee-partout.js, défilement fini → re-place) ;
       le voir « par-dessus » à cet instant n'est pas un contrôle caché. Au repos, Bee est jugé strictement (plus bas) et `tests/verify-bee-defilement.mjs` prouve son replacement. */
    const estBee = (n) => !!n && ((n.tagName === 'IFRAME' && /\/__javis\/cadre/.test(n.getAttribute('src') || '')) || !!(n.closest && n.closest('#javis-root,.bee-companion,[data-kdmc-pastille],[data-kdmc-vue]')));
    /* 17.11 (pont 2608) : mêmes 500 ms de replacement pour la languette « Vue admin » et la pastille du routeur (installer-client.js : `degager` après défilement) ; au repos ils restent jugés strictement. */
    const encore = !d2 || (d2 !== e && !e.contains(d2) && !d2.contains(e) && !estBee(d2));
    /* 12.11 soir (CMCteams iPhone : « encore caché après défilement » sans dire PAR QUI ni où le bouton s'est retrouvé) : le robot garde le nom, la position et
       le rectangle de ce qui recouvre APRÈS le défilement, et de combien la page a bougé — sans cela on ne sait pas si c'est une barre, un flottant ou une page figée. */
    apresDefilement = encore ? ' · après défilement (' + Math.round(se.scrollTop - avant[0][1]) + ' px) : bouton @' + Math.round(r2.left) + ',' + Math.round(r2.top) + ' ' + (d2 ? 'sous ' + court(d2) + '{' + (() => { try { return getComputedStyle(d2).position; } catch (_) { return '?'; } })() + ' ← ' + court(d2.parentElement) + '} @' + (() => { const q = d2.getBoundingClientRect(); return Math.round(q.left) + ',' + Math.round(q.top) + ' ' + Math.round(q.width) + 'x' + Math.round(q.height); })() : 'hors écran') : '';
    for (const [n, t, l] of avant) { n.scrollTop = t; n.scrollLeft = l; }
    return encore;
  };
  for (const e of cliquables) {
    /* 17.11 (apex-cloud 2592, apex-ai « caché 2 · petit 1 » : button#apex-version-badge 70x18 en pointer-events:none ; run 43973722309, cartes : a 51x14 dans div.leaflet-control-attribution) :
       ce qui ne reçoit AUCUN toucher ne peut être ni « recouvert » ni « trop petit pour le doigt » ; le crédit d'une carte est une mention légale posée par la bibliothèque, pas un bouton de l'app. */
    if (getComputedStyle(e).pointerEvents === 'none') continue;
    if (e.closest && e.closest('.leaflet-control-attribution, .maplibregl-ctrl-attrib')) continue;
    const r = e.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;          // hors de l'écran : pas jugé (défilement)
    /* 6.11 : un contrôle sorti de la partie visible d'une ZONE QUI DÉFILE (liste de messages, panneau à ascenseur) n'est pas recouvert : il est à faire défiler
       (cas mesuré : « 🩺 Tester Bee » sous le bas de la liste du chat de Javis, compté « caché sous le champ »). */
    let coupe = false;
    for (let a = e.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const o = getComputedStyle(a); if (!/(auto|scroll|hidden|clip)/.test(o.overflowY + ' ' + o.overflowX)) continue;
      const ra = a.getBoundingClientRect(); if (cx < ra.left || cx > ra.right || cy < ra.top || cy > ra.bottom) { coupe = true; break; }
    }
    if (coupe) continue;
    /* 7.11 (cloud-installer, pont 1929 : « je ne peux pas désigner l'élément ni l'écran sans deviner ») : les RECTANGLES (nombres seulement) du contrôle recouvert et de ce qui le recouvre */
    const rects = (a, b) => { try { const f = (n) => { const q = n.getBoundingClientRect(); return Math.round(q.left) + ',' + Math.round(q.top) + ' ' + Math.round(q.width) + 'x' + Math.round(q.height); }; return ' [@' + f(a) + ' sous @' + f(b) + ']'; } catch (_) { return ''; } };
    const dessus = document.elementFromPoint(cx, cy);
    if (dessus && dessus !== e && !e.contains(dessus) && !dessus.contains(e)) {
      /* pas un recouvrement : un libellé du même champ, un marqueur de carte sous les contrôles de la carte (normal) */
      const lab = dessus.closest && dessus.closest('label');
      const carte = e.closest && e.closest('.leaflet-marker-pane, .leaflet-tile-pane, .leaflet-overlay-pane, .maplibregl-canvas-container');
      const ephemere = dessus.closest && dessus.closest('[class*="toast"], [id*="toast"], [role="status"], [role="alert"]');
      if (lab && (lab.contains(e) || (e.id && lab.htmlFor === e.id))) { /* même champ */ }
      else if (carte) { /* marqueur / tuile de carte */ }
      /* 16.11 (apex-cloud 2540) : une fenêtre modale ouverte (aria-modal, <dialog open>) couvre VOLONTAIREMENT la page derrière elle : un contrôle hors de la fenêtre n'est pas « caché » */
      else if (dessus.closest && (() => { const md = dessus.closest('[aria-modal="true"], dialog[open]'); return md && !md.contains(e); })()) { /* sous une fenêtre modale */ }
      else if (ephemere) toasts.push(court(e));
      /* 30.10 : dire QUI recouvre (position, z-index, début du texte, parent) — « sous div » ne permettait pas de savoir quel élément du routeur ou de la page cache le bouton */
      else { let cs = {}; try { cs = getComputedStyle(dessus); } catch (_) { /* style illisible */ }
        /* 12.11 : une barre fixe de l'app (pas un flottant du domaine) qui ne recouvre plus le contrôle une fois celui-ci défilé au centre = « à faire défiler » */
        const flottantDomaine = (dessus.tagName === 'IFRAME' && /\/__javis\/cadre/.test(dessus.getAttribute('src') || '')) || (dessus.closest && dessus.closest('#javis-root,.bee-companion,[data-kdmc-pastille],[data-kdmc-vue],button[aria-label*="Installer l\'application"],button[aria-label="Activer les notifications"]'));
        apresDefilement = '';
        if (!flottantDomaine && fixe(dessus) && !encoreRecouvertApresDefilement(e)) { aDefiler.push(court(e) + ' (sous ' + court(dessus) + ' au repos)'); continue; }
        const qui = court(dessus) + '{' + (cs.position || '?') + (cs.zIndex && cs.zIndex !== 'auto' ? ' z' + cs.zIndex : '') + ' "' + String(dessus.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 18) + '" ← ' + court(dessus.parentElement) + '}';
        caches.push(court(e) + (e.id || (typeof e.className === 'string' && e.className) ? '' : ' (dans ' + court(e.parentElement) + ')') + ' ⟵ sous ' + qui + rects(e, dessus) + apresDefilement);   /* 6.11 : un bouton sans nom est situé par son parent */
        /* 6.11 (Kevin : « la pastille Javis Bee Lingua ne cache jamais rien ») : QUI, parmi les éléments flottants du domaine, recouvre le contrôle */
        const fl = (dessus.tagName === 'IFRAME' && /\/__javis\/cadre/.test(dessus.getAttribute('src') || '')) || (dessus.closest && dessus.closest('#javis-root,.bee-companion')) ? 'bee'
          : dessus.closest && dessus.closest('[data-kdmc-pastille]') ? 'portail' : dessus.closest && dessus.closest('[data-kdmc-vue]') ? 'vue-admin'
            : dessus.closest && dessus.closest('button[aria-label*="Installer l\'application"],button[aria-label="Activer les notifications"]') ? 'installeur' : 'autre';
        parFlottant[fl] = (parFlottant[fl] || 0) + 1;
        /* 7.11 (pont 1929 : « le robot n'imprime que 2-3 exemples par app, je ne peux pas désigner l'élément sans deviner ») : CHAQUE recouvrement par un flottant du domaine est gardé, avec ses positions */
        if (fl !== 'autre' && flotEx.length < 40) flotEx.push(fl + ' : ' + caches[caches.length - 1]); }
    }
    /* 12.11 (passe Servi : worldmonitor « petit 57 », tous des div.leaflet-marker-icon) : une épingle de carte n'est pas un bouton de l'app, elle suit l'échelle de la carte —
       pas comptée « < 44 px » (comme elle n'est pas comptée « cachée », plus haut) ; les commandes de la carte (zoom, couches) restent comptées. */
    const epingle = e.closest && e.closest('.leaflet-marker-pane, .leaflet-tile-pane, .leaflet-overlay-pane, .maplibregl-canvas-container, .leaflet-marker-icon');
    if (tel && !epingle && (r.width < 44 || r.height < 44) && e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA' && e.tagName !== 'SELECT') petits.push(court(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + (e.parentElement ? ' dans ' + court(e.parentElement) : ''));   /* 16.11 (pont 2504) : « petits : a » ne disait ni la taille ni l'endroit — deux branches ont cherché le mauvais lien */
  }
  /* haut coupé : un élément visible qui porte du texte ou une image, dont le haut est AU-DESSUS de l'écran alors que la page est tout en haut */
  const haut = [];
  if ((scrollY || document.scrollingElement.scrollTop) < 2) {
    for (const e of document.body ? document.body.querySelectorAll('h1, h2, header, nav, [class*="head"], [class*="top"], button, a, img') : []) {
      if (!visible(e)) continue;
      if (e.closest('.leaflet-container, .maplibregl-map') || /skip|sr-only|visually-hidden/i.test(typeof e.className === 'string' ? e.className : '')) continue;   // carte qui déborde exprès, lien « aller au contenu »
      const r = e.getBoundingClientRect();
      if (r.top < -4 && r.bottom > 0 && r.left < W && r.right > 0) haut.push(court(e) + ' (' + Math.round(r.top) + ' px)');
    }
  }
  /* encoche iPhone : la page s'étend SOUS la barre d'état (viewport-fit=cover) mais aucune règle ne la décale (safe-area-inset-top) →
     sur l'iPhone, en app installée, le haut passe sous l'heure et la batterie. Chromium ne simule pas l'encoche : on lit la règle. */
  const vp = (document.querySelector('meta[name="viewport"]') || {}).content || '';
  let safe = /safe-area-inset-top/.test(document.documentElement.outerHTML.slice(0, 200000));
  if (!safe) { for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) { if (/safe-area-inset-top/.test(r.cssText)) { safe = true; break; } } } catch (_) { /* feuille d'un autre domaine */ } if (safe) break; } }
  const encoche = /viewport-fit\s*=\s*cover/.test(vp) && !safe;
  /* largeur VRAIE de l'écran, en px CSS : un mobile qui « avale » une page trop large se dézoome (innerWidth grossit, l'échelle baisse) ;
     largeur visible × échelle = la fenêtre d'origine, en portrait comme en paysage (25.10 : screen.width donnait un faux « +360 px » en paysage). */
  const vv = window.visualViewport;
  const LARG_ECRAN = vv ? Math.round(vv.width * vv.scale) : W;
  const largeur = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
  return {
    titre: !!document.title,
    cache: caches.length, cacheEx: caches.slice(0, 4), parFlottant, flotEx, toast: toasts.length, aDefiler: aDefiler.length, aDefilerEx: aDefiler.slice(0, 4),
    haut: haut.length, hautEx: haut.slice(0, 3),
    /* sur téléphone, Chrome/Safari ÉLARGISSENT la page pour faire tenir un contenu trop large (innerWidth grossit, la page se dézoome) :
       on compare donc à la largeur de l'ÉCRAN, pas à innerWidth. */
    deborde: largeur > LARG_ECRAN + 2 ? largeur - LARG_ECRAN : 0,
    /* 8.11 (La Détente iPhone SE : « déborde +63px » sans nom, introuvable en local) : QUI dépasse — les éléments les plus HAUTS dans l'arbre dont le bord droit
       sort de l'écran, hors éléments fixes et hors listes qui défilent d'elles-mêmes (overflow-x auto/scroll/hidden sur un parent) */
    debordeEx: largeur > LARG_ECRAN + 2 ? (() => {
      const out = [];
      const coupe = (e) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true; } return false; };
      for (const e of document.body ? document.body.querySelectorAll('*') : []) {
        if (out.length >= 4) break;
        const r = e.getBoundingClientRect(); if (!(r.width > 0) || r.right <= LARG_ECRAN + 2) continue;
        const cs = getComputedStyle(e); if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (coupe(e)) continue;
        if (out.some((o) => o.el.contains(e))) continue;   /* le parent déjà nommé suffit */
        out.push({ el: e, t: court(e) + ' (' + Math.round(r.left) + '→' + Math.round(r.right) + ' px)' });
      }
      /* 17.11 (bilan n°2, pont 2608 : « deborde +3 » sur la light et departs à l'iPhone SE, AUCUN élément nommé) : un texte qui sort de sa boîte (nowrap, mot long) élargit la page
         alors que la boîte elle-même reste dans l'écran ; aucun bord droit ne dépasse, donc la liste ci-dessus est vide. On cherche alors par élimination : le premier élément qui,
         masqué, fait redescendre la largeur de la page — il est nommé avec la taille de son texte (scrollWidth) */
      if (!out.length) {
        const lg = () => Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
        const cands = [...(document.body ? document.body.querySelectorAll('*') : [])].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).position !== 'fixed').slice(0, 300);
        for (const e of cands) {
          if (out.length >= 2) break;
          const d = e.style.display; e.style.display = 'none'; const l2 = lg(); e.style.display = d;
          if (l2 < largeur) out.push({ el: e, t: court(e) + ' (texte ' + e.scrollWidth + ' px dans une boîte de ' + e.clientWidth + ' px)' });
        }
      }
      return out.map((o) => o.t);
    })() : [],
    encoche,
    petit: petits.length, petitEx: petits.slice(0, 3),
    cliquables: cliquables.length,
  };
}

/* EXPLORATION (Kevin 25.10 : « va plus loin, réel aussi test ») : un niveau plus loin dans chaque app. Exécuté DANS la page :
   les candidats = onglets, barres de navigation, menus (jamais un bouton qui envoie/supprime/achète : filtré par son libellé). */
/* 17.11.2026 (cloud-poste-recherche, pont 2578 : tor « 6 boutons sans réaction » alors que ses onglets marchent) : changer d'onglet en basculant
   une classe (class="hide" passe d'une vue à l'autre, aria-selected true/false) garde la MÊME longueur de HTML et le même nombre d'éléments.
   On ajoute une empreinte du TEXTE VISIBLE (innerText ignore ce qui est caché) : une vue qui change se voit. Garde : tests/verify-affichage-cloud-poste.mjs. */
export function empreintePage() {
  const t = (document.body && document.body.innerText) || '';
  let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return location.href + '|' + document.body.innerHTML.length + '|' + document.querySelectorAll('*').length + '|' + t.length + ':' + h;
}
/* Nom d'un bouton pour le journal public : balise, id, 2 premières classes, position — JAMAIS son texte (une liste peut porter des noms de personnes). */
export function nomSansTexte(e) {
  const r = e.getBoundingClientRect(), cl = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
  return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cl.length ? '.' + cl.join('.') : '') + ' @' + Math.round(r.left) + ',' + Math.round(r.top);
}
/* 17.11 (apex-ai « 8 boutons sans réaction » : 4 lignes « toucher impossible : n°2 (locator.click: Timeout 4000ms exceeded.) » ne disaient NI le bouton NI pourquoi) :
   la raison est dans les lignes d'appel de Playwright (« element is not visible », « <div id="x"> intercepts pointer events », « element is not stable »…). */
export function raisonToucher(message) {
  const lignes = String(message || '').split('\n').map((l) => l.trim());
  const inter = lignes.find((l) => /intercepts pointer events/.test(l));
  if (inter) { const m = inter.match(/<([a-z0-9-]+)([^>]*)>/i); const id = m && /\bid="([^"]+)"/.exec(m[2]); const cl = m && /\bclass="([^"\s]+)/.exec(m[2]); return 'recouvert par ' + (m ? m[1] + (id ? '#' + id[1] : '') + (cl ? '.' + cl[1] : '') : 'un autre élément'); }
  if (lignes.some((l) => /element is not visible/.test(l))) return 'invisible';
  if (lignes.some((l) => /element is not stable/.test(l))) return 'bouge sans cesse';
  if (lignes.some((l) => /element is not enabled/.test(l))) return 'désactivé';
  if (lignes.some((l) => /outside of the viewport/.test(l))) return 'hors de l\'écran';
  return lignes[0].replace(/\d{6,}/g, '…').slice(0, 60);
}
/* 17.11 : referme la fenêtre modale (aria-modal) qu'un toucher vient d'ouvrir : bouton « Fermer / × », sinon Échap. Rend true si elle en a fermé une. */
export function fermerFenetreOuverte() {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const m = [...document.querySelectorAll('[aria-modal="true"], dialog[open]')].find(vis);
  if (!m) return false;
  const b = [...m.querySelectorAll('button, [role="button"]')].find((x) => /^(×|✕|✖|x|fermer|close|annuler)$/i.test((x.textContent || '').trim()) || /ferm|close|annul/i.test(x.getAttribute('aria-label') || ''));
  if (b) b.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return true;
}
export function candidatsNavigation() {
  const DANGER = /supprim|effac|envoy|valid|achet|pay|commander|déconnex|deconnex|logout|quitter|réinit|reinit|publier|signer|accepter|refuser|bloquer|bannir/i;
  const vis = (e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 8 && r.height > 8 && st.visibility !== 'hidden' && st.display !== 'none' && r.top < innerHeight && r.bottom > 0; };
  const sel = 'nav a, nav button, [role="tab"], [role="tablist"] > *, .tabs > *, .tab, .tabbar > *, .nav > *, .onglets > *, footer button, header button, [data-tab], [data-onglet], [data-va]';
  const vus = new Set(), out = [];
  /* pas de barre d'onglets : on prend les tuiles / boutons du contenu (portail, tableaux de bord) */
  const repli = 'main a[href], main button, .grid a, .grid button, a.tile, .tile, .tuile, a.card, [class*="card"] a, section button';
  const liste = [...document.querySelectorAll(sel)];
  if (!liste.some(vis)) liste.push(...document.querySelectorAll(repli));
  for (const e of liste) {
    if (vus.has(e) || !vis(e)) continue; vus.add(e);
    const lib = ((e.getAttribute('aria-label') || '') + ' ' + (e.textContent || '')).trim();
    if (DANGER.test(lib)) continue;
    /* l'onglet DÉJÀ ouvert ne change rien quand on le touche : ce n'est pas un bouton mort */
    if (e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-current') || /(^|\s)(active|actif|on|sel|selected|courant)(\s|$)/.test(typeof e.className === 'string' ? e.className : '')) continue;
    if (e.tagName === 'A' && e.href && new URL(e.href, location.href).host !== location.host) continue;   // on reste dans l'app
    e.setAttribute('data-kdmc-explo', String(out.length));
    out.push(out.length);
    if (out.length >= 6) break;
  }
  return out.length;
}
/* 17.11 (bilan n°2, pont 2608 : « pas de retour après button#passBtn » sur la light et departs) : un bouton qui envoie vers une AUTRE app du domaine
   (la passerelle « 🔗 CMCteams » ⇄ « 🔗 light ») ne laisse pas une page de CETTE app sans retour : l'autre app est mesurée pour elle-même, à son adresse.
   `avant` / `apres` = les empreintes de empreintePage() (l'adresse complète est leur 1er champ). */
export function quitteLHote(avant, apres) {
  try { return new URL(String(avant).split('|')[0]).host !== new URL(String(apres).split('|')[0]).host; } catch (_) { return false; }
}
export function aUnRetour() {
  const RET = /^\s*(←|‹|⟵|◀|<|✕|×|✖)|retour|revenir|fermer|back|close/i;
  return [...document.querySelectorAll('a, button, [role="button"]')].some((e) => {
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.top > innerHeight || r.bottom < 0) return false;
    return RET.test((e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('title') || '') + ' ' + (e.textContent || '').trim().slice(0, 20));
  });
}

export async function connecterAdmin(page, hash) {
  await page.goto('https://kd-mc.com/sw.js', { waitUntil: 'domcontentloaded', timeout: 60000 });
  return page.evaluate(async (h) => {
    const x = await fetch('/__admin/login', { method: 'POST', credentials: 'include', cache: 'no-store', headers: { 'content-type': 'application/json', 'x-kdmc-verif': '1' }, body: JSON.stringify({ hash: h }) });
    const j = await x.json().catch(() => ({}));
    try { if (j.token) localStorage.setItem('kdmc_sso_token', j.token); } catch (_) { /* stockage interdit */ }
    return { st: x.status, ok: !!j.ok };
  }, hash);
}

/* Lecture seule : on laisse passer les lectures, la connexion admin et les échanges de session du domaine ; tout le reste qui écrit est bloqué. */
const ECRITURE_PERMISE = /\/__admin\/login$|\/__sso\/(whoami|pass|refresh|session)/;
/* 17.11 (apex-cloud 2573 / 2618, pont-check) : une CONNEXION d'app est un POST qui ne fait qu'ouvrir une session pour le robot déjà admin du domaine
   (Apex Chat : POST <API>/api/auth/sso-from-kdmc, sans lui rien ne s'affiche en Chromium, le robot tombe sur la porte). Un robot la déclare EXPRÈS
   (`connexions` = liste d'adresses EXACTES) ; tout autre POST de l'app (ex. /api/keys/device qui poserait un « appareil » sur le compte admin de Kevin,
   /api/users/me) reste bloqué. Sans la liste, rien ne change : les autres robots restent en lecture seule stricte. Pure, testable. */
export function ecriturePermise(methode, url, connexions = []) {
  const m = String(methode || '').toUpperCase();
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return true;
  const u = String(url || '');
  if (ECRITURE_PERMISE.test(u)) return true;
  return m === 'POST' && connexions.some((c) => (c instanceof RegExp ? c.test(u) : c === u));
}
/* 18.11 (cloud-poste-recherche 2620 / 2663, worldmonitor : les 4 appels à la NASA « not allowed by Access-Control-Allow-Origin » dans le SEUL Safari du robot,
   alors que le service répond `Access-Control-Allow-Origin: *`) : pour trancher entre « le service refuse le robot » et « le filtre du robot casse la requête
   dans WebKit », un hôte peut être sorti du filtre le temps d'un essai (`SANS_FILTRE`, hôtes séparés par des espaces). Vide par défaut : rien ne change. */
export const sansFiltre = () => String(process.env.SANS_FILTRE || '').split(/[\s,]+/).map((h) => h.trim().toLowerCase()).filter(Boolean);
export async function lectureSeule(ctx, { connexions = [] } = {}) {
  const libres = sansFiltre();
  await ctx.route(libres.length ? (u) => !libres.includes(String(u.hostname || '').toLowerCase()) : '**/*', (r) => {
    const q = r.request();
    if (ecriturePermise(q.method(), q.url(), connexions)) return r.continue();
    /* 29.10.2026 : sans en-têtes CORS, cette fausse réponse faisait « refuser » par WebKit tout POST vers une autre origine (« due to access control checks »)
       → de fausses erreurs JS (146 sur apex-ai, pont 1356) que le robot fabriquait lui-même. */
    const origine = q.headers().origin || '*';
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': origine, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS' }, body: '{"ok":true,"lecture_seule":true}' });
  });
}

export async function verifier({ hotes = ADRESSES, ecrans = ECRANS, hash = '', journal = console.log } = {}) {
  const b = await chromium.launch({ headless: true });
  /* WEBKIT=1 (CI) : les écrans d'iPhone / iPad passent par le moteur de Safari, comme sur l'appareil de Kevin. */
  const bw = process.env.WEBKIT === '1' ? await webkit.launch({ headless: true }).catch(() => null) : null;
  const res = [];
  try {
    for (const ec of ecrans) {
      const { nom, tel, explorer, ...opts } = ec;
      const moteur = bw && /iphone|tablette/.test(nom) ? bw : b;
      delete opts.defaultBrowserType;
      /* 16.11 (run 43965271962, 33 adresses : « page.goto: Page crashed » sur 20 apps, toutes les pages d'un écran WebKit perdues après le 1er plantage) :
         un navigateur qui plante n'est pas un défaut des pages. `ouvrir()` (re)fait un contexte neuf et la connexion admin ; on l'appelle au début de l'écran,
         avant une adresse si la page est morte, et une fois pour rejouer l'adresse qui a planté (même règle que le robot Servi, PR 5688). */
      let ctx = null, page = null, admin = false;
      const ouvrir = async () => {
        if (ctx) await ctx.close().catch(() => undefined);
        /* 17.11 (cloud-poste-recherche 2597, dossiers « a.btn 104x17 ») : sur WebKit, dès qu'un service worker contrôle la page, les requêtes filtrées par lectureSeule()
           sont annulées (« Load request cancelled ») et la feuille de style ne charge plus — dans le robot seulement. Sur les écrans WebKit, le robot bloque donc le service worker
           (Playwright : le filtrage des requêtes et les service workers ne vont pas ensemble). Le service worker lui-même est testé ailleurs (gardes hors ligne de chaque app). */
        ctx = await moteur.newContext({ ...opts, ...(moteur === bw ? { serviceWorkers: 'block' } : {}) });
        await ctx.addInitScript(fermerFeuilleToujours);
        await lectureSeule(ctx);
        page = await ctx.newPage();
        admin = false;
        if (hash) { const c = await connecterAdmin(page, hash).catch(() => ({ ok: false })); admin = c.ok; }
      };
      await ouvrir();
      if (hash) { journal(`=== ${nom} [${moteur === bw ? 'webkit' : 'chromium'}] (${opts.viewport.width}×${opts.viewport.height}) — connexion admin : ${admin ? 'oui' : 'NON'}`); }
      else journal(`=== ${nom} [${moteur === bw ? 'webkit' : 'chromium'}] (${opts.viewport.width}×${opts.viewport.height}) — anonyme`);
      for (const h of hotes) {
        if (!(await page.evaluate(() => 1).catch(() => 0))) { await ouvrir(); journal(`   ↻ ${nom} : navigateur relancé avant ${h} (page morte)`); }
        const js = [];
        const onErr = (e) => js.push(String(e && e.message).replace(/["'«][^"'»]{12,}["'»]/g, '"…"').replace(/\S+@\S+/g, '…@…').replace(/\d{6,}/g, '…').slice(0, 70));
        /* 29.10.2026 (pont 1356 : « refus CORS » vers apex-depot-relais, 146 erreurs, que le relais ne reproduit pas au curl) : noter POURQUOI (échec réseau ou réponse ≥ 400, ACAO présent ou non) — hôtes seulement, jamais de chemin ni de texte. */
        const reseau = [];
        const hote = (u) => { try { return new URL(u).host.slice(0, 40); } catch { return '?'; } };
        /* CONTRE-MESURE : quand le navigateur dit « refusé par le contrôle d'accès », le robot redemande la même adresse HORS du navigateur, depuis la même machine,
           avec la même origine, et note ce que le service répond vraiment (code, en-tête d'autorisation). Une fois par hôte. */
        const contre = new Set();
        const onFail = (q) => {
          const txt = String((q.failure() || {}).errorText || '?'), h = hote(q.url());
          if (reseau.length < 3) reseau.push('échec ' + h + ' ' + txt.slice(0, 60));
          if (/access.control/i.test(txt) && !contre.has(h) && contre.size < 2) {
            contre.add(h);
            let origine = ''; try { origine = new URL(page.url()).origin; } catch { origine = ''; }
            page.context().request.get(q.url(), { headers: { origin: origine }, timeout: 15000, maxRedirects: 5 })
              .then((r) => { reseau.push('contre-mesure ' + h + ' hors navigateur : HTTP ' + r.status() + ' acao=' + (r.headers()['access-control-allow-origin'] || 'absent') + ' adresse finale ' + hote(r.url())); })
              .catch((e) => { reseau.push('contre-mesure ' + h + ' hors navigateur : échec ' + String(e && e.message || e).split('\n')[0].slice(0, 70)); });
          }
        };
        const onRep = (r) => { if (reseau.length < 3 && r.status() >= 400) reseau.push(r.status() + ' ' + hote(r.url()) + ' acao=' + (r.headers()['access-control-allow-origin'] ? 'oui' : 'non')); };
        const brancher = () => { page.on('pageerror', onErr); page.on('requestfailed', onFail); page.on('response', onRep); };
        const debrancher = () => { page.off('pageerror', onErr); page.off('requestfailed', onFail); page.off('response', onRep); };
        /* 17.11 (apex-cloud 2592, run 43973722309 : « autorisations · js 1 · …/arbre/c », « arbre · …/apex-chat-api…/force-update-ts ») : sur WebKit, quitter une page annule ses
           requêtes en cours et chaque annulation devient une « erreur » (« … due to access control checks », « sw.js load failed ») comptée sur l'adresse SUIVANTE.
           On vide la page AVANT d'écouter : les annulations de l'adresse précédente tombent dans le vide. */
        await page.goto('about:blank').catch(() => {}); await page.waitForTimeout(400);
        brancher();
        const t0 = Date.now(); let st = 0, m = null, err = '';
        for (let essai = 0; essai < 2; essai++) {
        try {
          err = '';
          const rep = await page.goto(url(h), { waitUntil: 'load', timeout: 30000 });
          st = rep ? rep.status() : 0;
          await page.waitForTimeout(4500);                               // laisser les apps dessiner ET Bee se ranger (il se replace à 1,2 s puis 3,5 s)
          /* 16.11 (apex-cloud 2540 : « a#kdmc-portal-link sous div#splash ») : un écran de démarrage encore affiché n'est pas la page — on l'attend, 6 s au plus */
          await page.waitForFunction(ecranDemarrageParti, null, { timeout: 6000 }).catch(() => false);
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.evaluate(fermerFeuilleInstalleur).catch(() => false); await page.waitForTimeout(300);
          for (let k = 0; k < 3 && await page.evaluate(fermerAccueil).catch(() => ''); k++) await page.waitForTimeout(500);   /* jusqu'à 3 : bienvenue PUIS bannière de consentement (run 43782748507 : 47 « sous div#cmc-cookie-banner ») */
          m = await page.evaluate(mesurer, tel);
        } catch (e) { err = String(e && e.message).split('\n')[0].slice(0, 90); }
        if (!err || essai || !estPlantage(err)) break;
        journal(`   ↻ ${h} · ${nom} : navigateur planté (${err.slice(0, 40)}), relancé, adresse rejouée une fois`);
        debrancher(); await ouvrir(); brancher(); js.length = 0; reseau.length = 0;
        }
        debrancher();
        /* un niveau plus loin (écrans « explorer ») : toucher chaque onglet/menu, remesurer, noter s'il a réagi et si un retour existe */
        let explo = null;
        if (m && ec.explorer) {
          explo = { touches: 0, morts: 0, sansRetour: 0, cache: 0, haut: 0, deborde: 0, js: 0, ex: [] };
          const n = await page.evaluate(candidatsNavigation).catch(() => 0);
          for (let k = 0; k < n; k++) {
            try {
              const avant = await page.evaluate(empreintePage);
              const cible = page.locator('[data-kdmc-explo="' + k + '"]').first();
              if (!(await cible.count())) continue;
              const nomCible = await cible.evaluate(nomSansTexte).catch(() => '');   /* 17.11 (apex-cloud 2592) : « n°2 » ne dit pas QUEL bouton ; on le nomme, sans son texte (jamais un nom de personne au journal public) */
              const jsAvant = js.length;
              /* 17.11 (studio « sans réaction : button.bigbtn » = « Choisir une photo » / « Prendre une photo ») : ouvrir le choix d'un fichier ou une boîte du navigateur EST une réaction,
                 même si la page ne change pas. On l'écoute le temps du toucher (la boîte est refermée, aucun fichier n'est envoyé). */
              let hors = false; const surFichier = () => { hors = true; }, surBoite = (d) => { hors = true; d.dismiss().catch(() => undefined); };
              page.on('filechooser', surFichier); page.on('dialog', surBoite);
              try { await cible.click({ timeout: 4000, trial: false }); await page.waitForTimeout(1200); } finally { page.off('filechooser', surFichier); page.off('dialog', surBoite); }
              explo.touches++;
              const apres = await page.evaluate(empreintePage);
              if (apres === avant && !hors) { explo.morts++; const dessus = await cible.evaluate((e) => { const r = e.getBoundingClientRect(), d = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !d || d === e || e.contains(d) ? '' : d.tagName.toLowerCase() + (d.id ? '#' + d.id : '') + (typeof d.className === 'string' && d.className.trim() ? '.' + d.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); }).catch(() => ''); if (explo.ex.length < 4) explo.ex.push('sans réaction : ' + (nomCible || 'n°' + k) + (dessus ? ' (dessus : ' + dessus + ')' : '')); }
              await page.evaluate(fermerFeuilleInstalleur).catch(() => false);
              for (let k = 0; k < 3 && await page.evaluate(fermerAccueil).catch(() => ''); k++) await page.waitForTimeout(500);   /* jusqu'à 3 : bienvenue PUIS bannière de consentement (run 43782748507 : 47 « sous div#cmc-cookie-banner ») */
              const m2 = await page.evaluate(mesurer, tel);
              const changePage = apres.split('|')[0] !== avant.split('|')[0];
              if (changePage && !quitteLHote(avant, apres) && !(await page.evaluate(aUnRetour))) { explo.sansRetour++; if (explo.ex.length < 4) explo.ex.push('pas de retour après ' + (nomCible || 'n°' + k) + ' (' + (await page.evaluate(() => location.pathname).catch(() => '?')) + ')'); }
              explo.cache += m2.cache; explo.haut += m2.haut; explo.deborde = Math.max(explo.deborde, m2.deborde); explo.js += js.length - jsAvant;
              if (m2.cache && explo.ex.length < 4) explo.ex.push('caché après n°' + k + ' : ' + m2.cacheEx[0]);
              await page.evaluate(fermerFenetreOuverte).catch(() => false);   /* 17.11 (apex-ai : « mémoire d'Apex » ouverte par un toucher couvrait les 7 boutons suivants → « toucher impossible ») : une fenêtre VOULUE ouverte par un toucher se referme avant le suivant */
              /* 17.11 (kit « déborde 102 » après un toucher, deux passages de suite, sans dire QUOI ni sur quelle page) : on nomme ce qui déborde et le chemin de la page atteinte */
              if (m2.deborde && m2.debordeEx && m2.debordeEx.length && !explo.ex.some((x) => x.startsWith('déborde après'))) explo.ex.push('déborde après ' + (nomCible || 'n°' + k) + ' (' + (await page.evaluate(() => location.pathname).catch(() => '?')) + ') : ' + m2.debordeEx.slice(0, 2).join(' | '));
              /* 17.11 (lingua « 7 onglets sans réaction », tous réactifs en local) : après le rechargement on attend comme à la première ouverture (écran de démarrage parti, accueil fermé),
                 sinon l'onglet suivant est touché sur une page pas encore prête */
              if (changePage) { await page.goto(url(h), { waitUntil: 'load', timeout: 30000 }); await page.waitForTimeout(1500); await page.waitForFunction(ecranDemarrageParti, null, { timeout: 6000 }).catch(() => false); for (let q = 0; q < 3 && await page.evaluate(fermerAccueil).catch(() => ''); q++) await page.waitForTimeout(500); await page.evaluate(candidatsNavigation); }
            } catch (e) { /* un onglet qui ne se laisse pas toucher : compté comme mort */ explo.morts++; if (explo.ex.length < 4) explo.ex.push('toucher impossible : ' + ((await page.locator('[data-kdmc-explo="' + k + '"]').first().evaluate(nomSansTexte).catch(() => '')) || 'n°' + k) + ' (' + raisonToucher(e && e.message) + ')'); }
          }
        }
        const ligne = { app: h, ecran: nom, admin, st, ms: Date.now() - t0, js: js.length, jsEx: [...new Set(js)].slice(0, 2).concat(reseau.slice(0, 2).map((x) => 'rés ' + x)), err, ...(m || {}), explo };
        res.push(ligne);
        const pb = m ? [m.cache && `${m.cache} caché(s)`, m.haut && `haut coupé ×${m.haut}`, tel && m.encoche && 'haut sous l\'encoche iPhone', m.deborde && `déborde +${m.deborde}px`, tel && m.petit && `${m.petit} < 44px`, js.length && `${js.length} err JS`].filter(Boolean) : [err || 'échec'];
        journal(`${pb.length ? '❌' : '✅'} ${h} · ${nom} · HTTP ${st} · ${ligne.ms} ms${pb.length ? ' · ' + pb.join(' · ') : ''}`);
        if (m && m.cache) journal('   ↳ caché : ' + m.cacheEx.join(' | '));
        if (m && m.aDefiler) journal('   ↳ à faire défiler (pas caché) : ' + m.aDefilerEx.join(' | '));
        if (m && m.haut) journal('   ↳ haut : ' + m.hautEx.join(' | '));
        if (m && m.deborde && m.debordeEx && m.debordeEx.length) journal('   ↳ déborde : ' + m.debordeEx.join(' | '));
        if (js.length) journal('   ↳ js : ' + [...new Set(js)].slice(0, 2).join(' | '));
        if (js.length && reseau.length) journal('   ↳ réseau : ' + reseau.join(' | '));
        if (explo) journal(`   ↳ exploré : ${explo.touches} touché(s) · ${explo.morts} sans réaction · ${explo.sansRetour} page(s) sans retour · ${explo.cache} caché(s) · haut ${explo.haut} · déborde ${explo.deborde}${explo.ex.length ? ' · ' + explo.ex.join(' | ') : ''}`);
      }
      await ctx.close().catch(() => undefined);
    }
  } finally { await b.close(); if (bw) await bw.close(); }
  return res;
}

/** Exécuté DANS la page (6.11) : la feuille « 📲 Installer » du domaine s'ouvre d'elle-même une fois par compte et par appareil ; le robot ouvre un
 *  navigateur neuf connecté à chaque passage et la voyait TOUJOURS, couvrant la page (des centaines de faux « cachés »). On la ferme par ✕, comme un visiteur. */
/* 8.11 (runs 42516577864 / 42517336742, La Détente iPhone paysage : 15-16 « cachés » sous la feuille « Installer l'application ») : la feuille s'ouvre UNE fois par
   compte et par appareil, 1,5 s après une question au domaine — chez le robot (appareil neuf à chaque écran) elle arrivait APRÈS la fermeture et masquait toute la page.
   Posé avant le chargement : dès qu'elle apparaît, on la ferme, comme Kevin le fait une fois. On mesure la page, pas une fenêtre d'accueil. */
export function fermerFeuilleToujours() {
  const go = () => { const f = document.querySelector('[data-kdmc-installer="feuille"]'); if (!f) return; const x = f.querySelector('button[aria-label="Fermer"]'); if (x) x.click(); else f.remove(); };
  /* on observe `document` (toujours là) et pas `document.documentElement` : sous WebKit le script passe AVANT que <html> existe → l'observateur n'était jamais posé (iPhone paysage) */
  try { new MutationObserver(go).observe(document, { childList: true, subtree: true }); } catch (_) { /* pas d'observateur */ }
  setInterval(go, 500);   /* filet si l'observateur manque */
}
/* 8.11 (cmcteams : 27 boutons « sous div#cmcV10Welcome », écran de bienvenue VOULU, une fois par navigateur, pont 1891 : « c'est au robot de le fermer ») :
   un écran plein cadre (fixe, ≥ 90 % de la fenêtre) qui porte un bouton « Plus tard / Fermer / Continuer / Compris / Commencer / OK » est un accueil ou une
   boîte de dialogue, pas un défaut : on touche ce bouton une fois avant de mesurer. Exécuté DANS la page. */
export function fermerAccueil() {
  const W = innerWidth, H = innerHeight; const mots = /^(plus tard|fermer|continuer|ok|d.accord|compris|j.ai compris|commencer|passer|ignorer|non merci|ouvrir le livre|ouvrir|entrer)$/i;   /* 12.11 : la couverture du livre de cuisine (cloud-poste-recherche 2361) */
  for (const d of document.querySelectorAll('body *')) {
    const st = getComputedStyle(d); if (st.position !== 'fixed' || st.display === 'none' || st.visibility === 'hidden') continue;
    const r = d.getBoundingClientRect(); if (r.width < W * 0.9 || r.height < H * 0.9) continue;
    if (d.hasAttribute('data-kdmc-installer') || d.id === 'kdmc-version-badge') continue;
    const b = [...d.querySelectorAll('button, [role="button"], a')].find((x) => mots.test((x.textContent || '').trim().replace(/\s+/g, ' ')));
    if (b) { b.click(); return (d.id ? '#' + d.id : d.tagName.toLowerCase()); }
  }
  /* 8.11 (CMCteams iPhone : 13 boutons « sous div#cmc-cookie-banner ») : une bannière de consentement (id / classe / aria-label cookie, consent, rgpd)
     fixe, quelle que soit sa hauteur, se ferme par son bouton d'accord (« J'ai compris », « Accepter », « OK »…) ou, à défaut, son dernier bouton. */
  const consent = /cookie|consent|rgpd|gdpr|cmp/i, accord = /accept|compris|ok|d.accord|continuer|fermer|refuser/i;
  for (const d of document.querySelectorAll('body *')) {
    const st = getComputedStyle(d); if (st.position !== 'fixed' || st.display === 'none' || st.visibility === 'hidden') continue;
    if (!consent.test(d.id + ' ' + d.className + ' ' + (d.getAttribute('aria-label') || ''))) continue;
    const bs = [...d.querySelectorAll('button, [role="button"]')]; if (!bs.length) continue;
    const b = bs.find((x) => accord.test((x.textContent || '').trim())) || bs[bs.length - 1];
    b.click(); return (d.id ? '#' + d.id : d.tagName.toLowerCase());
  }
  return '';
}
/* 16.11 (pont 2504, run 43778650553 : « cmcteams cache 162 [sous div#cmcV10Welcome] » alors que Servi, qui ferme l'accueil, mesure 0) : le grand robot le ferme aussi. */
/* Exécuté DANS la page : vrai quand aucun écran de démarrage (id/classe « splash », fixe, ≥ 90 % de la fenêtre, visible) n'est encore affiché. */
export function ecranDemarrageParti() {
  for (const d of document.querySelectorAll('[id*="splash" i], [class*="splash" i]')) {
    const st = getComputedStyle(d); if (st.position !== 'fixed' || st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
    const r = d.getBoundingClientRect(); if (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9) return false;
  }
  return true;
}
/* Un navigateur ou une page qui plante (pas un défaut de la page mesurée). */
export function estPlantage(e) { return /Page crashed|crashed|Target page, context or browser has been closed|Target closed|has been closed|disconnected/i.test(String((e && e.message) || e)); }
export function fermerFeuilleInstalleur() {
  const f = document.querySelector('[data-kdmc-installer="feuille"]');
  if (!f) return false;
  const x = f.querySelector('button[aria-label="Fermer"]');
  if (x) x.click(); else f.remove();
  return true;
}

export function bilan(res) {
  const parApp = {};
  for (const r of res) {
    const a = (parApp[r.app] ||= { cache: 0, haut: 0, deborde: 0, petit: 0, js: 0, encoche: false, ecransKO: [], ex: new Set(), err: '' });
    if (r.encoche) a.encoche = true;
    if (r.explo) { a.morts = (a.morts || 0) + r.explo.morts; a.sansRetour = (a.sansRetour || 0) + r.explo.sansRetour; a.cache += r.explo.cache; a.haut += r.explo.haut; a.deborde = Math.max(a.deborde, r.explo.deborde); a.js += r.explo.js; for (const x of r.explo.ex) if (a.ex.size < 6) a.ex.add(x); }
    if (r.err && !a.err) a.err = r.err;
    if (r.jsEx && r.jsEx.length && !a.jsEx) a.jsEx = r.jsEx;
    for (const x of [...(r.cacheEx || []).slice(0, 2).map((v) => 'caché ' + v), ...(r.hautEx || []).slice(0, 1).map((v) => 'haut ' + v)]) if (a.ex.size < 4) a.ex.add(x);
    for (const x of r.flotEx || []) { a.flotEx = a.flotEx || []; const l = '[' + r.ecran + '] ' + x; if (a.flotEx.length < 60 && !a.flotEx.includes(l)) a.flotEx.push(l); }
    for (const [k, v] of Object.entries(r.parFlottant || {})) { a.flottants = a.flottants || {}; a.flottants[k] = (a.flottants[k] || 0) + v; }
    a.cache += r.cache || 0; a.haut += r.haut || 0; a.deborde = Math.max(a.deborde, r.deborde || 0); a.js += r.js || 0;
    if (ECRANS.find((e) => e.nom === r.ecran)?.tel) a.petit = Math.max(a.petit, r.petit || 0);
    /* 30.10.2026 (audit 1533) : nommer les cibles < 44 px (balise#id.classe seulement) pour pouvoir les corriger, pas seulement les compter */
    if (r.petitEx && r.petitEx.length && ECRANS.find((e) => e.nom === r.ecran)?.tel && !a.petitEx) a.petitEx = r.petitEx;
    if (r.err || r.cache || r.haut || r.deborde || r.js) a.ecransKO.push(r.ecran);
  }
  return parApp;
}

if (process.argv[1] && process.argv[1].endsWith('verif-affichage-domaine.mjs')) {
  const hotes = process.argv.slice(2).length ? process.argv.slice(2) : ADRESSES;
  const res = await verifier({ hotes, hash: process.env.KDMC_ADMIN_PIN_SHA256 || '' });
  const B = bilan(res);
  console.log('\n=== BILAN par app (cache = boutons recouverts, haut = haut coupé, deborde = px de trop, petit = max < 44 px sur téléphone) ===');
  let ko = 0;
  for (const [app, a] of Object.entries(B)) {
    const mauvais = a.cache || a.haut || a.deborde || a.js || a.encoche || a.morts || a.sansRetour || a.ecransKO.length;
    if (mauvais) ko++;
    console.log(`${mauvais ? '❌' : '✅'} ${app} · cache ${a.cache}${a.flottants ? ' [' + Object.entries(a.flottants).map(([k, v]) => k + ' ' + v).join(' · ') + ']' : ''} · haut ${a.haut} · deborde ${a.deborde} · petit ${a.petit} · js ${a.js}${a.morts ? ' · ' + a.morts + ' bouton(s) sans réaction' : ''}${a.sansRetour ? ' · ' + a.sansRetour + ' page(s) sans retour' : ''}${a.encoche ? ' · encoche iPhone' : ''}${a.petitEx ? ' · petits : ' + a.petitEx.join(' | ') : ''}${a.ecransKO.length ? ' · écrans : ' + [...new Set(a.ecransKO)].join(',') : ''}${a.err ? ' · erreur : ' + a.err : ''}${a.jsEx ? ' · js ex : ' + a.jsEx.join(' / ') : ''}${a.ex.size ? ' · ex : ' + [...a.ex].join(' | ') : ''}`);
  }
  /* 7.11 : tous les recouvrements par un flottant du domaine (bee · portail · vue-admin · installeur), app par app, écran et positions — pour que le propriétaire corrige sans deviner */
  for (const [app, a] of Object.entries(B)) if (a.flotEx && a.flotEx.length) { console.log(`\n— ${app} : ${a.flotEx.length} recouvrement(s) par un flottant du domaine`); for (const l of a.flotEx) console.log('   ↳ ' + l); }
  console.log(`\nℹ️ ${Object.keys(B).length} apps × ${ECRANS.length} écrans = ${res.length} pages ; ${ko} app(s) à corriger`);
  if (process.env.SORTIE) writeFileSync(process.env.SORTIE, JSON.stringify(res, null, 1));
}
