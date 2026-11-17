import { StyleSheet } from 'react-native';
import Colors from '../../../../../utils/Colors';
import { theme } from '../../../../../theme';

export const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingTop: 0,
    paddingBottom: 0,
  },
  fieldLabel: {
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: theme.fontSize.base,
    marginVertical: 4,
  },
  dropdownWrapper: {
    marginBottom: 12,
  },
  dropdownPlaceholder: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.Placeholder,
  },
  dropdownSelectedText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
  dropdownIcon: {
    fontSize: theme.fontSize.lg,
    color: Colors.gray6,
  },
  dropdownItemText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
  colorsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // The "Use default colors" switch drops below the title at a large text size.
    flexWrap: 'wrap',
    rowGap: 4,
    marginTop: 8,
  },
  colorsHeaderTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black,
  },
  useDefaultColorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  useDefaultColorsLabel: {
    flexShrink: 1,
    marginRight: 8,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.black,
  },
  colorFieldWrapper: {
    marginTop: 8,
  },
  colorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  colorBoxDisabled: {
    backgroundColor: Colors.gray6_5,
  },
  colorSwatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.gray5,
    marginRight: 10,
    flexShrink: 0,
  },
  colorHexText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
  },
  colorHexTextDisabled: {
    color: Colors.gray4,
  },
  subheading: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black,
    textDecorationLine: 'underline',
    marginTop: 10,
    marginBottom: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  toggleTextBlock: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    paddingRight: 12,
  },
  toggleTitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
    color: Colors.black,
  },
  toggleSubtitle: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray3,
    marginTop: 2,
  },
  toggleSwitch: {
    flexShrink: 0,
  },
});
