#!/usr/bin/env node

/**
 * verify-ci-strict.cjs
 *
 * Variante "strict" di verify:ci:
 * - esegue `module:verify` (lint + typecheck + test) su tutti i moduli registrati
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
  const runnerPath = path.join(process.cwd(), 'scripts', 'module-runner.js');
  const src = fs.readFileSync(runnerPath, 'utf8');

  const start = src.indexOf('const MODULES');
  if (start === -1) throw new Error('Cannot find MODULES in module-runner.js');

  const re = /\n\s*'([^']+)'\s*:\s*\{/g;
  const out = new Set();
  let m;
  while ((m = re.exec(src))) out.add(m[1]);

  return Array.from(out).sort();
}

async function main() {
  const modules = getModules();

  // eslint-disable-next-line no-console
  console.log('\n\n=== verify:strict supabase-types ===\n');
  const typesCode = await run('npm', ['run', 'verify:supabase-types']);
  if (typesCode !== 0) {
    // eslint-disable-next-line no-console
    console.log(`\n=== FAILED: supabase-types (exit ${typesCode}) ===\n`);
    process.exit(1);
  }

  if (!modules.length) {
    // eslint-disable-next-line no-console
    console.log('No modules found.');
    process.exit(0);
  }

  let failed = 0;

  for (const name of modules) {
    // eslint-disable-next-line no-console
    console.log(`\n\n=== verify:strict ${name} ===\n`);

    const code = await run('npm', ['run', 'module:verify', '--', name]);
    if (code !== 0) {
      failed += 1;
      // eslint-disable-next-line no-console
      console.log(`\n=== FAILED: ${name} (exit ${code}) ===\n`);
    }
  }

  if (failed > 0) {
    // eslint-disable-next-line no-console
    console.log(`\nverify:ci:strict finished with failures: ${failed}/${modules.length}\n`);
    process.exit(1);
  }

  // eslint-disable-next-line no-console
  console.log(`\nverify:ci:strict finished OK: ${modules.length}/${modules.length}\n`);
  process.exit(0);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err?.message || err);
  process.exit(1);
});
