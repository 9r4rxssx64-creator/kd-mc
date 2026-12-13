#!/usr/bin/env node
/* Garde : le hook « carte du code » (Graphify) ne bloque jamais une session et ne parle que quand la carte est prête.
   Kevin 13.12.2026 : brancher les réglages de session optimisés. Mesuré : retour du hook en 0,01 s, construction en arrière-plan. */
import { readFileSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
let ok = 0, ko = 0;
const t = (c, m) => { if (c) { ok++; console.log('  OK  ', m); } else { ko++; console.log('  FAIL', m); } };
const settings = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));
const cmds = (settings.hooks.SessionStart || []).flatMap((g) => g.hooks.map((h) => h));
const h = cmds.find((x) => /carte-graphify\.sh/.test(x.command));
t(!!h, 'settings.json branche carte-graphify.sh sur SessionStart');
t(h && h.timeout <= 15, 'délai du hook court (≤ 15 s)');
t((statSync('.claude/hooks/carte-graphify.sh').mode & 0o111) !== 0, 'le hook est exécutable');
const src = readFileSync('.claude/hooks/carte-graphify.sh', 'utf8');
t(/exit 0/.test(src) && !/exit [1-9]/.test(src), 'le hook sort toujours en 0 (jamais bloquant)');
t(/setsid nohup/.test(src) && /nice -n/.test(src), 'la construction part en arrière-plan, basse priorité');
t(/2048/.test(src), 'garde mémoire : pas de construction sous 2 Go libres');
const dir = mkdtempSync(join(tmpdir(), 'carte-'));
const t0 = Date.now();
const r = spawnSync('bash', ['-c', `KDMC_CARTE_DIR=${dir} CLAUDE_PROJECT_DIR=/nonexistent bash .claude/hooks/carte-graphify.sh`], { encoding: 'utf8' });
t(r.status === 0 && Date.now() - t0 < 3000, 'sans carte ni outil : sortie 0 en moins de 3 s');
t(r.stdout.trim() === '', 'sans carte prête : aucune ligne dans la session');
rmSync(dir, { recursive: true, force: true });
console.log(`\n=== ${ok} OK / ${ko} FAIL ===`); process.exit(ko ? 1 : 0);
