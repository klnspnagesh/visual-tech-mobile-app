import {StyleSheet} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';

/**
 * Shared look for every control in the form kit, taken from the Figma
 * "Self Text Field" / "Drop Down" / "Contact Cards" components.
 *
 * Text, lineHeight and .svg icons follow the user's Adjust Icon/Text setting
 * through the global wrappers. Layout metrics scale with the device.
 */
export const formColors = {
  label: Colors.black3,
  value: Colors.black2,
  placeholder: Colors.PLACEHOLDERGRAY,
  border: Colors.TXTINPT,
  error: Colors.red,
  disabledBackground: Colors.gray6_5,
  surface: Colors.white,
};

export const formTextStyles = StyleSheet.create({
  // Figma "Sub" - 14 / 20, letter spacing 0.1
  sub: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  // Figma "Header Bold" - 18 / 28, letter spacing 0.15
  headerBold: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    lineHeight: 28,
    letterSpacing: 0.15,
    color: Colors.black3,
  },
});

export default StyleSheet.create({
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    padding: scale(theme.spacing.sm),
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: formColors.surface,
  },
  fieldBoxError: {
    borderColor: formColors.error,
  },
  fieldBoxDisabled: {
    backgroundColor: formColors.disabledBackground,
  },
  valueText: {
    ...formTextStyles.sub,
    flex: 1,
    color: formColors.value,
  },
  placeholderText: {
    color: formColors.placeholder,
  },
  // Holds a field's TextInput and its InputPlaceholder overlay; takes the
  // row's width like valueText does.
  inputWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    justifyContent: 'center',
  },
  // valueText's flex: 1 is for the row; inside the column inputWrap it would
  // size the input from a zero basis, so it takes its content height instead.
  inputInWrap: {
    flex: 0,
  },
  // InputPlaceholder insets its text 4pt for the EditText's native padding,
  // which these inputs strip; widening its frame by that lines it up again.
  placeholderFrame: {
    ...StyleSheet.absoluteFillObject,
    left: -4,
    right: -4,
  },
});
