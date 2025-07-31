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
  AttachmentDimensions,
  ChangePswdModal,
  increaseIconSize,
  increaseFontSize,
} from '../../../../utils/Values';
import {
  Varaitions,
  WINDOWWIDTH,
} from '../../../../utils/constants';

export const WoListImgModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  compressedImageView: (orientation, iconSize) => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT80
        : AttachmentDimensions.HEIGHT,
    width: AttachmentDimensions.WIDTH,
  }),
  modalView: orientation => ({
    backgroundColor: 'green',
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
  ImageGallerytxt: fontSize => ({
    // paddingHorizontal: 5,

    color: Colors.black3,
    // backgroundColor:'red',
    textAlign:'center',
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
  }),
  closeIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
  closeIconbtn: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginTop: 2,
    marginRight: 5,
  }),
  bookIconbtn: iconSize => ({
    height: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    marginTop: 2,
    marginRight: 10,
  }),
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
   attachmentView: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth:2,
    borderBottomColor:Colors.blue7,
    width:'100%',
    // backgroundColor:'green'
  },
  buttonRow: {
    flexDirection: 'row',
  },
  padding: {
    padding: 8,
    marginTop:3
  },
  iconStyle: {
    marginRight: -5,
    color: Colors.black3,
    marginBottom: 2,
  },
});
