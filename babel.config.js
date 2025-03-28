module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-reanimated/plugin',
    [
      'transform-inline-environment-variables',
      {
        include: ['MY_ENV'], // Ensure MY_ENV is included in the JavaScript bundle
      },
    ],
  ],
};
