import {StyleSheet} from 'react-native';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {scale} from '../../../../utils/Responsive';
import {formTextStyles} from '../../../../components/form';

const ITEM_WIDTH = 202;

/**
 * Shared by the Edit Proposals dropdowns (add items, show as, line menu),
 * from Figma "Add Items Bttn" / "Web Overlays OG": Sub regular labels in the
 * primary text colour, 24 icons with a 12 gap, 8 x 6 item padding, and a grey
 * circle behind the trigger while open.
 */
export default StyleSheet.create({
  item: {
    minWidth: scale(ITEM_WIDTH),
    gap: scale(theme.spacing.md),
    paddingHorizontal: scale(theme.spacing.sm),
    paddingVertical: scale(6),
  },
  itemLabel: {
    ...formTextStyles.sub,
    color: Colors.black3,
  },
  openTrigger: {
    backgroundColor: Colors.TXTINPT,
    borderRadius: theme.iconSize.base,
  },
});
