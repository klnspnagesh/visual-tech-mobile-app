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
  SearchDimensions,
  AttachmentDimensions,
  ChangePswdModal,
} from '../../../../utils/Values';
import {
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../../utils/constants';

export const WoListImgModalStyles = StyleSheet.create({
  mainView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
    height: SearchDimensions.WIDTH100,
  },
  compressedImageView: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT80
        : AttachmentDimensions.HEIGHT,
    width: AttachmentDimensions.WIDTH,
  }),
  modalView: orientation => ({
    margin: 20,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height:
      orientation === Varaitions.LANDSCAPE ? 300 : (WINDOWHEIGHT * 45) / 100,
    width: (WINDOWWIDTH * 90) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 16,
  }),
  CompressedmodalView: orientation => ({
    margin: 20,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT80
        : ChangePswdModal.HEIGHT60,
    width: (WINDOWWIDTH * 99) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 16,
  }),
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
    height: 25,
    width: 25,
    marginTop: 7,
  },
  mainImgView: {
    flex: 1,
  },
  bottomView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 20,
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
    borderColor: Colors.black3,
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
    backgroundColor: Colors.SOMECOLOR,
    alignSelf: alignProps.ITEMSCENTER,
    padding: paddingValues.PADDING_2,
  },
});
