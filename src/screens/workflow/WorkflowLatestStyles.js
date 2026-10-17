import {Platform, StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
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
    fontSize: theme.fontSize.sm,
    color: Colors.gray10,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.regular,
  }),
  ImageNameView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    flex: 1,
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: 4,
  },
  nameTextView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    // width:'80%',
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
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    textAlignVertical: 'center',
    // Wraps within the space beside the step icon. In the table step header
    // it sits in a row, where a Text keeps its full width unless it may shrink
    // - a long name then ran underneath the attachment / note icons.
    flexShrink: 1,
    // marginTop: 8,
  }),

  StepImgName: fontSize => ({
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.bold,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    marginTop: 12,
  }),
  instructionStyle: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.bold,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
  }),
  Required: {
    fontSize: theme.fontSize.xs,
    paddingHorizontal: 7,
    color: Colors.gray5,
    fontFamily: theme.fontFamily.regular,
  },
  CustHeading: {
    fontSize: theme.fontSize.xs,
    paddingHorizontal: 7,
    color: Colors.details,
    fontFamily: theme.fontFamily.regular,
  },
  txtInptStylenew: {
    width: WINDOWWIDTH,
    paddingVertical: 0,
  },
  NotifHeading: fontSize => ({
    fontSize: theme.fontSize.xs,
    paddingHorizontal: 7,
    color: Colors.details,
    fontFamily: theme.fontFamily.regular,
  }),
  descView: {marginTop: 4},
  descTxt: fontSize => ({
    letterSpacing: 0.5,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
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
    fontSize: theme.fontSize.xs,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
  },
});
