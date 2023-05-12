import {StyleSheet, Dimensions} from 'react-native';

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
    backgroundColor: 'white',
    marginTop: 10,
    shadowColor: '#000',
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
    color: '#050709',
    fontFamily: 'Sofia Pro Bold',
    fontSize: 18,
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
    backgroundColor: '#E9EBEC',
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
    fontFamily: 'Sofia Pro Bold',
    fontSize: 12,
    color: '#050709',
    letterSpacing: 0.2,
  },
  closeimage: {
    height: 20,
    width: 20,
    marginTop: 2,
  },
});
