const { withRozenite } = require('@rozenite/metro');
const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const defaultConfig = getDefaultConfig(__dirname);

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
process.env.MY_ENV = process.env.MY_ENV || 'dev';
const config = {
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false, // Disabling experimental import support
        inlineRequires: true, // Enabling inline requires for faster startup
      },
    }),
    minifierConfig: {
      keep_classnames: true, // Preserve class names during minification
      keep_fnames: true, // Preserve function names during minification
      mangle: {
        keep_classnames: true,
        keep_fnames: true,
      },
      compress: false, // Disable compression
      // properties: {
      //   keep_quoted: true, // Preserve quoted object properties
      // },
    },
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
  },
  resolver: {
    extraNodeModules: {
      'rn-fetch-blob': path.resolve(__dirname, 'node_modules/react-native-blob-util'),
    },
    assetExts: [
      ...defaultConfig.resolver.assetExts.filter(ext => ext !== 'svg'),
      'ttf',
      'otf',
      'json',
    ],
    sourceExts: [
      ...defaultConfig.resolver.sourceExts,
      'ts',
      'tsx',
      'json',
      'svg',
    ],
  },
  resetCache: true,
};

module.exports = withRozenite(mergeConfig(defaultConfig, config), { enabled: process.env.WITH_ROZENITE === 'true' ,
  include: ['@rozenite/network-activity-plugin', '@rozenite/sqlite-plugin', '@rozenite/react-navigation-plugin'],

});