#!/usr/bin/env node
// Lightweight launcher per avviare Storybook focalizzato sul modulo match completed / statistics.
// Se Storybook non è installato come dipendenza locale, il comando fornisce un messaggio chiaro.

const { spawn } = require('child_process');
const path = require('path');

function hasStorybookCli() {
  try {
    require.resolve('@storybook/cli');
    return true;
  } catch {
    try {
      require.resolve('@storybook/react-native-server');
      return true;
    } catch {
      return false;
    }
  }
}

if (!hasStorybookCli()) {
  // Preferiamo fallire velocemente con indicazioni chiare anziché tentare download (network disabilitata in CI).
  console.error(
    '[storybook:match-statistics] Storybook non risulta installato. Aggiungi @storybook/react-native (o @storybook/react) e configura .storybook per usare questo comando.',
  );
  process.exit(1);
}

const env = {
  ...process.env,
  SB_MODULE: 'match-completed-statistics',
};

// Consente di personalizzare comando/porta via variabili d'ambiente senza toccare package.json
const port = process.env.STORYBOOK_PORT || '7007';
const cliArgs = process.env.STORYBOOK_DEV_COMMAND
  ? process.env.STORYBOOK_DEV_COMMAND.split(' ')
  : ['storybook', 'dev', '-p', port];

const child = spawn('npx', cliArgs, {
  cwd: path.resolve(__dirname, '..'),
  env,
  stdio: 'inherit',
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
