import {StyleSheet} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {formTextStyles} from '../form/form.styles';

/**
 * Shared look for catalog screens (Figma "Catalog Inventory Cards" and
 * "Table Assets - Labor and Parts").
 */
export const catalogColors = {
  border: Colors.TXTINPT,
  link: Colors.LINK,
  text: Colors.black2,
  strongText: Colors.black3,
  active: Colors.green,
  inactive: Colors.gray6,
  accent: Colors.FAB_BTNCOLOR,
  surface: Colors.white,
};

export const catalogTextStyles = StyleSheet.create({
  // Figma "Sub" - 14 / 20
  body: {
    ...formTextStyles.sub,
    color: catalogColors.text,
  },
  // Figma "Sub Underlined" in the link colour
  link: {
    ...formTextStyles.sub,
    color: catalogColors.link,
    textDecorationLine: 'underline',
  },
  // Figma "Sub Bold"
  bodyBold: {
    ...formTextStyles.sub,
    fontFamily: theme.fontFamily.bold,
    color: catalogColors.strongText,
  },
  // Figma "Tag" - 10 / 16
  tag: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xxs,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: catalogColors.strongText,
  },
  // Figma "Tag Bold"
  tagBold: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xxs,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  // Figma "Sectional" - 16 / 24
  sectional: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.base,
    lineHeight: 24,
    letterSpacing: 0.15,
    color: catalogColors.text,
  },
});
