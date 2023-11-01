import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  CustModal,
  paddingValues,
} from '../../../utils/Values';




export const ErrorMsgModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor:Colors.modalbgColor,
  },
  fisrtView: {flexDirection: 'row'},
  modalView: {
    margin: 20,
    backgroundColor: Colors.white,
    marginTop: 10,
    shadowColor: Colors.shadow,
    height: CustModal.HEIGHT,
    width: CustModal.WIDTH,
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
    padding:paddingValues.PADDING_10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  custdescTxtStyle: {

    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: FontsValues.SEMIMEDIUM,

    marginLeft: 5,
  },
  ImageGallerytxt: {
    paddingHorizontal: 5,
    color: '#260105',
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 18,
    marginTop: 7,
    marginLeft: 5,
  },
  closeIcon: {
    height: 20,
    width: 20,
    marginTop: 7,
    marginRight:10,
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
    top:15,
  },
  callView:{
    flexDirection: 'row',
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderRightWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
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
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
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
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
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
  prtText:{flexDirection:'row',paddingHorizontal:40},
});
