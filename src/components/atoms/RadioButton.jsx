import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import Colors from '../../utils/Colors';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {useSurfaceTint} from '../../theme/SurfaceTint';
import {neutralInkTone} from '../../theme/themeColors';

// In-house replacement for react-native-simple-radio-button (unmaintained).

const DEFAULT_OUTER_SIZE = 23;
const DEFAULT_INNER_SIZE = 20;

/**
 * The radio circle on its own: an outlined ring with a filled dot when selected.
 * The ring follows the icon size setting, and its neutral ink is repainted to
 * read on a tinted (dark) body, the same as neutral text.
 */
export const RadioIndicator = ({
  selected = false,
  outerSize = DEFAULT_OUTER_SIZE,
  innerSize = DEFAULT_INNER_SIZE,
  borderWidth = 1,
  color = Colors.black3,
  style,
}) => {
  // Re-render when the text/icon size setting changes (scaleIconBox reads it live).
  useFontSize();
  const surfaceTint = useSurfaceTint();
  // Only neutral ink is repainted; a coloured ring keeps its meaning.
  const ink =
    surfaceTint && neutralInkTone(color) === 'dark' ? surfaceTint.color : color;
  const outer = scaleIconBox(outerSize);
  const inner = scaleIconBox(innerSize);

  return (
    <View
      style={[
        styles.ring,
        {
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          borderWidth,
          borderColor: ink,
        },
        style,
      ]}>
      {selected ? (
        <View
          style={{
            width: inner,
            height: inner,
            borderRadius: inner / 2,
            backgroundColor: ink,
          }}
        />
      ) : null}
    </View>
  );
};

/**
 * A pressable radio option: the indicator followed by its label (children).
 * `testID` is also used as the accessibilityLabel unless one is given, per the
 * visual-tech-appium contract.
 */
const RadioButton = ({
  selected = false,
  onPress,
  disabled = false,
  testID,
  accessibilityLabel,
  style,
  indicatorWrapStyle,
  indicatorStyle,
  outerSize,
  innerSize,
  borderWidth,
  color,
  children,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    testID={testID}
    accessible={true}
    accessibilityLabel={accessibilityLabel ?? testID}
    accessibilityRole="radio"
    accessibilityState={{checked: !!selected, disabled: !!disabled}}
    style={[styles.row, style]}>
    <View style={[styles.indicatorWrap, indicatorWrapStyle]}>
      <RadioIndicator
        selected={selected}
        outerSize={outerSize}
        innerSize={innerSize}
        borderWidth={borderWidth}
        color={color}
        style={indicatorStyle}
      />
    </View>
    {children}
  </Pressable>
);

export default React.memo(RadioButton);

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center'},
  indicatorWrap: {flexShrink: 0, alignSelf: 'stretch', justifyContent: 'center'},
  ring: {justifyContent: 'center', alignItems: 'center', alignSelf: 'center'},
});
