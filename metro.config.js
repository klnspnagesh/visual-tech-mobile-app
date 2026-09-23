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
    /**
     * Icons drawn from .svg assets scale with the app-wide icon setting, so
     * those files get the wrapper in src/theme/ScaledSvg.js instead of the
     * real package. Scoped to .svg importers on purpose: hand-written
     * react-native-svg code (the chart screens) keeps the real Svg, and the
     * wrapper's own require of 'react-native-svg' is not redirected back onto
     * itself.
     */
    resolveRequest: (context, moduleName, platform) => {
      if (
        moduleName === 'react-native-svg' &&
        context.originModulePath &&
        context.originModulePath.endsWith('.svg')
      ) {
        return {
          type: 'sourceFile',
          filePath: path.resolve(__dirname, 'src/theme/ScaledSvg.js'),
        };
      }
      return context.resolveRequest(context, moduleName, platform);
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
};

module.exports = withRozenite(mergeConfig(defaultConfig, config), { enabled: process.env.WITH_ROZENITE === 'true' ,
  include: ['@rozenite/network-activity-plugin', '@rozenite/sqlite-plugin', '@rozenite/react-navigation-plugin'],

});