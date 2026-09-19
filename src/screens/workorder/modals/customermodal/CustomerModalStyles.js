import { StyleSheet } from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  CustModal,
  paddingValues,
  JustifyContentProps,
  FlexProps,
  scaleIconBox,
} from '../../../../utils/Values';
import {
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../../utils/constants';

export const CustomerModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 10,
    // alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },

  viewAlign1: orientation => ({
    justifyContent: 'space-between',
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 60) / 100
        : (WINDOWWIDTH * 95) / 100,
    alignSelf: 'center',
    backgroundColor: 'white',
    borderRadius: 8,
  }),

  customerviewAlign1: orientation => ({
    justifyContent: 'space-between',
    width:
      orientation === Varaitions.LANDSCAPE
        ? '60%'
        : (WINDOWWIDTH * 95) / 100,
    alignSelf: 'center',
    // backgroundColor: 'red',
    borderRadius: 8,
  }),

  newView: orientation => ({
    justifyContent: 'space-between',
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 60) / 100
        : (WINDOWWIDTH * 95) / 100,
    alignSelf: 'center',
    backgroundColor: 'white',
    borderRadius: 8,
  }),

  viewAlign2: orientation => ({
    backgroundColor: '#fff',
    borderRadius: 5,
    paddingTop: 4,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 60) / 100
        : (WINDOWWIDTH * 95) / 100,
    alignSelf: 'center',
    // height: 50,
    // height: WINDOWHEIGHT,
  }),
  customerviewAlign2: orientation => ({
    paddingHorizontal: 10,
    backgroundColor: 'white',
    borderRadius: 5,
    paddingTop: 4,
    width:
      orientation === Varaitions.LANDSCAPE
        ? '100%'
        : (WINDOWWIDTH * 95) / 100,
  }),

  viewAlign3: orientation => ({
    // display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
    width: orientation === Varaitions.LANDSCAPE ? '90%' : '100%',
  }),

  viewAlignNOte3: orientation => ({
    // display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
    width: '100%',
  }),
  viewAlign3: orientation => ({
    // display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
    width: '97%',
  }),

  viewAligncustomer3: orientation => ({
    // display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
    // width: orientation === Varaitions.LANDSCAPE ? '90%' : '100%',
  }),

  viewAlign33: orientation => ({
    justifyContent: 'space-between',
    flexDirection: 'row',
    paddingHorizontal: orientation === Varaitions.LANDSCAPE ? 10 : 5,
  }),

  fisrtView: orientation => ({
    flexDirection: 'row',
    width: '85%',
  }),

  fisrttechnicianView: orientation => ({
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
  }),
  modalView: {
    margin: 20,
    backgroundColor: Colors.white,
    marginTop: 10,
    shadowColor: Colors.shadow,
    height: CustModal.HEIGHT,
    width: CustModal.WIDTH,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 2,
  },
  ImageGalleryView: {
    padding: paddingValues.PADDING_10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  contactUserPic: iconSize => ({
    marginTop: 3,
    height: scaleIconBox(theme.iconSize.px26),
    width: scaleIconBox(theme.iconSize.px26),
    borderRadius: 20,
  }),
  custdescTxtStyle: {
    letterSpacing: theme.letterSpacing.tight,
    paddingHorizontal: 10,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    bottom: 10,
    marginBottom: 10,
  },
  ImageGallerytxt: (fontSize, orientation) => ({
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    paddingLeft: 5,
     flexShrink: 1, 
    // width:
    //   orientation === Varaitions.LANDSCAPE
    //     ? 'auto'
    //     : (WINDOWWIDTH * 70) / 100,
    marginTop: 5,
  }),

  techWidth: (orientation) => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? '90%'
        : '88%',
  }),

  ImageTechGallerytxt: (fontSize, orientation) => ({
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    paddingLeft: 5,
  }),
  closeIcon: iconSize => ({
    height: scaleIconBox(theme.iconSize.base),
    width: scaleIconBox(theme.iconSize.base),
  }),
  closestepsIcon: iconSize => ({
    height: scaleIconBox(theme.iconSize.base),
    width: scaleIconBox(theme.iconSize.base),
    position: 'absolute',
    // right: -40,
  }),
  locationIcon: {
    height: 15,
    width: 15,
  },
  custImage: iconSize => ({
    height: scaleIconBox(theme.iconSize.xl),
    width: scaleIconBox(theme.iconSize.xl),
    marginTop: 2,
  }),
    custavatarImage: iconSize => ({
    height: scaleIconBox(theme.iconSize.xl),
    width: scaleIconBox(theme.iconSize.xl),
    marginTop: 2,
    borderRadius:15
  }),
  footerView: {
    width: '100%',
    height: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callView: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderRightWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  calltxtStyle: {
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.tight,
  },
  chatViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  chatTxtStyle: {
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.tight,
  },
  locationViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  locationTxtStyle: {
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.tight,
  },
   fisrttechnicianView: orientation => ({
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
  }),
   techWidth: (orientation) => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? '90%'
        : '88%',
  }),
  ImageTechGallerytxt: (fontSize, orientation) => ({
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    paddingLeft: 5,
  }),
 
});
