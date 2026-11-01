/* eslint-disable @typescript-eslint/no-require-imports */

const path = require('path');

const { getSentryExpoConfig } = require('@sentry/react-native/metro');

const config = getSentryExpoConfig(__dirname);

// Aggiungi configurazioni specifiche per mobile
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Ottimizza per mobile
config.transformer.minifierConfig = {
  keep_fnames: true,
  mangle: {
    keep_fnames: true,
  },
};

// Mantiene il file watcher limitato al codice dell'app. Queste directory contengono
// artefatti, checkout ausiliari o documentazione e non sono moduli Metro.
const ignoredDirectories = [
  '.git',
  '.tmp',
  '.worktrees',
  '__tests__',
  'android',
  'coverage',
  'dist',
  'graphify-out',
  'provvisoria',
  'WinAlyze_APP-18_Pacchetto_Handoff_Finale_v1_0',
  'WinAlyze_APP02_A2_KIT_CODEX_COMPLETO',
];

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const workspaceRootPattern = __dirname.split(path.sep).map(escapeRegExp).join('[\\\\/]');
config.resolver.blockList = new RegExp(
  `^${workspaceRootPattern}[\\\\/](?:${ignoredDirectories
    .map(escapeRegExp)
    .join('|')})(?:[\\\\/].*)?$`,
);

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.includes('__tests__')) {
    return { type: 'empty' };
  }

  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
