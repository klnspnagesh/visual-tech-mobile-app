import {Platform, StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FlexProps,
  alignProps,
  JustifyContentProps,
  FontWeight,
  increaseFontSize,
  FontsValues,
} from '../../utils/Values';
import {Varaitions, WINDOWWIDTH} from '../../utils/constants';

export const WorkflowLatestStyles = StyleSheet.create({
  mainBorderView: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    // marginTop: 5,
    paddingHorizontal: 5,
    borderRadius: 8,
    backgroundColor: Colors.white,
    width: '100%',
    paddingBottom: Platform.OS === 'ios' ? 10 : 0,
  },
  SubmainBorderView: {
    // marginTop: 5,
    paddingHorizontal: 5,
    borderRadius: 8,
    // backgroundColor: 'red',
    width: '100%',
  },

  StepType: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray10,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
  }),
  ImageNameView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    flex: 1,
  },
  nameTextView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width:0.6*WINDOWWIDTH,
    // width:
    //   orientation === Varaitions.LANDSCAPE
    //     ? WINDOWWIDTH
    //     : (WINDOWWIDTH * 45) / 100,
    paddingHorizontal: 3,
    // alignItems: 'center',
    // backgroundColor: 'red',
    // marginTop: 2,
  }),
  StepName: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: FontWeight.BOLD,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    textAlignVertical: 'center'
    // marginTop: 8,
  }),

  StepImgName: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: FontWeight.BOLD,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    marginTop: 12,
  }),
  instructionStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontWeight: FontWeight.BOLD,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  Required: {
    fontSize: 12,
    paddingHorizontal: 7,
    color: Colors.gray5,
    fontFamily: FontsFamily.SOFIAPRO,
  },
  CustHeading: {
    fontSize: 12,
    paddingHorizontal: 7,
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPRO,
  },
  txtInptStylenew: {
    width: WINDOWWIDTH,
    paddingVertical: 0,
  },
  NotifHeading: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    paddingHorizontal: 7,
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPRO,
  }),
  descView: {marginTop: 4},
  descTxt: fontSize => ({
    letterSpacing: 0.5,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.details,
  }),
  noNotes: {
    textAlign: 'center',
  },
  addnoteMediaView: {
    marginTop: 5,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  AddNoteView: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 36,
    width: 151,
    borderWidth: 1,
    borderColor: Colors.black3,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  ViewForm: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 36,
    width: 100,
    borderWidth: 1,
    borderColor: Colors.black3,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  ViewAddNoteForm: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 36,
    width: 100,
    borderWidth: 1,
    borderColor: Colors.black3,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  AddMediaView: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 36,
    width: 151,
    borderWidth: 1,
    borderColor: Colors.black,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 7,
    backgroundColor: Colors.inptContainerColor,
  },
  AddNoteTxt: {
    fontSize: 12,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPRO,
  },
});
