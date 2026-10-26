import {StyleSheet} from 'react-native';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {formTextStyles} from '../../../components/form';

// Text styles shared by the Estimate Details sections (Figma Sub / Sub
// Underlined / Sectional Bold).
export default StyleSheet.create({
  text: {
    ...formTextStyles.sub,
    color: Colors.black3,
  },
  secondaryText: {
    ...formTextStyles.sub,
    color: Colors.black2,
  },
  link: {
    ...formTextStyles.sub,
    color: Colors.LINK,
    textDecorationLine: 'underline',
  },
  boldText: {
    fontFamily: theme.fontFamily.bold,
  },
  sectionalBold: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    lineHeight: 24,
    letterSpacing: 0.15,
    color: Colors.black3,
  },
});
