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
  img: {marginTop: 2},
  text: {
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontWeight: FontWeight.BOLD,
  },
  imgView2: {flexDirection: FlexProps.DIRECTIONROW, marginTop: 4},
  img2: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  line: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
    marginTop: 5,
    marginBottom: 7,
  },
  searchView: {marginTop: 10, marginBottom: 10},
  tagSearchMsg: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: FontsValues.SMALL,
    color: Colors.gray_7,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  searchHeaderView: {
    backgroundColor: Colors.white,
    marginTop: 40,
  },
  searchIsEmptyView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
});
