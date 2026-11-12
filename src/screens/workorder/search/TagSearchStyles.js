import {Dimensions, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  FlexProps,
  paddingValues,
  JustifyContentProps,
  alignProps,
  SearchDimensions,
  scaleIconBox,
} from '../../../utils/Values';
import {Varaitions, WINDOWWIDTH} from '../../../utils/constants';

export const TagSearchStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  borderLine: orientation => ({
    width:
     '100%',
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
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    flexShrink: 1,
  }),
  imgView2: {flexDirection: FlexProps.DIRECTIONROW, marginTop: 4},
  img2: iconSize => ({
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: scaleIconBox(theme.iconSize.sm),
    height: scaleIconBox(theme.iconSize.sm),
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
    fontSize: theme.fontSize.sm,
    color: Colors.gray_7,
    fontFamily: theme.fontFamily.regular,
    marginTop: 10,
  }),
  searchHeaderView: {
    backgroundColor: Colors.white,
  },
  searchIsEmptyView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
});
