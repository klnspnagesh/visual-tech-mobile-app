/**
 * =========================================================
 * APP-WIDE TEXT / ICON SCALING - INSTALL
 * =========================================================
 *
 * Replaces react-native's Text and TextInput exports with the scaling
 * wrappers. Imported at the very top of index.js, before anything renders.
 *
 * React Native builds its public exports as an object literal of lazy
 * getters, which are configurable, so they can be redefined here. Screens
 * read `Text` off that object at render time, so all 251 files that use a raw
 * <Text> pick the wrapper up without being touched - and so do the icon
 * libraries, which draw their glyphs as <Text>.
 */

const ReactNative = require('react-native');
const { makeScaledText, makeScaledTextInput } = require('./ScaledText');
const { makeSurfacePainted, withSurfaceTintReset } = require('./SurfaceTint');

const patchExport = (name, wrap) => {
  const descriptor = Object.getOwnPropertyDescriptor(ReactNative, name);

  if (!descriptor || descriptor.configurable === false) {
    console.warn(
      `[installScaling] react-native's ${name} export cannot be replaced; ` +
        'text and icon scaling will not apply. This means React Native ' +
        'changed how it declares its exports - see src/theme/installScaling.js.',
    );
    return;
  }

  // Reading it here runs the original lazy getter once and gives us the real
  // component to wrap.
  const Base = ReactNative[name];
  const Scaled = wrap(Base);

  Object.defineProperty(ReactNative, name, {
    configurable: true,
    enumerable: true,
    get: () => Scaled,
  });
};

patchExport('Text', makeScaledText);
patchExport('TextInput', makeScaledTextInput);
// Not scaling: the tenant body colour, app-wide like web's --bodycolor (see
// SurfaceTint.js). White backgrounds take the body colour and the ink inside
// any filled element reads on it. A dialog drops the opening screen's tint.
patchExport('Modal', withSurfaceTintReset);
const paint = styleProps => Base => makeSurfacePainted(Base, styleProps);
[
  'View',
  'Pressable',
  'TouchableOpacity',
  'TouchableHighlight',
  // Not SafeAreaView: deprecated in react-native, and reading its export
  // logs the deprecation. The app uses react-native-safe-area-context's.
  'ImageBackground',
].forEach(name => patchExport(name, paint(['style'])));
// Lists and scrollers paint both their frame and their content box.
['ScrollView', 'FlatList', 'SectionList', 'VirtualizedList', 'KeyboardAvoidingView'].forEach(
  name => patchExport(name, paint(['style', 'contentContainerStyle'])),
);
