import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme, Surface, useThemeColors} from '../../theme';
// import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {moderateScale, scale} from '../../utils/Responsive';


export const AddTagFace = ({style, textStyle, label = 'Add Tag', ...viewProps}) => {
  const themeColors = useThemeColors();
  return (
    <View {...viewProps} style={[style, {backgroundColor: themeColors.header}]}>
      <Surface color={themeColors.header}>
        <Text style={[textStyle, {color: themeColors.headerText}]}>{label}</Text>
        <Icon
          name={Strings.ADDPLUS}
          size={theme.iconSize.sm}
          color={themeColors.headerText}
        />
      </Surface>
    </View>
  );
};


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
