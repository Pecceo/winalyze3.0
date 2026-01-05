#!/usr/bin/env node

/**
 * module-alias.cjs
 *
 * Per mantenere compatibilità con i vecchi script tipo `lint:<module>` senza
 * doverli dichiarare tutti in `package.json`.
 *
 * Uso:
 *   node scripts/module-alias.cjs <lint|typecheck|test|verify> <module>
 */

/* eslint-disable @typescript-eslint/no-var-requires */

const { spawn } = require('child_process');

function usage(exitCode = 0) {
  // eslint-disable-next-line no-console
  console.log('\nUsage: node scripts/module-alias.cjs <lint|typecheck|test|verify> <module>\n');
  process.exit(exitCode);
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: true });

    child.on('exit', (code) => {
      if (code === 0) return resolve();
      reject(new Error(`${command} exited with code ${code}`));
    });

    child.on('error', reject);
  });
}

async function main() {
  const [, , action, moduleName] = process.argv;

  if (!action || !moduleName) usage(1);

  if (!['lint', 'typecheck', 'test', 'verify'].includes(action)) {
    // eslint-disable-next-line no-console
    console.error(`Unknown action: ${action}`);
    usage(1);
  }

  await run('npm', ['run', `module:${action}`, '--', moduleName]);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err?.message || err);
  process.exit(1);
});
