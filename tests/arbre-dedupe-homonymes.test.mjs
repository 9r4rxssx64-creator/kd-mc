/* DEUX HOMONYMES SANS DATE NE SONT PAS LA MÊME PERSONNE (23.12.2026, arbre v3.287)
 * ---------------------------------------------------------------------------------
 * Le 23.12.2026, une femme a disparu DEUX FOIS du nuage de l'arbre en une heure. Son fils et son
 * mari continuaient de pointer sur elle : un fils sans mère, un mari sans épouse, trois liens
 * dans le vide. Elle a été rétablie, puis effacée de nouveau sept minutes plus tard.
 *
 * Cause, lue dans le code : `dedupePersons` fond deux fiches dont la clé
 * prénom|nom|naissance|décès est identique. Deux homonymes SANS AUCUNE DATE ont donc exactement
 * la même clé — et l'app en effaçait une au démarrage, sans corbeille et sans historique. L'arbre
 * le disait pourtant lui-même, par écrit, dans la fiche survivante : une autre femme du même nom
 * et du même prénom est la mère de cet enfant, et rien ne prouve qu'il s'agisse de la même.
 * (Le récit nominatif est dans LESSONS.md § 1179, côté privé : aucun nom de la famille ici.)
 *
 * Ce garde vérifie les règles de v3.287 :
 *   1. aucune date des deux côtés          → on ne fond JAMAIS (la clé ne prouve rien) ;
 *   2. pères ou mères qui se contredisent  → on ne fond pas ;
 *   3. aucun conjoint commun               → on ne fond pas ;
 *   4. une fiche fondue passe par la CORBEILLE, avec ses vrais liens ;
 *   5. le nuage n'a pas confirmé le dépôt  → RIEN n'est supprimé, ni ici ni dans le nuage.
 * Et il vérifie que le cas utile marche toujours : deux vrais doublons datés se fondent.
 *
 *   node --test tests/arbre-dedupe-homonymes.test.mjs
 *   ARBRE_HTML=<ancien index.html> node --test tests/arbre-dedupe-homonymes.test.mjs   → ROUGE
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FICHIER = process.env.ARBRE_HTML || path.join(ROOT, 'arbre', 'index.html');
const html = fs.readFileSync(FICHIER, 'utf8');

function extraire(nom, facultatif = false) {
  const i = html.indexOf('function ' + nom + '(');
  if (i < 0 && facultatif) return null;   /* l'ancienne version n'a pas _compatible : les vrais contrôles doivent rougir, pas l'extraction */
  assert.ok(i >= 0, 'fonction introuvable dans ' + FICHIER + ' : ' + nom);
  let p = 0;
  const debut = html.indexOf('{', i);
  for (let j = debut; j < html.length; j++) {
    if (html[j] === '{') p++;
    else if (html[j] === '}') { p--; if (!p) return html.slice(i, j + 1); }
  }
  throw new Error('accolades non refermées pour ' + nom);
}

/** Monte un bac à sable minimal autour de dedupePersons et rend ce qui s'est passé.
 *  `depotOk` dit ce que le nuage répond au dépôt dans la corbeille (false = nuage muet). */
async function jouer(persons, depotOk = true) {
  const DB = { persons: JSON.parse(JSON.stringify(persons)) };
  const corbeille = [];
  const fusions = {};
  const efface = [];
  const ctx = {
    DB,
    Promise,
    P: (id) => DB.persons[id],
    childrenOf: (id) => Object.keys(DB.persons).filter((k) => DB.persons[k].pere === id || DB.persons[k].mere === id),
    corbeilleDeposer: async (id, pourquoi) => {
      /* comme la vraie : elle lit la fiche ET ses liens AVANT son premier await */
      const p = DB.persons[id];
      const liens = Object.keys(DB.persons).filter((k) => DB.persons[k].pere === id || DB.persons[k].mere === id
        || (DB.persons[k].conjoints || []).includes(id));
      corbeille.push({ id, pourquoi, fiche: p && JSON.parse(JSON.stringify(p)), liens });
      return depotOk;
    },
    fusionsConnues: () => fusions,
    saveLocal: () => {},
    cloudDelete: (id) => { efface.push(id); return true; },
  };
  vm.createContext(ctx);
  /* v3.287 : `_compatible` vit hors de dedupePersons (Sonar : une fonction imbriquée de plus dans
     une fonction déjà longue). Le bac à sable prend donc les DEUX. */
  const compat = extraire('_compatible', true);
  if (compat) vm.runInContext(compat, ctx);
  vm.runInContext(extraire('dedupePersons'), ctx);
  /* le tableau rendu vient du bac à sable : il n'a pas le prototype de l'hôte, et une comparaison
     stricte le refuserait même vide. On le recopie ici. */
  const effaces = Array.from(vm.runInContext('dedupePersons()', ctx) || []);
  await new Promise((r) => setTimeout(r, 0));   /* laisse les dépôts se résoudre */
  return { effaces, restants: Object.keys(DB.persons).sort(), DB, corbeille, fusions, efface };
}

/* Le cas réel, rejoué avec des noms INVENTÉS (le dépôt public ne porte aucun nom de la famille) :
   deux femmes du même prénom et du même nom, aucune date ni pour l'une ni pour l'autre, deux maris
   différents, un enfant chez la première. */
const SANS_DATE = {
  f1: { id: 'f1', prenom: 'Aline Claire', nom: 'THEROUX', conjoints: ['m1'], notes: 'épouse VALBREUX' },
  f2: { id: 'f2', prenom: 'Aline Claire', nom: 'THEROUX', conjoints: ['m2'], notes: 'épouse NERVAUD' },
  m1: { id: 'm1', prenom: 'Aubin Félix', nom: 'VALBREUX', conjoints: ['f1'] },
  m2: { id: 'm2', prenom: 'Côme Hilaire', nom: 'NERVAUD', conjoints: ['f2'] },
  fils: { id: 'fils', prenom: 'Aubin', nom: 'VALBREUX', pere: 'm1', mere: 'f1' },
};

test('deux homonymes SANS AUCUNE DATE ne sont jamais fondus', async () => {
  const r = await jouer(SANS_DATE);
  assert.deepEqual(r.effaces, [], 'aucune fiche ne doit être effacée : la clé prénom|nom||'
    + ' est la même pour deux femmes différentes, elle ne prouve rien');
  assert.ok(r.restants.includes('f1') && r.restants.includes('f2'),
    'les deux homonymes restent dans l\'arbre');
  assert.equal(r.DB.persons.fils.mere, 'f1', 'le fils garde SA mère, pas celle de l\'autre couple');
});

test('deux vrais doublons, datés et concordants, se fondent toujours', async () => {
  const r = await jouer({
    a: { id: 'a', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' }, conjoints: ['c'], notes: 'complète' },
    b: { id: 'b', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' }, conjoints: ['c'] },
    c: { id: 'c', prenom: 'Honorine', nom: 'VALBREUX', conjoints: ['a'] },
  });
  assert.equal(r.effaces.length, 1, 'le vrai doublon est bien fondu — la fonction sert encore à quelque chose');
  assert.ok(r.restants.includes('a'), 'c\'est la fiche la mieux remplie qui reste');
});

test('même date mais pères différents : deux personnes, pas un doublon', async () => {
  const r = await jouer({
    a: { id: 'a', prenom: 'Clovis', nom: 'MARGERIN', naissance: { date: '03.05.1840' }, pere: 'p1' },
    b: { id: 'b', prenom: 'Clovis', nom: 'MARGERIN', naissance: { date: '03.05.1840' }, pere: 'p2' },
    p1: { id: 'p1', prenom: 'Eudes', nom: 'MARGERIN' },
    p2: { id: 'p2', prenom: 'Firmin', nom: 'MARGERIN' },
  });
  assert.deepEqual(r.effaces, [], 'deux pères qui se contredisent interdisent la fusion');
});

test('même date mais aucun conjoint commun : pas de fusion', async () => {
  const r = await jouer({
    a: { id: 'a', prenom: 'Delphine', nom: 'OUVRARD', deces: { date: '09.09.1890' }, conjoints: ['x'] },
    b: { id: 'b', prenom: 'Delphine', nom: 'OUVRARD', deces: { date: '09.09.1890' }, conjoints: ['y'] },
    x: { id: 'x', prenom: 'Un', nom: 'NERVAUD' },
    y: { id: 'y', prenom: 'Autre', nom: 'QUINTRAND' },
  });
  assert.deepEqual(r.effaces, [], 'deux conjoints sans rien de commun interdisent la fusion');
});

test('une fiche fondue passe par la CORBEILLE avant d\'être effacée', async () => {
  const r = await jouer({
    a: { id: 'a', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' }, notes: 'complète' },
    b: { id: 'b', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' } },
  });
  assert.equal(r.effaces.length, 1, 'le doublon est fondu');
  assert.equal(r.corbeille.length, 1, 'la fiche effacée est déposée dans la corbeille : rien ne disparaît sans trace');
  assert.equal(r.corbeille[0].id, r.effaces[0], 'c\'est bien la fiche effacée qui est déposée');
  assert.ok(String(r.corbeille[0].pourquoi || '').length > 0, 'le dépôt porte une raison');
  assert.ok(r.corbeille[0].fiche && r.corbeille[0].fiche.prenom === 'Basile',
    'la corbeille garde la fiche ENTIÈRE, pas seulement son identifiant');
  assert.ok(!r.restants.includes(r.effaces[0]), 'le dépôt confirmé, la copie locale part');
  assert.ok(r.efface.includes(r.effaces[0]), 'et le nuage est nettoyé, une fois le dépôt confirmé');
});

test('NUAGE MUET : le dépôt échoue, donc RIEN n\'est supprimé', async () => {
  const r = await jouer({
    a: { id: 'a', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' }, notes: 'complète' },
    b: { id: 'b', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' } },
  }, false);
  assert.equal(r.corbeille.length, 1, 'le dépôt a bien été tenté');
  assert.deepEqual(r.restants, ['a', 'b'],
    'le nuage n\'a pas confirmé : la fiche reste dans l\'arbre, visible — comme le bouton « Supprimer »');
  assert.deepEqual(r.efface, [], 'et surtout : rien n\'est effacé du nuage');
});

test('la corbeille garde les VRAIS liens, pris avant le rattachement', async () => {
  const r = await jouer({
    a: { id: 'a', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' }, notes: 'complète' },
    b: { id: 'b', prenom: 'Basile', nom: 'QUINTRAND', naissance: { date: '12.04.1812' } },
    enf: { id: 'enf', prenom: 'Pascaline', nom: 'QUINTRAND', pere: 'b' },
  });
  assert.equal(r.effaces.length, 1, 'le vrai doublon est fondu');
  assert.deepEqual(r.corbeille[0].liens, ['enf'],
    'l\'enfant qui pointait sur le doublon est noté dans la corbeille : un rétablissement sait quoi rebrancher');
  assert.equal(r.DB.persons.enf.pere, 'a', 'et l\'enfant est rattaché à la fiche gardée, jamais laissé sans père');
});
