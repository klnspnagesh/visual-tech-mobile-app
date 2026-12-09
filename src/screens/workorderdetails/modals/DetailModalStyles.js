import {Platform, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
} from '../../../utils/Values';
import {Varaitions, WINDOWWIDTH} from '../../../utils/constants';
import { isTablet } from 'react-native-device-info';

export const DetailModalStyles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  wfHeadermodalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.FLEXEND,
    backgroundColor: Colors.modalbgColor,
  },
  searchInput: {
    height: 35,
  },
  wfaddHeadermodalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
 wfHeadercenteredView: orientation => {
  const isIOS = Platform.OS === 'ios';
  const tablet = isTablet();
  const isLandscape = orientation === Varaitions.LANDSCAPE;
 
  const marginTopMap = {
    ios: {
      phone: {
        landscape: -20,
        portrait: 20,
      },
      tablet: {
        landscape: 0,
        portrait: 0,
      },
    },
    android: {
      phone: {
        landscape: 30,
        portrait: 30,
      },
      tablet: {
        landscape: -20,
        portrait: -20,
      },
    },
  };
 
  const platformKey = isIOS ? 'ios' : 'android';
  const deviceKey = tablet ? 'tablet' : 'phone';
  const orientationKey = isLandscape ? 'landscape' : 'portrait';
 
  return {
    flex: 1,
    marginTop: marginTopMap[platformKey][deviceKey][orientationKey],
    marginRight: isIOS && !tablet && isLandscape ? 60 : 10,
  };
},
  AddworkflowcenteredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  wfHeadermodalView: {
    backgroundColor: Colors.white,
   marginTop:Platform.OS === 'ios' || isTablet() ? 50 : 0,
    // paddingVertical: '2%',
    // width: '50%',
    // At least the old half width, growing (up to 90%) to fit its widest row,
    // e.g. the Page Tutorials switch, which didn't fit in a fixed half width.
    minWidth: '50%',
    maxWidth: '90%',
    padding: 7,
    // paddingHorizontal: '3%',
    borderRadius: 10,
  },
  addworkflowHeadermodalView: {
    backgroundColor: Colors.white,
    height: 400,
    width: (WINDOWWIDTH * 85) / 100,
    borderRadius: 10,
    marginTop: 4,
  },
  headertext: {
    fontSize: theme.fontSize.px22,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    paddingTop: 10,
    paddingHorizontal: 10,
    textAlign: alignProps.ITEMSCENTER,
  },
  pswdmodalView: {
    backgroundColor: Colors.white,
    height: 165,
    width: (WINDOWWIDTH * 95) / 100,
    borderRadius: 10,
  },
  DelWfmodalView: {
    backgroundColor: Colors.white,
    height: 140,
    width: (WINDOWWIDTH * 95) / 100,
    borderRadius: 10,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  customButton: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 10,
    width: '43%',
    marginLeft: 10,
    alignSelf: alignProps.SELFCENTER,
    backgroundColor: Colors.bgColor,
    height: 35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  customButton2: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    width: '43%',
    alignSelf: alignProps.SELFCENTER,
    backgroundColor: Colors.bgColor,
    height: 35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  },
  buttonText2: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  completeWoView: {paddingHorizontal: 15, marginTop: 6},
  completeWoTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.xl,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
  },
  deleteWoTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    marginTop: 10,
  },
  deleteWoTxtname: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: 'red',
    marginTop: 10,
  },
  closeImg: {
    height: 20,
    width: 20,
    marginTop: 15,
    marginRight: 10,
  },
  txtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  modalfirstaddnote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertextaddnote: {
    fontSize: theme.fontSize.base,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    paddingTop: 10,
    paddingHorizontal: 10,
    textAlign: alignProps.ITEMSCENTER,
  },
  addnotemodalView: {
    backgroundColor: Colors.white,
    height: 210,
    width: (WINDOWWIDTH * 100) / 100,
    borderRadius: 20,
  },
  attachmediamodalView: {
    backgroundColor: Colors.white,
    height: 400,
    width: (WINDOWWIDTH * 95) / 100,
    borderRadius: 20,
  },
  centeredViewaddnote: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  customButtonaddnote: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 10,
    width: '43%',
    marginLeft: 10,
    alignSelf: alignProps.SELFCENTER,
    backgroundColor: Colors.bgColor,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  addnotecustomButton2: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    width: '43%',
    alignSelf: alignProps.SELFCENTER,
    backgroundColor: Colors.bgColor,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  addnotebuttonText: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  },
  addnotebuttonText2: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  },
  addnotebuttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  customTxtInptView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 15,
  },
  customtxtnptTxt: {
    height: 110,
    width: '90%',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    paddingHorizontal: 10,
    borderRadius: 5,
  },
  closeImgaddnote: {
    height: 20,
    width: 20,
    marginTop: 10,
    marginRight: 15,
  },
  attachmediaIcons: {
    height: 30,
    width: 30,
    marginTop: 10,
    marginRight: 15,
  },
  attachmediacamIcons: {
    height: 23,
    width: 35,
    marginTop: 10,
    marginRight: 15,
  },
  photovideoattachIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  photoVideoAttachView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  photovideoattachTxt: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
  },
  recrdTxt: {
    marginTop: 7,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
    marginRight: 8,
  },

  smallModalView: {
    flexDirection: FlexProps.DIRECTIONROW,
    backgroundColor: Colors.white,
    borderRadius: 5,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    padding: 5,
  },
  smallModalTxt: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    color: Colors.Icon_black,
  },
  sortingViews: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  sortAtoZView: {
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 10,
    height: 32,
    borderWidth: 1,
    borderColor: Colors.searchbgColor,
    width: (WINDOWWIDTH * 80) / 100,
    borderRadius: 5,
  },
  sortTxtView: {
    marginLeft: 10,
    marginTop: 5,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
  },
  sortImg: {marginTop: 1},
  AddView: {
    height: 30,
    width: 80,
    backgroundColor: Colors.blue7,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  cancelView: {
    height: 30,
    width: 80,
    backgroundColor: Colors.grey35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  buttonTxt: {
    color: Colors.white,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.medium,
  },
  AddCancelBtnView: {
    marginTop: 10,
    paddingHorizontal: 20,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  checkboxContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginVertical: 5,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: Colors.searchbgColor,
    borderRadius: 4,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  checkboxSelected: {
    backgroundColor: Colors.blue7,
  },
  tickmark: {
    alignSelf: alignProps.SELFCENTER,
  },
  checkboxTop: {marginTop: 2},
  flowname: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.black,
    color: Colors.black3,
  },
  nameandcheckBoxView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  scrollPadding: {paddingHorizontal: 10},
  scrollMain: {flex: 1},
  searchworkflownameView: {
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 10,
    height: 34,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.searchbgColor,
    width: (WINDOWWIDTH * 80) / 100,
  },
  searchIcon: {marginTop: 3, color: Colors.grey35},
  searchTxt: {marginLeft: 10, marginTop: 5},
  noMatchesFoundText: {
    alignSelf: alignProps.ITEMSCENTER,
    marginTop: 20,
    fontSize: theme.fontSize.base,
    color: Colors.gray,
  },
  headerModal: {
    flexDirection: FlexProps.DIRECTIONROW,
    minHeight: 28,
    alignItems: 'center',
  },
  woheadericon: {marginLeft: 4},
  sharetxt: fontSize => ({
    fontSize: theme.fontSize.base,
    marginLeft: 10,
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    // fontWeight: theme.fontWeight.bold,
    letterSpacing: 0.5,
  }),
  sharecompletedtxt: fontSize => ({
    fontSize: theme.fontSize.px17,
    marginLeft: 6,
    fontFamily: theme.fontFamily.medium,
    // fontWeight: theme.fontWeight.bold,
    letterSpacing: 0.5,
    color: '#ebe9e6',
  }),
  sharetxtcomplete: fontSize => ({
    fontSize: theme.fontSize.base,
    marginLeft: 6,
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    // fontWeight: theme.fontWeight.bold,
    letterSpacing: 0.5,
    color: '#ebe9e6',
  }),
  addIcon: {marginLeft: 4, color: '#585A5B'},
  addCompletedIcon: {marginLeft: 4, color: Colors.gray4},
  headermodalsearchicon: {marginTop: 10, marginLeft: 6},
  iconandText3: {flexDirection: FlexProps.DIRECTIONROW, paddingHorizontal: 4},
  searchImage: {marginTop: 8, marginStart: 2, height: 15, width: 15},
  editText: {
    paddingHorizontal: 4,
    fontSize: theme.fontSize.base,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.details,
    fontWeight: theme.fontWeight.semibold,
    marginTop: 3,
  },
});
