import {StyleSheet} from 'react-native';
import {theme} from '../../../theme';
import {
  CustModal,
  FlexProps,
  alignProps,
  SearchDimensions,
  JustifyContentProps,
  scaleIconBox,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {COM_TAB} from '../../../utils/constants';

export const CommunicationRenderItemStyle = StyleSheet.create({
  openChatButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
  },
  authorText: fontSize => ({
    marginLeft: 5,
    fontSize: theme.fontSize.xs,
    color: Colors.details,
    fontFamily: theme.fontFamily.medium,
    // Single-line labels sit in rows; without this they keep their full
    // width at a large text size and run under the date.
    flexShrink: 1,
  }),
  authorTextWidth: {
    width: SearchDimensions.WIDTH60,
  },
  margView: {marginTop: 2},
  secRowAlign: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  convDateText: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.details,
    fontFamily: theme.fontFamily.bold,
  }),
  conversationName: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    flexShrink: 1,
  }),
  rowAlign: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.FLEXSTART,
  },
  rowViewWithSpace: {
    flexShrink: 1,
    alignItems: alignProps.FLEXSTART,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  covJustCon: {
    width: SearchDimensions.WIDTH98,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    marginLeft: 10,
    // At a large text size the date drops below the name instead of
    // overlapping it.
    flexWrap: 'wrap',
  },
  converstaionAlignVIew: {
    alignSelf: alignProps.ITEMSCENTER,
    justifyContent: alignProps.ITEMSCENTER,
  },
  conversationInnerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignSelf: alignProps.ITEMSCENTER,
    justifyContent: alignProps.FLEXSTART,
    width: SearchDimensions.WIDTH2,
  },
  conversationMainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    width: CustModal.CALLCHATLOCHEIGHT,
    borderBottomWidth: 1,
    borderColor: Colors.gray4,
    paddingBottom: 8,
  },
  coversationCardView: page => ({
    marginBottom: 10,
    minHeight: 50,
    alignSelf: alignProps.ITEMSCENTER,
    paddingHorizontal: page === COM_TAB ? 10 : 5,
    justifyContent: alignProps.ITEMSCENTER,
    width: CustModal.CALLCHATLOCHEIGHT,
  }),
  userIconStyle: iconSize => ({
    width: scaleIconBox(35),
    height: scaleIconBox(35),
  }),
  smallIconStyle: iconSize => ({
    width: scaleIconBox(8),
    height: scaleIconBox(10),
  }),

  lastMessageStyle: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
});
