import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FontStyle,
  SearchDimensions,
  paddingValues,
  FontsValues,
  LettersSpacing,
  alignProps,
  FlexProps,
  FontWeight,
  WINDOWWIDTH,
  increaseFontSize,
} from '../../utils/Values';

const NotesStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flaListView: {flex: 1},
  collapseHeaderView: {},
  collapseHeaderIconTxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  mainViewButtom: {marginTop: 7, marginBottom: 10},
  iconTxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  iconStyle: {marginTop: 2, marginLeft: 4},

  lineView: {
    borderBottomColor: Colors.black3,
    borderBottomWidth: 1,
  },
  descTxt2: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: LettersSpacing.NORMAL,
    color: Colors.black3,
    paddingHorizontal: 10,
  }),
  detailsMainView: {
    paddingHorizontal: paddingValues.PADDING_10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  servicedateView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },

  DetailsRighttagView: {
    height: 20,
    width: 55,
    backgroundColor: Colors.gray_7,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 10,
  },

  DetailsAddImage: {height: 13, width: 13, marginLeft: 4},
  DetailsTagsView: {
    paddingHorizontal: paddingValues.PADDING_10,
    flexDirection: FlexProps.DIRECTIONROW,
  },
  firstTagView: {
    height: 20,
    width: 140,
    backgroundColor: Colors.gray_7,
    textAlign: alignProps.ITEMSCENTER,
    borderRadius: 5,
    color: Colors.white,
  },
  secondTagView: {
    height: 20,
    width: 90,
    backgroundColor: Colors.gray_7,
    textAlign: alignProps.ITEMSCENTER,
    borderRadius: 5,
    color: Colors.white,
    marginLeft: 5,
  },
  thirdTagView: {
    height: 20,
    width: 50,
    backgroundColor: Colors.gray_7,
    textAlign: alignProps.ITEMSCENTER,
    borderRadius: 5,
    color: Colors.white,
    marginLeft: 5,
  },
  threedots: {
    marginLeft: 3,
    height: 20,
    width: 20,
  },
  tagExpandedMainView: {
    paddingHorizontal: 5,
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 2,
  },
  tagExpandedImgMainView: {
    paddingHorizontal: paddingValues.PADDING_8,
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 4,
  },
  eqptView: {alignSelf: alignProps.ITEMSCENTER, marginRight: 10},
  allTagsTxt: {
    height: 20,
    width: 55,
    backgroundColor: Colors.gray_7,
    textAlign: alignProps.ITEMSCENTER,
    borderRadius: 5,
    color: Colors.white,
    marginLeft: 4,
  },
  descriptionView: {paddingHorizontal: 13},

  bottomView: {marginTop: 10},
  searchView: {
    width: SearchDimensions.WIDTH,
    marginTop: 10,
    height: SearchDimensions.HEIGHT2,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    borderRadius: 10,
    paddingHorizontal: paddingValues.PADDING_10,
    alignSelf: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: Colors.grey35,
  },
  communicationIcn: {alignSelf: alignProps.ITEMSCENTER, marginRight: 10},
  addNoteIcon: {marginRight: 5, height: 20, width: 20},
  txtInputStyle: {
    paddingLeft: paddingValues.PADDING_10,
    height: 44,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    width: '100%',
  },
  collapseHeaderbgColor: {backgroundColor: Colors.bgColor},

  eqptMainView: {
    marginTop: 5,
    paddingHorizontal: paddingValues.PADDING_10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  imageIconView: {flexDirection: FlexProps.DIRECTIONROW},
  notes: {justifyContent: alignProps.ITEMSCENTER},
  notesMain: {alignSelf: alignProps.ITEMSCENTER, marginRight: 10},

  srNoView: {flexDirection: FlexProps.DIRECTIONROW, marginTop: 3},

  tagImgView: {
    height: 20,
    width: 55,
    backgroundColor: Colors.gray_7,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 10,
  },

  addImgWhite: {height: 13, width: 13, marginLeft: 4},
  imgStyle: {
    height: 64,
    width: 64,
  },
  imgStyle2: {
    height: 64,
    width: 64,
    marginLeft: 5,
  },
  gapView: {height: 5, backgroundColor: Colors.white},
  loaderView: {flex: 1, backgroundColor: Colors.white},
  collapseView: {
    marginTop: 1,
    position: 'absolute',
    alignSelf: alignProps.FLEXEND,
    justifyContent: alignProps.FLEXEND,
    top: 20,
    backgroundColor: Colors.white,
    right: 10,
  },
  pencil: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_3,
    marginTop: 2,
  },

  avatarStyle: {
    width: 20,
    height: 20,
    borderRadius: 20 / 2,
    marginRight: 5,
    elevation: 5,
    marginLet: 5,
  },

  IconNoteView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
  },
  NotesDetailMainView: {
    paddingHorizontal: 18,
  },

  NotesDisplayMainView: {
    marginTop: 5,
    paddingHorizontal: paddingValues.PADDING_5,
    // alignSelf: alignProps.ITEMSCENTER,
  },

  threeview: {flexDirection: FlexProps.DIRECTIONROW},
  pencilIcon: {color: Colors.black3, marginTop: 2},
  addEditNoteHeader: {
    width: WINDOWWIDTH,
    flexDirection: FlexProps.DIRECTIONROW,
    // marginTop: 30,
    justifyContent: alignProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 5,
  },
  headerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 35,
    justifyContent: alignProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
  },
  headerView2: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 35,
    // justifyContent: 'space-',
    alignItems: alignProps.ITEMSCENTER,
  },
  noteTitleView: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    height: 35,
    width: 200,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 10,
    borderWidth: 1,
    marginEnd: 50,
    marginStart: 50,
    borderColor: Colors.grey35,
  }),
  descriptionView2: {
    flex: 1,
    backgroundColor: Colors.searchbgColor,
  },

  arrowMargin: {marginTop: 10},
  arrowMargin2: {marginTop: 10, marginLeft: 12},
  arrowMargin3: {
    width: '20%',
    // marginTop: 10,
  },
  titleMargin: {marginTop: 10},
  saveMargin: {marginLeft: 15, marginTop: 7},
  saveMargin2: {marginTop: 12},
  statusInprgs: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    color: Colors.inprgsStatustxt,
    marginTop: 5,
    marginStart: 10,
  },
  lineInprgs: {height: 5, backgroundColor: Colors.inprgsStatustxt},
  statusTodo: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    color: Colors.todostatustxt,
    marginTop: 5,
    marginStart: 10,
  },
  lineTodo: {height: 5, backgroundColor: Colors.todostatustxt},
  statusHold: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    color: Colors.white,
    marginTop: 5,
    marginStart: 10,
  },
  lineHold: {height: 5, backgroundColor: Colors.white},
  statusComplited: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    color: Colors.cmptdStatustxt,
    marginTop: 5,
    marginStart: 10,
  },
  lineComplited: {height: 5, backgroundColor: Colors.cmptdStatustxt},
  headerPadding: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_8,
  },
  headerFlex: {flexDirection: FlexProps.DIRECTIONROW},
  bottomLine: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
  },
  jobStatusStyle: fontSize => ({
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.blue7,
    // marginTop: 8,
  }),

  woView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    // marginTop: 2,
    justifyContent: alignProps.SPACEBETWEEN,
  },

  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: {marginTop: 2},
  headerDetails: {marginTop: 45},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
  marginViewTop: {marginTop: 40},
  iconMainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: alignProps.SPACEBETWEEN,
    // backgroundColor: 'red',
  },
  IconLeftMargin: {marginLeft: 15, marginTop: 4},
  IconLeftMarginnotes: {paddingHorizontal: 5, marginTop: 4},
  headerMainView: {flex: 1, marginTop: 4, alignItems: alignProps.ITEMSCENTER},
  iconViewTopMargin: {marginTop: 4},

  searchTop2: {marginTop: 15},
  headerText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.black,
  }),
  viewNoteBouttom: {
    borderBottomColor: Colors.grey45,
    borderBottomWidth: 1,
  },
});
export default NotesStyles;
