// Les trois repères de version d'Apex Chat s'accordent dans le COFFRE (28.12.2026, mesure d'arbre-cloud, pont 6671) :
// data-ver du splash, texte du splash et texte du bouton de la barre devaient égaler __APEX_CHAT_VERSION__.
// Avant : 374 / 345 / 360. La sentinelle (messaging-app-cache-sync.yml) réparait dans le dépôt PUBLIC, la publication
// suivante remettait l'écart : 50 commits sur 100 du dépôt public étaient cette réparation (un pour un).
// La VRAIE page est lue, jamais recopiée. SABOTAGE=1 réintroduit l'écart → doit être rouge.
import { describe, it, expect } from 'vitest';
import { readIndex } from './client-extract.js';

let HTML = readIndex();
if (process.env.SABOTAGE) HTML = HTML.replace(/(id="splash-version"[^>]*>)v1\.1\.\d+</, '$1v1.1.1<');

const v = (re) => (HTML.match(re) || [])[1];

describe('versions d\'Apex Chat alignées dans le coffre', () => {
  const source = v(/__APEX_CHAT_VERSION__\s*=\s*'(v\d+\.\d+\.\d+)'/);
  it('la source de vérité existe', () => { expect(source).toMatch(/^v\d+\.\d+\.\d+$/); });
  it('data-ver du splash = source', () => { expect(v(/id="splash-version"\s+data-ver="(v\d+\.\d+\.\d+)"/)).toBe(source); });
  it('texte du splash = source', () => { expect(v(/id="splash-version"[^>]*>(v\d+\.\d+\.\d+)</)).toBe(source); });
  it('texte du bouton de la barre = source', () => { expect(v(/id="topbar-version"[^>]*>(v\d+\.\d+\.\d+)</)).toBe(source); });
});
