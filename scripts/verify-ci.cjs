#!/usr/bin/env node

/**
 * verify-ci.cjs
 *
 * Esegue `module:verify` su TUTTI i moduli registrati in `scripts/module-runner.js`.
 *
 * Obiettivo:
 * - un solo comando CI-like
 * - output leggibile per modulo
 * - exit code 1 se QUALSIASI modulo fallisce
 */

/* eslint-disable @typescript-eslint/no-var-requires */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: true });

    child.on('exit', (code) => {
      resolve(typeof code === 'number' ? code : 1);
    });

    child.on('error', () => resolve(1));
  });
}

function getModules() {
  // `module-runner.js` esporta solo via costante interna: la leggiamo e parsifichiamo.
  // Assunzione: la struttura resta `const MODULES = { ... }` e le chiavi sono stringhe.
  const runnerPath = path.join(process.cwd(), 'scripts', 'module-runner.js');
  const src = fs.readFileSync(runnerPath, 'utf8');

  const start = src.indexOf('const MODULES');
  if (start === -1) throw new Error('Cannot find MODULES in module-runner.js');

  // Estrazione best-effort delle chiavi `'name': {`.
  const re = /\n\s*'([^']+)'\s*:\s*\{/g;
  const out = new Set();
  let m;
  while ((m = re.exec(src))) out.add(m[1]);

  return Array.from(out).sort();
}

async function main() {
  const modules = getModules();

  if (!modules.length) {
    // eslint-disable-next-line no-console
    console.log('No modules found.');
    process.exit(0);
  }

  let failed = 0;

  for (const name of modules) {
    // eslint-disable-next-line no-console
    console.log(`\n\n=== verify: ${name} ===\n`);

  const code = await run('npm', ['run', 'module:verify', '--', name, '--skip-lint', '--skip-typecheck']);
    if (code !== 0) {
      failed += 1;
      // eslint-disable-next-line no-console
      console.log(`\n=== FAILED: ${name} (exit ${code}) ===\n`);
    }
  }

  if (failed > 0) {
    // eslint-disable-next-line no-console
    console.log(`\nverify:ci finished with failures: ${failed}/${modules.length}\n`);
    process.exit(1);
  }

  // eslint-disable-next-line no-console
  console.log(`\nverify:ci finished OK: ${modules.length}/${modules.length}\n`);
  process.exit(0);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err?.message || err);
  process.exit(1);
});
