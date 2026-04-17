/**
 * Detox base config (Android emulator)
 * Nota: per app Expo è necessario eseguire `expo prebuild` per generare l'app nativa.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const {
  getAndroidToolingContext,
  getGradleWrapperCommand,
} = require('./scripts/android-tooling.cjs');

const androidContext = getAndroidToolingContext();
const avdName = androidContext.avdName || 'Pixel_5_API_34';
const gradleWrapper = getGradleWrapperCommand();

module.exports = {
  // Config API aggiornata: usare 'runner' invece di testRunner/runnerConfig deprecati
  runner: {
    type: 'jest',
    configPath: 'src/modules/homepage/price/__tests__/e2e/jest.config.js',
    jest: {
      setupTimeout: 120000,
    },
  },
  apps: {
    'android.emu.debug': {
      type: 'android.apk',
      build: `cd android && ${gradleWrapper} assembleDebug assembleAndroidTest -DtestBuildType=debug`,
      binaryPath: 'android/app/build/outputs/apk/debug/app-debug.apk',
      testBinaryPath: 'android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk',
      device: {
        avdName,
      },
    },
  },
  devices: {
    emulator: {
      type: 'android.emulator',
      device: {
        avdName,
      },
    },
  },
  configurations: {
    'android.emu.debug': {
      device: 'emulator',
      app: 'android.emu.debug',
    },
  },
};
