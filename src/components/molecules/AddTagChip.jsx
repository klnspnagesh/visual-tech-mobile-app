import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme, useThemeColors} from '../../theme';
// import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {moderateScale, scale} from '../../utils/Responsive';

/**
 * The "Add Tag +" pill: label and plus icon. Same as web's .add-tag-btn, it
 * is filled with the tenant's header colour (color_secondary) and its label
 * and icon are the contrast text colour for it (src/theme/themeColors.js).
 *
 * The inline add-tag buttons (CustInfo, EquipmentCard, ...) keep their own
 * Pressable and testID and draw this inside it, passing their own pill and
 * label styles; any other View props (pointerEvents) pass through.
 * `label` reuses the same pill for other "+" buttons (Add Technician).
 */
export const AddTagFace = ({style, textStyle, label = 'Add Tag', ...viewProps}) => {
  const themeColors = useThemeColors();
  return (
    <View {...viewProps} style={[style, {backgroundColor: themeColors.header}]}>
      <Text style={[textStyle, {color: themeColors.headerText}]}>{label}</Text>
      <Icon
        name={Strings.ADDPLUS}
        size={theme.iconSize.sm}
        color={themeColors.headerText}
      />
    </View>
  );
};

/**
 * The "Add Tag +" pill that leads a tag row. Pass it to DynamicTagRow's
 * leadingComponent.
 */
const AddTagChip = ({onPress, disabled = false, testID}) => (
  <Pressable
    testID={testID}
    accessible={true}
    accessibilityLabel={testID}
    accessibilityRole="button"
    disabled={disabled || !onPress}
    onPress={onPress}
    style={styles.pressable}>
    <AddTagFace style={styles.chip} textStyle={styles.label} />
    {/* <Text style={styles.label}>Add Tag</Text> */}
    {/* <Icon name={Strings.ADDPLUS} size={theme.iconSize.sm} color={Colors.black} /> */}
  </Pressable>
);

export default React.memo(AddTagChip);

const styles = StyleSheet.create({
  // The touch target hugs the pill, as when the pill style sat here.
  pressable: {
    alignSelf: 'flex-start',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: moderateScale(20),
    // backgroundColor: Colors.TXTINPT, - AddTagFace paints the header colour.
    paddingVertical: scale(2),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  label: {
    // color: Colors.black, - AddTagFace uses the header's text colour.
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    marginLeft: scale(theme.spacing.xs),
  },
});
