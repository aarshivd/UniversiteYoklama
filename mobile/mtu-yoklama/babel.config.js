module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',                // ← preset olarak burada olmalı
    ],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './src',
            '@components': './src/components',
            '@hooks': './src/hooks',
            '@services': './src/services',
            '@screens': './src/screens',
            '@store': './src/store',
            '@theme': './src/theme',
            '@types': './src/types',
            '@utils': './src/utils',
            '@constants': './src/constants',
            '@assets': './src/assets',
            '@config': './src/config',
          },
        },
      ],
      'react-native-reanimated/plugin',   // en sonda kalmalı
    ],
  };
};