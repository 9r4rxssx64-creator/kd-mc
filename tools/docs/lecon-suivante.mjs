#!/usr/bin/env node
/* Le prochain numéro de leçon LIBRE (16.10.2026, 5e rappel « tous les documents à jour »).
   Mesuré ce soir : 757 leçons, 582 écrit 3 fois, 583 cinq fois — chaque session devinait « le dernier + 1 » dans sa copie.
   node tools/docs/lecon-suivante.mjs  →  586 */
/* 16.12 : un 5e format « ## Leçon 1143 — titre » n'était pas lu → l'outil a donné 1142 alors que 1142-1143 existaient. */
import { readFileSync } from 'node:fs';
/* 29.10 : les deux formats (« 583. **titre** » et « ## 781. titre ») — avant, seul le premier comptait et 781 a été donné deux fois. */
/* 19.11 : un 3e format « ## 1040 — titre » (121 entrées) n'était pas lu → l'outil a donné 1040, déjà pris (1040-1042 existaient). */
/* 9.12 : un 4e format « - **1117. titre** » (liste) n'était pas lu → l'outil a donné 1117 alors que 1117-1119 existaient. */
const nums = [...readFileSync(new URL('../../LESSONS.md', import.meta.url), 'utf8').matchAll(/^(?:(\d+)\. \*\*|## (\d+)(?:\. | — )|- \*\*(\d+)\. |## Leçon (\d+)\b)/gm)].map((m) => Number(m[1] || m[2] || m[3] || m[4]));
console.log(Math.max(0, ...nums) + 1);
