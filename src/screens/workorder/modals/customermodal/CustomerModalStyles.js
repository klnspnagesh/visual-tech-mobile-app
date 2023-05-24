import {StyleSheet, Dimensions} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
} from '../../../../utils/Values';

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

export const CustomerModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  fisrtView: {flexDirection: 'row'},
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
    justifyContent: 'space-between',
  },
  custdescTxtStyle: {
    letterSpacing: LettersSpacing.NORMAL,
    paddingHorizontal: 10,
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  ImageGallerytxt: {
    paddingHorizontal: 5,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMIMEDIUM,
    marginTop: 10,
    marginLeft: 5,
  },
  closeIcon: {
    height: 20,
    width: 20,
    marginTop: 10,
  },
  locationIcon: {
    height: 15,
    width: 15,
  },
  custImage: {
    height: 40,
    width: 40,
    marginTop: 2,
  },
  footerView:{
    width: '100%',
    height: 35,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position:'absolute',
    top:32,
  },
  callView:{
    flexDirection: 'row',
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderRightWidth: 1,
    width: '33.33%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calltxtStyle:{
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.NORMAL,
  },
  chatViewStyle:{
    flexDirection: 'row',
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    width: '33.33%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTxtStyle:{
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.NORMAL,
  },
  locationViewStyle:{
    flexDirection: 'row',
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    width: '33.33%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTxtStyle:{
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.NORMAL,
  },
});
