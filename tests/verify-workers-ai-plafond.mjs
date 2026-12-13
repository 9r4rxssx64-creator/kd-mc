#!/usr/bin/env node
/* Garde : tout appel TEXTE à Workers AI du routeur passe par workersAiRun (plafond journalier), jamais par env.AI.run direct.
   Cause (pont 4540, 12.12) : Workers AI a dépassé le gratuit en novembre (qwen3.8-27b) ; les appels directs du bot IA (relais gpt-oss, contre-avis)
   ne passaient pas par le compteur. Seul l'appel de la voix gratuite (TTS, hors texte) reste direct. */
import { readFileSync } from 'node:fs';
const src = readFileSync('services/kdmc-router/worker.js', 'utf8');
let ok = 0, ko = 0;
const t = (c, m) => { if (c) { ok++; console.log('  OK  ', m); } else { ko++; console.log('  FAIL', m); } };
const directs = src.split('\n').filter((l) => /\benv\.AI\.run\(/.test(l) && !/workersAiRun/.test(l) && !/^\s*(\/\/|\*)/.test(l));
t(directs.every((l) => /VOIX_GRATUITE_MODELE/.test(l)), `aucun appel texte direct à env.AI.run (restent : ${directs.length}, tous la voix gratuite)`);
t((src.match(/workersAiRun\(env,/g) || []).length >= 4, 'workersAiRun gardé : iaDirect + relais gpt-oss + 2 contre-avis (≥ 4)');
console.log(`\n=== ${ok} OK / ${ko} FAIL ===`); process.exit(ko ? 1 : 0);
