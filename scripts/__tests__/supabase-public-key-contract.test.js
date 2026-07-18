/* eslint-disable @typescript-eslint/no-require-imports */
/* global expect, test */

const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '../..');
const filesThatMustNotContainConcreteKeys = [
  'scripts/e2e-create-small-seed.cjs',
  'docs/codex/e2e-data-account-contract.md',
  'docs/codex/bundles/bundle-20-auth-deploy-readiness.md',
];

test('the E2E checker documents only the publishable variable', () => {
  const output = execFileSync(process.execPath, ['scripts/e2e-contract-check.cjs', '--help'], {
    cwd: root,
    encoding: 'utf8',
  });
  expect(output).toContain('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  expect(output).not.toContain('EXPO_PUBLIC_SUPABASE_ANON_KEY');
});

test.each(filesThatMustNotContainConcreteKeys)(
  '%s contains no concrete publishable key',
  (file) => {
    const source = readFileSync(resolve(root, file), 'utf8');
    expect(source).not.toMatch(/sb_publishable_(?!key\b|\.\.\.)[A-Za-z0-9_-]{20,}/);
  },
);
