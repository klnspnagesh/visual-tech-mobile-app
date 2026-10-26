import {StyleSheet} from 'react-native';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {moderateScale, scale} from '../../../../utils/Responsive';

export const ICON_HIT_SLOP = {top: 10, bottom: 10, left: 10, right: 10};

// Frame matches WoCard's listPageMainView so both cards sit in one list.
export default StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderColor: Colors.TXTINPT,
    borderRadius: moderateScale(5),
    marginTop: scale(6),
    marginHorizontal: scale(6),
  },
  content: {
    paddingHorizontal: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.xs),
    gap: scale(theme.spacing.xs),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(theme.spacing.sm),
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: theme.letterSpacing.tight,
    color: Colors.black2,
  },
  statusPill: {
    borderWidth: 1,
    borderColor: Colors.green,
    borderRadius: moderateScale(theme.radius.pill),
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.xxs),
    maxWidth: '45%',
  },
  statusText: {
    color: Colors.green,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
  },
  flexText: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  iconRow: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
  },
  line: {
    marginRight: 0,
  },
  stats: {
    marginTop: scale(theme.spacing.xxs),
  },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
  },
  assignmentText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.Icon_black,
  },
});
