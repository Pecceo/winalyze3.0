#!/usr/bin/env node

const { execFileSync } = require('node:child_process');
const path = require('node:path');

// Read-only Git-index contract: 0 = clean, 1 = tracked findings, 2 = operational error.
// Files not tracked in the current Git index are intentionally outside this check.
const SCOPE_MESSAGE =
  'Scope: files tracked in the Git index (`git ls-files`); untracked files are intentionally ignored.';
const RULES = [
  {
    id: 'runtime-route-markdown',
    message: 'Markdown is tracked under the app route namespace',
    matches: (file) => /^app\/.*\.md$/i.test(file),
  },
  {
    id: 'runtime-source-markdown',
    message: 'Non-README Markdown is tracked under the source namespace',
    matches: (file) =>
      /^src\/.*\.md$/i.test(file) && path.posix.basename(file).toLowerCase() !== 'readme.md',
  },
  {
    id: 'local-process-artifact',
    message: 'A local process artifact is tracked',
    matches: (file) => /^\.copilot\//i.test(file),
  },
  {
    id: 'temporary-output',
    message: 'A temporary output is tracked',
    matches: (file) => /(^|\/)\.tmp\//i.test(file) || /^supabase\/\.temp\//i.test(file),
  },
  {
    id: 'root-local-artifact',
    message: 'A known root-local artifact is tracked',
    matches: (file) =>
      file.toLowerCase() === 'internalbytecode.js' ||
      /^database aggiornato al .*\.txt$/i.test(file),
  },
];

function normalize(file) {
  return file.replaceAll('\\', '/').replace(/^\.\//, '');
}

function classify(files) {
  return files.flatMap((rawFile) => {
    const file = normalize(rawFile);
    return RULES.filter((rule) => rule.matches(file)).map((rule) => ({
      rule: rule.id,
      message: rule.message,
      file,
    }));
  });
}

function trackedFiles(cwd = process.cwd()) {
  const output = execFileSync('git', ['ls-files', '-z'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return output.split('\0').filter(Boolean);
}

function render(findings) {
  if (findings.length === 0) {
    return ['Repo hygiene check: PASS (no tracked hygiene violations).', SCOPE_MESSAGE].join('\n');
  }

  return [
    `Repo hygiene check: FAIL (${findings.length} tracked violation${findings.length === 1 ? '' : 's'}).`,
    SCOPE_MESSAGE,
    ...findings.map((finding) => `- [${finding.rule}] ${finding.file}: ${finding.message}`),
    'Read-only check: review each finding; no file was moved or deleted.',
  ].join('\n');
}

function resultCode(findings) {
  return findings.length === 0 ? 0 : 1;
}

function main() {
  try {
    const findings = classify(trackedFiles());
    console.log(render(findings));
    process.exitCode = resultCode(findings);
  } catch (error) {
    console.error(
      `Repo hygiene check: ERROR: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 2;
  }
}

if (require.main === module) {
  main();
}

module.exports = { RULES, classify, render, resultCode };
