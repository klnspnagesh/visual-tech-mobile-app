import {StyleSheet} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  CustModal,
  FlexProps,
  alignProps,
  SearchDimensions,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {COM_TAB} from '../../../utils/constants';

/** below line is useful for another functionality dont remove it */
// import { Varaitions } from '../../../utils/constants';
// const windowWidth = Dimensions.get('window').width;
// const windowHeight = Dimensions.get(Varaitions.WINDOW).height;

export const CommunicationRenderItemStyle = StyleSheet.create({
  openchatText: {
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  openChatButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
  },
  authorText: fontSize => ({
    marginLeft: 5,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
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
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  conversationName: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  rowAlign: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.FLEXSTART,
  },
  rowViewWithSpace: {
    alignItems: alignProps.FLEXSTART,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  covJustCon: {
    width: SearchDimensions.WIDTH98,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    marginLeft: 10,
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
    height: 50,
    alignSelf: alignProps.ITEMSCENTER,
    paddingHorizontal: page === COM_TAB ? 10 : 5,
    justifyContent: alignProps.ITEMSCENTER,
    width: CustModal.CALLCHATLOCHEIGHT,
    /** below line is useful for another functionality dont remove it */
    // page === COM_TAB ? (windowWidth * 95) / 100 : windowWidth,
  }),
  userIconStyle: iconSize => ({
    width: increaseIconSize(35, iconSize),
    height: increaseIconSize(35, iconSize),
  }),
  smallIconStyle: iconSize => ({
    width: increaseIconSize(8, iconSize),
    height: increaseIconSize(10, iconSize),
  }),

  lastMessageStyle: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
});
