module.exports = {
  preset: 'react-native',
  // The react-native preset only transforms .js/.ts/.tsx; src/ is mostly
  // .jsx, so .jsx is added here (with the preset's asset transformer, which
  // a `transform` key would otherwise replace).
  // SVG icons are imported as components, often without the extension
  // (Metro resolves .svg through react-native-svg-transformer).
  moduleFileExtensions: ['js', 'jsx', 'ts', 'tsx', 'json', 'svg'],
  moduleNameMapper: { '\\.svg$': '<rootDir>/__mocks__/svgMock.js' },
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
    '^.+\\.(bmp|gif|jpg|jpeg|mp4|png|psd|webp)$': require.resolve(
      'react-native/jest/assetFileTransformer.js',
    ),
  },
  // The react-native preset only transforms react-native itself, so any
  // dependency shipping untranspiled ESM ("export {...}") blows up on import.
  // @react-navigation and react-native-mmkv both do, as do the scoped native
  // SDKs below.
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(?:jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-[^/]+|@shopify/[^/]+|@compdfkit_pdf_sdk|@d11|@kesha-antonov|@notifee|@gorhom|@rozenite)/',
  ],
};
