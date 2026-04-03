const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const TOOL_CONFIG = {
  eslint: {
    bin: 'eslint',
    args: ['--fix', '--no-warn-ignored'],
  },
  prettier: {
    bin: 'prettier',
    args: ['--write'],
  },
};

function resolveBin(bin) {
  const binName = process.platform === 'win32' ? `${bin}.cmd` : bin;
  const localBin = path.join(process.cwd(), 'node_modules', '.bin', binName);

  if (fs.existsSync(localBin)) {
    return { command: localBin, shell: process.platform === 'win32' };
  }

  return { command: binName, shell: process.platform === 'win32' };
}

function resolveFilePath(file) {
  return path.isAbsolute(file) ? file : path.resolve(process.cwd(), file);
}

function main() {
  const [, , tool, ...files] = process.argv;
  const config = TOOL_CONFIG[tool];

  if (!config) {
    console.error(`Unsupported tool: ${tool}`);
    process.exit(1);
  }

  const existingFiles = files.filter((file) => fs.existsSync(resolveFilePath(file)));

  if (existingFiles.length === 0) {
    process.exit(0);
  }

  const { command, shell } = resolveBin(config.bin);
  const result = spawnSync(command, [...config.args, ...existingFiles], {
    stdio: 'inherit',
    shell,
  });

  if (result.error) {
    throw result.error;
  }

  process.exit(result.status ?? 1);
}

main();