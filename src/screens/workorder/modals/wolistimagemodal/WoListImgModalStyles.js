import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FontsFamily,
  LettersSpacing,
  FontsValues,
  paddingValues,
  JustifyContentProps,
  FlexProps,
  alignProps,
  IconSizes,
} from '../../../../utils/Values';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../../../utils/constants';

export const WoListImgModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  modalView: {
    margin: 20,
    backgroundColor: Colors.white,
    // marginTop: 10,
    shadowColor: Colors.shadow,
    height: (WINDOWHEIGHT * 70) / 100,
    width: (WINDOWWIDTH * 95) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 16,
  },
  CompressedmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    // marginTop: 10,
    shadowColor: Colors.shadow,
    height: (WINDOWHEIGHT * 90) / 100,
    width: (WINDOWWIDTH * 95) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 16,
  },
  ImageGalleryView: {
    padding: paddingValues.PADDING_10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  ImageGallerytxt: {
    paddingHorizontal: 5,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.MEDIUM,
  },
  closeIcon: {
    height: 20,
    width: 20,
    marginTop: 7,
  },
  mainImgView: {
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    // alignItems: alignProps.ITEMSCENTER,
    flex: 1,
    flexDirection: 'row',
  },
  bottomView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 20,
    // justifyContent: JustifyContentProps.SPACEAROUND,
    // marginTop: 10,
    marginBottom: 18,
  },
  opnLibView: {
    height: 30,
    width: 100,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: 'black',
    borderWidth: 1,
  },
  libImgView: {
    height: 20,
    width: 20,
  },
  opnLibTxt: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    letterSpacing: LettersSpacing.NORMAL,
  },
  closeimage: {
    height: 20,
    width: 20,
    marginTop: 2,
  },
  arrowStyles: {
    height: 36,
    width: 36,
    borderRadius: IconSizes.SEMISMALL,
    backgroundColor: '#B2BEB5',
    alignSelf: 'center',
    padding: paddingValues.PADDING_2,
  },
});
