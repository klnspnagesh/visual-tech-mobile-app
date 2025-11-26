import {StyleSheet} from 'react-native';

import {
  FlexProps,
  FontsFamily,
  JustifyContentProps,
  alignProps,
  SearchDimensions,
  FontWeight,
  ModalPositions,
  FontsValues,
  increaseFontSize,
} from '../../utils/Values';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import Colors from '../../utils/Colors';

const windowWidth = WINDOWWIDTH;
const windowHeight = WINDOWHEIGHT;

const EquipmentUiStyles = StyleSheet.create({
  eqdescView: {
    paddingVertical: 5,
    paddingHorizontal: FontsValues.SMALLSEMI,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  eqmodalView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },

  installMainView: {
    paddingHorizontal: FontsValues.SMALLSEMI,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  installDateMainView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },

  installDateView: {
    marginTop: 3,
  },
  serialmainView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  serialNoView: {
    marginTop: 3,
  },

  IconsView: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 5,

    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  collapseScrollView: {
    marginTop: 5,
    alignSelf: alignProps.SELFCENTER,
    borderBottomColor: Colors.black,
    width: (windowWidth * 85) / 100,
    borderBottomWidth: 1,
  },
  collapseMainView: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  collapseIconTextView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },

  collapseHeaderLine: {
    borderBottomColor: Colors.black,
    borderBottomWidth: 1,
  },
  searchinsidemainview: {
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  searchinsideView: {
    height: 38,
    marginHorizontal: FontsValues.SMALLSEMI,

    borderColor: Colors.black,
    marginTop: 10,
    borderRadius: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    width: (windowWidth * 92) / 100,
    backgroundColor: Colors.searchContainer,
  },

  editequipmainview: {
    height: 40,
    backgroundColor: Colors.blue7,

    marginBottom: 10,
    alignSelf: alignProps.SELFCENTER,
    width: (windowWidth * 50) / 100,
    borderRadius: 50,
  },

  center: {
    justifyContent: JustifyContentProps.FLEXEND,
  },
  equipmodalView: {
    margin: FontsValues.SEMILARGE,
    backgroundColor: Colors.white,

    marginTop: 10,

    shadowColor: Colors.black,
    height: (windowHeight * 72) / 100,
    width: (windowWidth * 93) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 5,
  },
  dropdown: (highlightedFields, field) => ({
    height: 40,
    marginHorizontal: 10,
    justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),

  iconStyle: {
    width: 23,
    height: 23,
    marginRight: 10,
  },

  item: {
    borderColor: Colors.black,
    height: 25,
    borderWidth: 1,
    backgroundColor: Colors.white,
    alignItems: alignProps.ITEMSCENTER,
    marginVertical: 10,
    color: Colors.black,
  },

  topMainView: {flex: 1, backgroundColor: Colors.white},
  scrollTopView: {flex: 1},
  installedView: {
    marginTop: 10,
    paddingHorizontal: FontsValues.SMALLSEMI,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },

  callenderTuch: (highlightedFields, field) => ({
    marginTop: 5,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 37,
    width: SearchDimensions.WIDTH100,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
    flexDirection: FlexProps.DIRECTIONROW,
  }),
  callenderIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.FLEXSTART,
  },
  callender: {
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.FLEXSTART,
  },

  lastServicedTuch: (highlightedFields, field) => ({
    marginTop: 5,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 37,
    width: SearchDimensions.WIDTH100,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
    flexDirection: FlexProps.DIRECTIONROW,
  }),
  iconCalenderView: {flexDirection: FlexProps.DIRECTIONROW},
  iconCalender: {marginTop: 6, textAlign: alignProps.SELFCENTER},

  headingText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    // paddingHorizontal: 8,
  }),
  headingcustText: (fontSize, orientation) => ({
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
     paddingHorizontal: orientation === Varaitions.LANDSCAPE ? '1%' : '2%',
  }),
  requiredStyles: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.5,
    color: Colors.red,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    paddingLeft: 5,
    textAlign: 'center',
  }),
  requiredAsterisk: {
    color: Colors.red,
  },
  EquipView: orientation => ({
    marginTop: 4,
    alignSelf: 'center',
    // padding:5,
    width:'99%'
  }),
  EquipcustView: orientation => ({
    marginTop: 4,
    alignSelf: 'center',
    width:
      orientation === Varaitions.LANDSCAPE ? '100%' : (WINDOWWIDTH * 98) / 100,
  }),
  EquipViewTest: orientation => ({
    marginTop: 4,
    alignSelf: 'center',
    width:
      orientation === Varaitions.LANDSCAPE ? '98%' : (WINDOWWIDTH * 96) / 100,
  }),
  custDropdown: {
    marginTop: 10,
    marginHorizontal: FontsValues.SMALLSEMI,
    width: '92%',
  },
  InfoView: {
    flexDirection: 'row',
    marginTop: 10,
    marginHorizontal: FontsValues.SMALLSEMI,
  },
  wocreateInputView: custNameErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: custNameErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),

  custTechNameView: TechError => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: TechError ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  contactInputView: ContactErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: ContactErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  custReasonView: reasonErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: reasonErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  custdateInputView: dateErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: dateErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  custtimeInputView: timeErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: timeErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),

  custdiscInputView: discriptionErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: discriptionErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),

  custnameInputView: (highlightedFields, field, model, orientation) => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    // height: (windowHeight * 4.3) / 100,
    height:36,
    width: 'auto',
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    borderRadius: 7,
  }),
  fieldInputView: (highlightedFields, field) => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    // height: (windowHeight * 4.3) / 100,
    width: 'auto',
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    borderRadius: 7,
  }),
  installDateErrorView: (highlightedFields, field, model, orientation) => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 'auto',
    width: 'auto',
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    borderRadius: 7,
  }),

  warrentyDateErrorView: (highlightedFields, field, model, orientation) => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 'auto',
    width: 'auto',
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
    borderRadius: 7,
  }),

  custnamescanInputView: (highlightedFields, fieldKey, model) => {
    const isHighlighted = highlightedFields.includes(fieldKey);
    return {
      borderColor: isHighlighted ? Colors.requiredRed : Colors.TXTINPT,
      borderWidth: 1,
      paddingLeft: 5,
      // height: (windowHeight * 3.0) / 100,
      height:36,
      // backgroundColor:'red',
      borderRadius: 7,
    };
  },

  custserialnameInputView: (highlightedFields, fieldKey, serial) => {
    const isHighlighted = highlightedFields.includes(fieldKey);
    return {
      borderColor: isHighlighted ? Colors.requiredRed : Colors.TXTINPT,
      borderWidth: 1,
      paddingLeft: 5,
      // height: (windowHeight * 4.3) / 100,
      height: 36,
      borderRadius: 7,
    };
  },
  wonameInputView: woNameErr => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 93) / 100,
    borderWidth: 1,
    borderColor: woNameErr ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  custAdditionalFields: highlightedFields => ({
    marginLeft: 10,
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: (windowWidth * 60) / 100,
    borderWidth: 1,
    borderColor: highlightedFields ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  textinputIcon: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  edgeiconStyle: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  eqptIdView: fontSize => ({
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    height: 36,
    color: Colors.black,
    paddingVertical: 10,
    width: '98%',
  }),

  eqptIdViewCustomer: fontSize => ({
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    height: 37,
    color: Colors.black,
    paddingVertical: 9,
    width: '96%',
  }),

  saveTxt: {color: Colors.white, fontWeight: FontWeight.BOLD},
  saveImage: {
    width: FontsValues.SMALLSEMI,
    height: FontsValues.SMALLSEMI,
    tintColor: Colors.white,
    marginLeft: 8,
  },
  saveButton: {
    position: ModalPositions.ABSOLUTE,
    bottom: FontsValues.SEMIMEDIUM,
    right: FontsValues.SEMIMEDIUM,
    width: 180,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.blue7,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    elevation: 3,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    flexDirection: FlexProps.DIRECTIONROW,
  },
  container: {flex: 1},
  dropdownItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.TXTINPT,
  },
  selectedItemText: {
    color: Colors.blue,
    fontWeight: FontWeight.BOLD,
  },
  itemText: {
    color: Colors.black,
  },
});
export default EquipmentUiStyles;
