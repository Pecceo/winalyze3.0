#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const ANDROID_DIR = path.join(REPO_ROOT, 'android');
const APP_JSON_PATH = path.join(REPO_ROOT, 'app.json');
const ANDROID_LOCAL_PROPERTIES_PATH = path.join(ANDROID_DIR, 'local.properties');

function commandExists(command) {
  const locator = process.platform === 'win32' ? 'where' : 'which';
  const result = spawnSync(locator, [command], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });

  if (result.status !== 0) return null;
  const lines = String(result.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines[0] || null;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readAndroidPackageName() {
  try {
    const appJson = readJson(APP_JSON_PATH);
    return appJson?.expo?.android?.package || null;
  } catch {
    return null;
  }
}

function readSdkRootFromLocalProperties() {
  if (!fs.existsSync(ANDROID_LOCAL_PROPERTIES_PATH)) return null;
  const content = fs.readFileSync(ANDROID_LOCAL_PROPERTIES_PATH, 'utf8');
  const match = content.match(/^sdk\.dir=(.+)$/m);
  if (!match) return null;
  return match[1].trim().replace(/\\\\/g, '\\');
}

function resolveSdkRoot() {
  const candidates = [
    process.env.ANDROID_SDK_ROOT,
    process.env.ANDROID_HOME,
    readSdkRootFromLocalProperties(),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }

  return candidates[0] || null;
}

function resolveToolPath(toolName, sdkRoot) {
  if (toolName === 'adb' && sdkRoot) {
    const adbPath = path.join(
      sdkRoot,
      'platform-tools',
      process.platform === 'win32' ? 'adb.exe' : 'adb',
    );
    if (fs.existsSync(adbPath)) return adbPath;
  }

  if (toolName === 'emulator' && sdkRoot) {
    const emulatorPath = path.join(
      sdkRoot,
      'emulator',
      process.platform === 'win32' ? 'emulator.exe' : 'emulator',
    );
    if (fs.existsSync(emulatorPath)) return emulatorPath;
  }

  if (toolName === 'java') {
    if (process.env.JAVA_HOME) {
      const javaPath = path.join(
        process.env.JAVA_HOME,
        'bin',
        process.platform === 'win32' ? 'java.exe' : 'java',
      );
      if (fs.existsSync(javaPath)) return javaPath;
    }
  }

  return commandExists(toolName);
}

function runSync(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  });
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function listAvds(emulatorPath) {
  if (!emulatorPath) return [];
  const result = runSync(emulatorPath, ['-list-avds']);
  if (result.status !== 0) return [];
  return String(result.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function listAdbDevices(adbPath) {
  if (!adbPath) return [];
  const result = runSync(adbPath, ['devices']);
  if (result.status !== 0) return [];
  return String(result.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('List of devices attached'))
    .map((line) => {
      const [serial, state] = line.split(/\s+/);
      return { serial, state: state || 'unknown' };
    });
}

function resolveAvdName(availableAvds) {
  const requested = process.env.ANDROID_AVD_NAME?.trim();
  if (requested && availableAvds.includes(requested)) return requested;

  const preferred = ['detox_api35', 'Pixel_5_API_34'];
  for (const candidate of preferred) {
    if (availableAvds.includes(candidate)) return candidate;
  }

  if (requested) return requested;
  if (availableAvds.length === 1) return availableAvds[0];
  return availableAvds[0] || null;
}

function getGradleWrapperCommand() {
  return process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
}

function getAndroidToolingContext() {
  const sdkRoot = resolveSdkRoot();
  const adbPath = resolveToolPath('adb', sdkRoot);
  const emulatorPath = resolveToolPath('emulator', sdkRoot);
  const javaPath = resolveToolPath('java', sdkRoot);
  const appId = readAndroidPackageName();
  const availableAvds = listAvds(emulatorPath);
  const avdName = resolveAvdName(availableAvds);
  const devices = listAdbDevices(adbPath);

  return {
    sdkRoot,
    adbPath,
    emulatorPath,
    javaPath,
    appId,
    availableAvds,
    avdName,
    devices,
  };
}

function printDoctor() {
  const ctx = getAndroidToolingContext();

  const rows = [
    ['JAVA_HOME', process.env.JAVA_HOME || 'missing'],
    ['sdkRoot', ctx.sdkRoot || 'missing'],
    ['java', ctx.javaPath || 'missing'],
    ['adb', ctx.adbPath || 'missing'],
    ['emulator', ctx.emulatorPath || 'missing'],
    ['appId', ctx.appId || 'missing'],
    ['availableAvds', ctx.availableAvds.length ? ctx.availableAvds.join(', ') : 'none'],
    ['resolvedAvd', ctx.avdName || 'none'],
    [
      'devices',
      ctx.devices.length ? ctx.devices.map((d) => `${d.serial}:${d.state}`).join(', ') : 'none',
    ],
    ['gradleWrapper', getGradleWrapperCommand()],
  ];

  console.log('Android tooling doctor');
  console.log('');
  for (const [label, value] of rows) {
    console.log(`${label}: ${value}`);
  }

  console.log('');
  console.log('Recommended next steps:');
  console.log('1. npm run android:emulator:start');
  console.log('2. npm run android:device:wait');
  console.log('3. npm run android');
  console.log('4. npm run android:app:clear  # before cold runs');
}

function ensureTool(name, value) {
  if (!value) {
    throw new Error(`Required tool not found: ${name}`);
  }
}

function startEmulator() {
  const ctx = getAndroidToolingContext();
  ensureTool('emulator', ctx.emulatorPath);

  if (!ctx.avdName) {
    throw new Error(
      'No Android AVD available. Create one in Android Studio or set ANDROID_AVD_NAME to an existing device.',
    );
  }

  const runningEmulator = ctx.devices.find(
    (device) => device.serial && device.serial.startsWith('emulator-') && device.state === 'device',
  );

  if (runningEmulator) {
    console.log(`Android emulator already running: ${runningEmulator.serial}`);
    return;
  }

  const child = spawn(
    ctx.emulatorPath,
    ['-avd', ctx.avdName, '-netdelay', 'none', '-netspeed', 'full'],
    {
      cwd: REPO_ROOT,
      detached: true,
      stdio: 'ignore',
    },
  );

  child.unref();
  console.log(`Starting Android emulator: ${ctx.avdName}`);
}

function waitForDevice() {
  const ctx = getAndroidToolingContext();
  ensureTool('adb', ctx.adbPath);

  const waitResult = runSync(ctx.adbPath, ['wait-for-device'], { stdio: 'inherit' });
  if (waitResult.status !== 0) {
    throw new Error('adb wait-for-device failed');
  }

  for (let attempt = 1; attempt <= 120; attempt += 1) {
    const bootCompleted = String(
      runSync(ctx.adbPath, ['shell', 'getprop', 'sys.boot_completed']).stdout || '',
    ).trim();
    const devBootComplete = String(
      runSync(ctx.adbPath, ['shell', 'getprop', 'dev.bootcomplete']).stdout || '',
    ).trim();
    const bootAnimationState = String(
      runSync(ctx.adbPath, ['shell', 'getprop', 'init.svc.bootanim']).stdout || '',
    ).trim();

    if (bootCompleted === '1' || devBootComplete === '1' || bootAnimationState === 'stopped') {
      console.log('Android device is fully booted.');
      return;
    }

    sleepSync(1000);
  }

  throw new Error('Android device detected, but boot completion timed out.');
}

function clearAppData() {
  const ctx = getAndroidToolingContext();
  ensureTool('adb', ctx.adbPath);

  if (!ctx.appId) {
    throw new Error('Android package name not found in app.json.');
  }

  const result = runSync(ctx.adbPath, ['shell', 'pm', 'clear', ctx.appId]);
  if (result.status !== 0) {
    const stderr = String(result.stderr || '').trim();
    throw new Error(stderr || `Failed to clear app data for ${ctx.appId}`);
  }

  console.log(String(result.stdout || '').trim() || `Cleared app data for ${ctx.appId}`);
}

function printHelp() {
  console.log('Usage: node scripts/android-tooling.cjs <command>');
  console.log('');
  console.log('Commands:');
  console.log('  doctor           Show Android SDK / AVD / adb status');
  console.log('  list-avds        List available Android Virtual Devices');
  console.log('  start-emulator   Start the resolved Android emulator');
  console.log('  wait-for-device  Wait until adb sees a fully booted device');
  console.log('  clear-app-data   Clear local app data on the connected Android device');
}

function main() {
  const command = process.argv[2] || 'help';

  if (command === 'doctor') {
    printDoctor();
    return;
  }

  if (command === 'list-avds') {
    const ctx = getAndroidToolingContext();
    if (!ctx.availableAvds.length) {
      console.log('No Android AVD found.');
      return;
    }

    for (const avd of ctx.availableAvds) {
      console.log(avd);
    }
    return;
  }

  if (command === 'start-emulator') {
    startEmulator();
    return;
  }

  if (command === 'wait-for-device') {
    waitForDevice();
    return;
  }

  if (command === 'clear-app-data') {
    clearAppData();
    return;
  }

  printHelp();
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error((error && error.message) || String(error));
    process.exit(1);
  }
}

module.exports = {
  getAndroidToolingContext,
  getGradleWrapperCommand,
};
