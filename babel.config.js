module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['.'],
          alias: {
            '@/core': './src/core',
            '@/modules': './src/modules',
            '@/shared': './src/shared',
            '@/src': './src',
            '@/app': './app',
            '@/app-lib': './src/app-lib',
            '@/assets': './assets',
          },
          extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
