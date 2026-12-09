// Garde du robot « trouver un compte par ses mots » (lecture seule). SABOTAGE=1 : la recherche accepte un mot partiel → doit rougir.
import { mots, correspond, resume } from '../tools/audit/comptes-par-prenom.mjs';
let ok = 0, ko = 0;
const t = (nom, v) => { if (v) { ok++; } else { ko++; console.log('✗ ' + nom); } };
const corr = process.env.SABOTAGE === '1' ? (c, q) => String(c).includes(mots(q)[0] || '§') : correspond;
t('accents et tirets', mots('Éléa-Noëlle  DUPONT').join(' ') === 'elea noelle dupont');
t('tous les mots, dans n\'importe quel ordre', corr('nm:dupont elea', 'Elea Dupont'));
t('un mot seul suffit', corr('nm:dupont elea', 'elea'));
t('mot partiel refusé', !corr('nm:dupont eleanor', 'elea'));
t('mot absent refusé', !corr('nm:dupont elea', 'elea martin'));
t('recherche vide refusée', !correspond('nm:dupont elea', '  '));
const r = resume('u1', 'nm:dupont elea', { name: 'Elea Dupont', attente_admin: false, last_seen: Date.UTC(2026, 11, 1), apps: ['carnet'], email: 'x@y', pin: '1234', fiche: { telephone: '+377 06 00 00 00 99' } });
t('résumé sans contact ni secret', !JSON.stringify(r).includes('x@y') && !JSON.stringify(r).includes('1234') && r.vu === '2026-12-01' && r.apps === 'carnet');
t('téléphone : oui / non seulement, jamais le numéro', r.telephone === true && !JSON.stringify(r).includes('00 99'));
console.log(`comptes-par-prenom : ${ok} ✓ · ${ko} ✗`);
process.exit(ko ? 1 : 0);
