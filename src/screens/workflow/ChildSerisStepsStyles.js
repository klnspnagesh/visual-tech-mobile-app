import {StyleSheet} from 'react-native';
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

export const ChildSerisStepsStyles = StyleSheet.create({
  mainBorderView: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    // paddingHorizontal: 5,
    // backgroundColor: 'red',
    borderRadius: 8,
    // paddingBottom: 5,
    // backgroundColor: Colors.white,
    width: 'auto',
    height: 'auto',
  },

  stepsIconsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // marginRight: 3,
  },
  nameTextView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    // height: 'auto',
    // width: 30,
    // alignSelf: 'center',
    //  backgroundColor: 'red',
    // marginTop: 5,
    // paddingHorizontal: 4,
    alignItems: 'center',
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 65) / 100
        : (WINDOWWIDTH * 54) / 100,
  }),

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
    // backgroundColor: 'orange',
    alignSelf: 'center',
    // justifyContent: 'center',
  },
  StepName: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: FontWeight.BOLD,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    // textAlign: 'center',
    // padding: 5,
    marginTop: 2,
    textAlignVertical: 'center'
  }),
  instructionStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontWeight: FontWeight.BOLD,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 5,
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
    paddingHorizontal: 5,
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
