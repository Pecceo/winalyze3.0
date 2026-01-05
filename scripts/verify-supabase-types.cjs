#!/usr/bin/env node

/* eslint-disable no-console */

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const projectId = process.env.SUPABASE_PROJECT_ID;

if (!projectId) {
  console.error('Missing SUPABASE_PROJECT_ID env var.');
  process.exit(1);
}

function resolveSupabaseBin() {
  const binName = process.platform === 'win32' ? 'supabase.cmd' : 'supabase';
  const localBin = path.join(process.cwd(), 'node_modules', '.bin', binName);
  if (fs.existsSync(localBin)) {
    return { command: localBin, shell: process.platform === 'win32' };
  }
  return { command: 'supabase', shell: process.platform === 'win32' };
}

const args = ['gen', 'types', 'typescript', '--project-id', projectId, '--schema', 'public'];
const { command, shell } = resolveSupabaseBin();
const result = spawnSync(command, args, { encoding: 'utf8', env: process.env, shell });

if (result.error) {
  if (result.error.code === 'ENOENT') {
    console.error('Supabase CLI not found. Install it with: npm i -D supabase');
  } else {
    console.error(`Supabase CLI execution failed: ${result.error.message}`);
  }
  process.exit(1);
}

if (result.status !== 0) {
  const stderr = (result.stderr || '').trim();
  const stdout = (result.stdout || '').trim();
  if (stdout) console.error(stdout);
  if (stderr) console.error(stderr);
  if (!stdout && !stderr) console.error('Supabase CLI failed to generate types.');
  process.exit(result.status ?? 1);
}

const output = (result.stdout || '').trimEnd();
if (!output) {
  console.error('Supabase CLI returned empty output.');
  process.exit(1);
}

const targetPath = path.join(process.cwd(), 'src', 'types', 'supabase.ts');
const existing = fs.readFileSync(targetPath, 'utf8').trimEnd();

if (existing !== output) {
  console.error('Supabase types are out of sync. Run: npm run supabase:types');
  process.exit(1);
}

console.log('Supabase types are up to date.');
