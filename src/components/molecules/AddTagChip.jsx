import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {moderateScale, scale} from '../../utils/Responsive';

/**
 * The grey "Add Tag +" pill that leads a tag row (same look as the inline
 * versions in CustInfo / EquipmentCard). Pass it to DynamicTagRow's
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
    style={styles.chip}>
    <Text style={styles.label}>Add Tag</Text>
    <Icon name={Strings.ADDPLUS} size={theme.iconSize.sm} color={Colors.black} />
  </Pressable>
);

export default React.memo(AddTagChip);

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: moderateScale(20),
    backgroundColor: Colors.TXTINPT,
    paddingVertical: scale(2),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  label: {
    color: Colors.black,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    marginLeft: scale(theme.spacing.xs),
  },
});
