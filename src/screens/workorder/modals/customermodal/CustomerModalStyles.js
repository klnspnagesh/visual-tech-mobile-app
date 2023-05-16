import {StyleSheet, Dimensions} from 'react-native';
import Colors from '../../../../utils/Colors';
import { FontsValues,FontsFamily,LettersSpacing} from '../../../../utils/Values';

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

export const CustomerModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalView: {
    margin: 20,
    backgroundColor: Colors.white,
    marginTop: 10,
    shadowColor: Colors.shadow,
    height: (windowHeight * 20) / 100,
    width: (windowWidth * 95) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 2,
  },
  ImageGalleryView: {
    padding: 10,
    flexDirection: 'row',
  },
  ImageGallerytxt: {
    paddingHorizontal: 5,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMIMEDIUM,
  },
  closeIcon: {
    height: 20,
    width: 20,
    marginTop: 2,
  },
  custImage: {
    height: 28,
    width: 28,
    marginTop: 2,
  },
  mainImgView: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  imgStyle: {
    height: 375,
    width: 310,
  },
  bottomView: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginTop: 10,
  },
  opnLibView: {
    height: 38,
    width: 150,
    backgroundColor:Colors.searchbgColor,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  libImgView: {
    height: 20,
    width: 20,
  },
  opnLibTxt: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    letterSpacing:LettersSpacing.NORMAL,
  },
  closeimage: {
    height: 20,
    width: 20,
    marginTop: 2,
  },
});
