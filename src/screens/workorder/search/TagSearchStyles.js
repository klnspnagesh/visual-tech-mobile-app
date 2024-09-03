import {Dimensions, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontWeight,
  FontsValues,
  paddingValues,
  JustifyContentProps,
  FontsFamily,
  alignProps,
  SearchDimensions,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
} from '../../../utils/Values';
import {Varaitions, WINDOWWIDTH} from '../../../utils/constants';

export const TagSearchStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  }),
  subView: {marginTop: 45},
  imgView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
  img: iconSize => ({marginTop: 2}),
  text: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
  }),
  imgView2: {flexDirection: FlexProps.DIRECTIONROW, marginTop: 4},
  img2: iconSize => ({
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  line: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
    marginTop: 5,
    marginBottom: 7,
  },
  searchView: {marginTop: 10, marginBottom: 10},
  tagSearchMsg: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray_7,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    marginTop: 10,
  }),
  searchHeaderView: {
    backgroundColor: Colors.white,
    // marginTop: 40,
  },
  searchIsEmptyView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
});
