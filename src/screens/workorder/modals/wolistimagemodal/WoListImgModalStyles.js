import {StyleSheet, Dimensions} from 'react-native';
import Colors from '../../../../utils/Colors';
import { FontsFamily,LettersSpacing, FontsValues } from '../../../../utils/Values';



const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

export const WoListImgModalStyles = StyleSheet.create({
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
    height: (windowHeight * 65) / 100,
    width: (windowWidth * 95) / 100,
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
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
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
    justifyContent: 'center',
    alignItems: 'center',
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
