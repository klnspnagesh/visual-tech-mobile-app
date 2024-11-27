/**
 * Metro configuration for React Native
//  * https://github.com/facebook/react-native
//  *
//  * @format
//  */

// module.exports = {
//   transformer: {
//     getTransformOptions: async () => ({
//       transform: {
//         experimentalImportSupport: false,
//         inlineRequires: true,
//       },
//     }),
//   },
// };
const { getDefaultConfig } = require('metro-config');

module.exports = (async () => {
  const defaultConfig = await getDefaultConfig();

  return {
    transformer: {
      getTransformOptions: async () => ({
        transform: {
          experimentalImportSupport: false,
          inlineRequires: true,
        },
      }),
      // Add custom minifierConfig to preserve class names and function names
      minifierConfig: {
        keep_classnames: true, // Preserve class names
        keep_fnames: true,     // Preserve function names
        mangle: {
          keep_classnames: true,
          keep_fnames: true,
        },
      },
    },
    resolver: {
      assetExts: [...defaultConfig.resolver.assetExts],
      sourceExts: [...defaultConfig.resolver.sourceExts],
    },
  };
})();

