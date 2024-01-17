import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  CustModal,
  paddingValues,
  JustifyContentProps,
  FlexProps,
} from '../../../../utils/Values';




export const CustomerModalStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor:Colors.modalbgColor,
  },

  viewAlign1:{
    display: 'flex', justifyContent: 'center', maxWidth: '95%'
  },

  viewAlign2:{
    backgroundColor: '#fff', borderRadius: 5 
  },

  viewAlign3:{
    display: 'flex', justifyContent: 'space-between', flexDirection: 'row', width: '90%', padding: 10 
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
    letterSpacing: LettersSpacing.NORMAL,
    paddingHorizontal: 10,
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    bottom:10,
    marginBottom:10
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
    position:'absolute',
    right:-40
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
    height:50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
   
  },
  callView: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderRightWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  calltxtStyle: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.NORMAL,
  },
  chatViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  chatTxtStyle: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.NORMAL,
  },
  locationViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  locationTxtStyle: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.NORMAL,
  },
});

