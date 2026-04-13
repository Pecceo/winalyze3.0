const fs = require('node:fs');
const path = require('node:path');

module.exports = async () => {
  const stdioHandles = new Set([process.stdin, process.stdout, process.stderr].filter(Boolean));
  const handles = typeof process._getActiveHandles === 'function' ? process._getActiveHandles() : [];
  const nonStdioHandles = handles.filter((handle) => !stdioHandles.has(handle));
  const runStatePath = path.join(__dirname, '..', '.jest-run-state.json');

  if (typeof process.stdin?.pause === 'function') {
    process.stdin.pause();
  }

  for (const stream of [process.stdin, process.stdout, process.stderr]) {
    if (typeof stream?.unref === 'function') {
      stream.unref();
    }
    if (typeof stream?._handle?.unref === 'function') {
      stream._handle.unref();
    }
  }

  if (!fs.existsSync(runStatePath) || nonStdioHandles.length > 0) {
    return;
  }

  try {
    const runState = JSON.parse(fs.readFileSync(runStatePath, 'utf8'));
    fs.rmSync(runStatePath, { force: true });
    process.exit(runState.success ? 0 : 1);
  } catch {
    fs.rmSync(runStatePath, { force: true });
  }
};
