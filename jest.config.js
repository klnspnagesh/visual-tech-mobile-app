module.exports = {
  preset: 'react-native',
  // The react-native preset only transforms react-native itself, so any
  // dependency shipping untranspiled ESM ("export {...}") blows up on import.
  // @react-navigation and react-native-mmkv both do.
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(?:jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-[^/]+|@shopify/[^/]+)/',
  ],
};
