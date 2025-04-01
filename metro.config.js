const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const defaultConfig = getDefaultConfig(__dirname);

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
process.env.MY_ENV = process.env.MY_ENV || 'dev';
const config = {
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false, // Disabling experimental import support
        inlineRequires: false, // Enabling inline requires for faster startup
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
  },
  resolver: {
    assetExts: [...defaultConfig.resolver.assetExts, 'json', 'ttf', 'otf'],
    sourceExts: [...defaultConfig.resolver.sourceExts, 'ts', 'tsx', 'json'],
  },
  resetCache: true,
};

module.exports = mergeConfig(defaultConfig, config);
