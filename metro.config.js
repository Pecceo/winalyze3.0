/* eslint-disable @typescript-eslint/no-var-requires */

const {
  getSentryExpoConfig
} = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname);

// Aggiungi configurazioni specifiche per mobile
config.resolver.platforms = ["ios", "android", "native", "web"];

// Ottimizza per mobile
config.transformer.minifierConfig = {
  keep_fnames: true,
  mangle: {
    keep_fnames: true,
  },
};

module.exports = config;