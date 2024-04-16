import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  FlexProps,
  alignProps,
  UpdateAppModal,
  SearchDimensions,
  AttachmentDimensions,
  ChangePswdModal,
  FontStyle,
} from '../../utils/Values';
import {Varaitions, WINDOWHEIGHT} from '../../utils/constants';

const Loginstyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
    height: WINDOWHEIGHT,
  },
  checkboxStyle: {
    height: 100,
    width: 100,
  },
  indicator: {marginTop: 10},
  container: {
    // marginBottom: UpdateAppModal.MARGINBOTTOM10,
  },
  inputContainer: {
    height: 135,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: 15,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
  },
  largeView: {marginTop: 10},
  checkBoxView: {flexDirection: FlexProps.DIRECTIONROW},
  customTIstyle: {
    height: 40,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: FontsValues.SEMILARGE,
    borderBottomWidth: 1,
    paddingHorizontal: 5,
    marginTop: 5,
    borderBottomColor: Colors.shadowColor,
  },
  customTIPswdstyle: orientation => ({
    height: 35,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: FontsValues.SEMILARGE,
    paddingHorizontal: 0,
    marginRight: 0,
    marginLeft: orientation === Varaitions.LANDSCAPE ? -6 : 0,
    marginTop: 5,
    borderBottomColor: Colors.inptContainerColor,
  }),
  welcomeText: {
    fontSize: FontsValues.FONTSIZE24,
    color: Colors.black2,
    fontFamily: FontsFamily.ROBOTO,
    lineHeight: 28,
    fontWeight:'400',
    letterSpacing:1,
  },
  signinbutton: {
    marginTop: 20,
    borderBottomColor: '#E9EBEC',
    borderBottomWidth: 4,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },
  errorText: {
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.red2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },

  signintocontinue: {
    fontSize: FontsValues.SMALL,
    color: Colors.gray_7,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.ROBOTO,
    lineHeight: 16,
    fontWeight:'400',
  },

  inputStyle: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  errorStyle: {
    color: Colors.red2,
  },
  customButton: {
    width: SearchDimensions.WIDTH100,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.blue7,
    height: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
  },
  button: {
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowRadius: 8,
    shadowColor: Colors.colorRGBA,
    shadowOpacity: 1,
    backgroundColor: Colors.white,
    alignItems: alignProps.ITEMSCENTER,
    paddingVertical: 15,
    borderRadius: 6,
    marginTop: 80,
  },
  loaderView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  logoImg: orientation => ({
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT40
        : '75%',
    width: SearchDimensions.WIDTH100,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGINTOP8
        : '16%',
  }),

  logoContainer: orientation => ({
    backgroundColor: Colors.blue7,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT20
        : ChangePswdModal.HEIGHT35,
  }),

  logoImgPin: {
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    height:140,
    width: SearchDimensions.WIDTH100,
    marginTop:'5%',
  },

  logoContainerPin:{
    backgroundColor: Colors.blue7,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height:'30%',
  },

  logoTextView: {
    fontSize: FontsValues.FONT30,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
  },
  bodyContainer: {
    backgroundColor: Colors.white,
    width: SearchDimensions.WIDTH2,
    alignSelf: alignProps.ITEMSCENTER,
    marginTop: 20,
  },
  activityIndicator: {
    alignSelf: alignProps.ITEMSCENTER,
  },
  loadingText: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: FontsValues.SMALL,
    color: Colors.gray_7,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  remembertxt: {
    fontSize: FontsValues.SMALL,
    textDecorationColor: Colors.blue7,
    color: Colors.gray_7,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  pin: {
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.gray_7,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontWeight: '100',
  },
  fogotpasTxt: {
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.gray_7,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  errorTextView: {
    marginTop: 6,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  rememberView: {
    marginTop: 8,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  copyrightView: {
     top:WINDOWHEIGHT / 3.9,
  },
  pinforgot: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.grey12,
  },
  copyright: {
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: UpdateAppModal.MARGINTOP_12,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontStyle: FontStyle.NORMAL,
    marginBottom: UpdateAppModal.MARGINBOTTOM10,
    color: Colors.grey12,
  },
  loginInputBox: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
  },
  resetPasswordButton: {
    marginTop: UpdateAppModal.MARGINTOP5,
    height: 42,
    backgroundColor: Colors.blue7,
    shadowColor: Colors.blue_9,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderRadius: 4,
    flex: 0,
    flexGrow: 0,
  },

  inputContainerShadow: {
    borderBottomColor: '#D6D6D6',
    borderBottomWidth: 4,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },

  cancelButton: {
    marginTop: UpdateAppModal.MARGNTOP3,
    fontFamily: FontsFamily.ROBOTO,
    fontStyle: FontStyle.NORMAL,
    fontSize: FontsValues.SEMISMALL,
    lineHeight: 14,
    color: Colors.black3,
    flex: 0,
    flexGrow: 0,
  },
  text: orientation => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontSize: FontsValues.SEMISMALL,
    textAlign: alignProps.ITEMSCENTER,
    color: Colors.white,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP2
        : UpdateAppModal.MARGNTOP3,
  }),
  logo: {
    width: 70,
    height: 80,
    marginBottom: 50,
    marginTop: UpdateAppModal.MARGNTOP19,
  },
  copyRight: orientation => ({
    alignSelf: alignProps.ITEMSCENTER,
    color: Colors.grey12,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP25
        : UpdateAppModal.MARGINTOP45,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontStyle: FontStyle.NORMAL,
  }),

  Welcome_view:{
    alignSelf:'center',
  },

  Service:{
    display: 'flex',
    justifyContent: 'center',
    alignSelf:'center',
    position:'absolute',
    bottom:45,
  },

  COPYRIGHT_TEXT: {
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontStyle: FontStyle.NORMAL,
    color: Colors.grey12,
  },

});
export default Loginstyles;


// import {StyleSheet} from 'react-native';
// import Colors from '../../utils/Colors';
// import {
//   FontsValues,
//   FontsFamily,
//   LettersSpacing,
//   JustifyContentProps,
//   FlexProps,
//   alignProps,
//   UpdateAppModal,
//   SearchDimensions,
//   AttachmentDimensions,
//   ChangePswdModal,
//   FontStyle,
// } from '../../utils/Values';
// import {Varaitions, WINDOWHEIGHT} from '../../utils/constants';

// const Loginstyles = StyleSheet.create({
//   mainView: {
//     flex: 1,
//     backgroundColor: Colors.white,
//     height: WINDOWHEIGHT,
//   },
//   checkboxStyle: {
//     height: 100,
//     width: 100,
//   },
//   indicator: {marginTop: 10},
//   container: {
//     marginTop:45,
//   },
//   inputContainer: {
//     height: 135,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     marginTop: 15,
//     backgroundColor: Colors.searchbgColor,
//     borderRadius: 8,
//   },
//   largeView: {marginTop: 10},
//   checkBoxView: {flexDirection: FlexProps.DIRECTIONROW},
//   customTIstyle: {
//     height: 40,
//     backgroundColor: Colors.customTxInpt,
//     flexDirection: FlexProps.DIRECTIONROW,
//     justifyContent: JustifyContentProps.SPACEEVENLY,
//     fontSize: FontsValues.SEMILARGE,
//     borderBottomWidth: 1,
//     paddingHorizontal: 5,
//     marginTop: 5,
//     borderBottomColor: Colors.shadowColor,
//   },
//   customTIPswdstyle: orientation => ({
//     height: 35,
//     backgroundColor: Colors.customTxInpt,
//     flexDirection: FlexProps.DIRECTIONROW,
//     justifyContent: JustifyContentProps.SPACEEVENLY,
//     fontSize: FontsValues.SEMILARGE,
//     paddingHorizontal: 0,
//     marginRight: 0,
//     marginLeft: orientation === Varaitions.LANDSCAPE ? -6 : 0,
//     marginTop: 5,
//     borderBottomColor: Colors.inptContainerColor,
//   }),
//   welcomeText: {
//     fontSize: FontsValues.FONTSIZE24,
//     color: Colors.black2,
//     fontFamily: FontsFamily.ROBOTO,
//     lineHeight: 28,
//     fontWeight:'400',
//     letterSpacing:1,
//   },
//   signinbutton: {
//     marginTop: 20,
//     borderBottomColor: '#E9EBEC',
//     borderBottomWidth: 4,
//     borderBottomRightRadius: 8,
//     borderBottomLeftRadius: 8,
//   },
//   errorText: {
//     fontSize: FontsValues.SMALLSEMI,
//     color: Colors.red2,
//     letterSpacing: LettersSpacing.NORMAL,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//   },

//   signintocontinue: {
//     fontSize: FontsValues.SMALL,
//     color: Colors.gray_7,
//     letterSpacing: LettersSpacing.NORMAL,
//     fontFamily: FontsFamily.ROBOTO,
//     lineHeight: 16,
//     fontWeight:'400',
//   },

//   inputStyle: {
//     paddingVertical: 0,
//     paddingHorizontal: 0,
//     color: Colors.gray_7,
//     fontSize: FontsValues.SMALLSEMI,
//     fontFamily: FontsFamily.SOFIAPROMEDIUM,
//   },
//   errorStyle: {
//     color: Colors.red2,
//   },
//   customButton: {
//     width: SearchDimensions.WIDTH100,
//     alignSelf: alignProps.ITEMSCENTER,
//     backgroundColor: Colors.blue7,
//     height: 40,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//     borderRadius: 8,
//   },
//   buttonText: {
//     fontSize: FontsValues.SEMISMALL,
//     fontFamily: FontsFamily.SOFIAPROBOLD,
//     color: Colors.white,
//     letterSpacing: LettersSpacing.EMWIDER,
//   },
//   button: {
//     shadowOffset: {
//       width: 0,
//       height: 4,
//     },
//     shadowRadius: 8,
//     shadowColor: Colors.colorRGBA,
//     shadowOpacity: 1,
//     backgroundColor: Colors.white,
//     alignItems: alignProps.ITEMSCENTER,
//     paddingVertical: 15,
//     borderRadius: 6,
//     marginTop: 80,
//   },
//   loaderView: {
//     flex: 1,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//   },
//   logoImg: orientation => ({
//     resizeMode: AttachmentDimensions.AttachmentDimensions,
//     height:
//       orientation === Varaitions.LANDSCAPE
//         ? ChangePswdModal.HEIGHT40
//         : '75%',
//     width: SearchDimensions.WIDTH100,
//     marginTop:
//       orientation === Varaitions.LANDSCAPE
//         ? UpdateAppModal.MARGINTOP8
//         : '16%',
//   }),

//   logoContainer: orientation => ({
//     backgroundColor: Colors.blue7,
//     alignItems: alignProps.ITEMSCENTER,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     height:
//       orientation === Varaitions.LANDSCAPE
//         ? ChangePswdModal.HEIGHT20
//         : ChangePswdModal.HEIGHT35,
//   }),

//   logoImgPin: {
//     resizeMode: AttachmentDimensions.AttachmentDimensions,
//     height:120,
//     width: SearchDimensions.WIDTH100,
//   },

//   logoContainerPin:{
//     backgroundColor: Colors.blue7,
//     alignItems: alignProps.ITEMSCENTER,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     height:'30%',
//     borderBottomLeftRadius:35,
//     borderBottomRightRadius:35,

//   },

//   logoTextView: {
//     fontSize: FontsValues.FONT30,
//     color: Colors.white,
//     letterSpacing: LettersSpacing.EMWIDER,
//   },
//   bodyContainer: {
//     backgroundColor: Colors.white,
//     width: SearchDimensions.WIDTH2,
//     alignSelf: alignProps.ITEMSCENTER,
//     marginTop: 20,
//   },
//   activityIndicator: {
//     alignSelf: alignProps.ITEMSCENTER,
//   },
//   loadingText: {
//     textAlign: alignProps.ITEMSCENTER,
//     fontSize: FontsValues.SMALL,
//     color: Colors.gray_7,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//   },
//   remembertxt: {
//     fontSize: FontsValues.SMALL,
//     textDecorationColor: Colors.blue7,
//     color: Colors.gray_7,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//   },
//   pin: {
//     fontSize: FontsValues.SMALLSEMI,
//     color: Colors.gray_7,
//     fontFamily: FontsFamily.SOFIAPROMEDIUM,
//     fontWeight: '100',
//   },
//   fogotpasTxt: {
//     fontSize: FontsValues.SMALLSEMI,
//     color: Colors.gray_7,
//     fontFamily: FontsFamily.SOFIAPROMEDIUM,
//   },
//   errorTextView: {
//     marginTop: 6,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//   },
//   rememberView: {
//     marginTop: 8,
//     alignItems: alignProps.ITEMSCENTER,
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//   },
//   copyrightView: {
//      top:WINDOWHEIGHT / 5,
//   },
//   pinforgot: {
//     marginTop: 10,
//     flexDirection: FlexProps.DIRECTIONROW,
//     justifyContent: JustifyContentProps.SPACEAROUND,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//     color: Colors.grey12,
//   },
//   copyright: {
//     textAlign: alignProps.ITEMSCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//     marginTop: UpdateAppModal.MARGINTOP_12,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//     fontStyle: FontStyle.NORMAL,
//     marginBottom: UpdateAppModal.MARGINBOTTOM10,
//     color: Colors.grey12,
//   },
//   loginInputBox: {
//     marginTop: 10,
//     flexDirection: FlexProps.DIRECTIONROW,
//     alignItems: alignProps.ITEMSCENTER,
//     backgroundColor: Colors.searchbgColor,
//     borderRadius: 8,
//   },
//   resetPasswordButton: {
//     marginTop: UpdateAppModal.MARGINTOP5,
//     height: 42,
//     backgroundColor: Colors.blue7,
//     shadowColor: Colors.blue_9,
//     shadowOffset: {
//       width: 0,
//       height: 4,
//     },
//     shadowOpacity: 0.08,
//     shadowRadius: 8,
//     borderRadius: 4,
//     flex: 0,
//     flexGrow: 0,
//   },

//   inputContainerShadow: {
//     borderBottomColor: '#D6D6D6',
//     borderBottomWidth: 4,
//     borderBottomRightRadius: 8,
//     borderBottomLeftRadius: 8,
//   },

//   cancelButton: {
//     marginTop: UpdateAppModal.MARGNTOP3,
//     fontFamily: FontsFamily.ROBOTO,
//     fontStyle: FontStyle.NORMAL,
//     fontSize: FontsValues.SEMISMALL,
//     lineHeight: 14,
//     color: Colors.black3,
//     flex: 0,
//     flexGrow: 0,
//   },
//   text: orientation => ({
//     fontFamily: FontsFamily.SOFIAPROBOLD,
//     fontStyle: FontStyle.NORMAL,
//     fontSize: FontsValues.SEMISMALL,
//     textAlign: alignProps.ITEMSCENTER,
//     color: Colors.white,
//     marginTop:
//       orientation === Varaitions.LANDSCAPE
//         ? UpdateAppModal.MARGNTOP2
//         : UpdateAppModal.MARGNTOP3,
//   }),
//   logo: {
//     width: 70,
//     height: 80,
//     marginBottom: 50,
//     marginTop: UpdateAppModal.MARGNTOP19,
//   },
//   copyRight: orientation => ({
//     alignSelf: alignProps.ITEMSCENTER,
//     color: Colors.grey12,
//     marginTop:
//       orientation === Varaitions.LANDSCAPE
//         ? UpdateAppModal.MARGNTOP25
//         : UpdateAppModal.MARGINTOP45,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//     fontStyle: FontStyle.NORMAL,
//   }),

//   Welcome_view:{
//     top:35,
//     alignSelf:'center',
//   },

//   Service:{
//     display: 'flex',
//     justifyContent: 'center',
//     alignSelf:'center',
//     position:'absolute',
//     bottom:45,
//   },

//   COPYRIGHT_TEXT: {
//     textAlign: alignProps.ITEMSCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//     fontStyle: FontStyle.NORMAL,
//     color: Colors.grey12,
//   },

// });
// export default Loginstyles;
