import { Dimensions, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  JustifyContentProps,
  FlexProps,
  alignProps,
  UpdateAppModal,
  SearchDimensions,
  AttachmentDimensions,
  ChangePswdModal,
} from '../../utils/Values';
import { Varaitions, WINDOWHEIGHT, WINDOWWIDTH } from '../../utils/constants';
import { scale } from '../../utils/Responsive';

// The area the login screen lays out in - what the old '%' heights measured.
const LOGIN_VIEW_HEIGHT = Dimensions.get('window').height;

const Loginstyles = StyleSheet.create({
  mainView: orientation => ({
    flex: 1,
    backgroundColor: Colors.white,
    height: orientation === Varaitions.LANDSCAPE ? WINDOWWIDTH : WINDOWHEIGHT,
  }),
  checkboxStyle: {
    height: 100,
    width: 100,
  },
  indicator: { marginTop: 10 },
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  // minHeight throughout this block, not height: these boxes hold text, which
  // grows with the device font size and was clipped by a fixed height.
  inputContainer: {
    minHeight: 100,
    justifyContent: JustifyContentProps.CONTENTCENTER,
     marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
  },
    forgotPassWordContainer: {
    // height: 100,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: scale(8),
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
  },
  largeView: { marginTop: 10 },
  checkBoxView: { flexDirection: FlexProps.DIRECTIONROW },
  customTIstyle: fontSize => ({
    minHeight: 40,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    fontSize: theme.fontSize.xl,
    borderBottomWidth: 1,
    paddingHorizontal: 10,
    marginTop: 10,
    borderBottomColor: Colors.shadowColor,
  }),
  customTIResetstyle: fontSize => ({
    minHeight: 40,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,

    fontSize: theme.fontSize.xl,
    paddingHorizontal: 5,
    marginTop: 5,
    borderBottomColor: Colors.shadowColor,
    width: SearchDimensions.WIDTH100,
  }),

  customTInputstyle: fontSize => ({
    height: 40,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: theme.fontSize.xl,
    paddingHorizontal: 5,
    borderBottomColor: Colors.shadowColor,
  }),
  customTIPswdstyle: (orientation, fontSize) => ({
    minHeight: 35,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    fontSize: theme.fontSize.xl,
    paddingHorizontal: 10,
    marginRight: 0,
    // marginLeft: orientation === Varaitions.LANDSCAPE ? -6 : 0,
    marginTop: 10,
    borderBottomColor: Colors.inptContainerColor,
  }),
  welcomeText: fontSize => ({
    fontSize: theme.fontSize.xxl,
    color: Colors.black2,
    fontFamily: theme.fontFamily.regular,
    // lineHeight: 28,
    fontWeight: '400',
    letterSpacing: 1,
  }),
  forgotText: fontSize => ({
    fontSize: theme.fontSize.px22,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,

    // fontWeight: '400',
    // letterSpacing: 0.6,
  }),

    forgotInputText: fontSize => ({
    fontSize: theme.fontSize.base,
    // color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.1,
    marginTop:10,
  }),
  signinbutton: {
    marginTop: scale(10),
    borderBottomColor: '#E9EBEC',
    borderBottomWidth: 4,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },
  forgotsigninbutton: orientation => ({
    marginTop: 20,
    borderBottomColor: '#E9EBEC',
    borderBottomWidth: 4,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
    width:'100%'
    // width: orientation === Varaitions.LANDSCAPE ? '90%' : '90%',
  }),

  errorText: fontSize => ({
    fontSize: theme.fontSize.md,
    color: Colors.red2,
    letterSpacing: theme.letterSpacing.tight,
    fontFamily: theme.fontFamily.regular,
  }),

  signintocontinue: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.gray_7,
    letterSpacing: theme.letterSpacing.tight,
    fontFamily: theme.fontFamily.base,
    // lineHeight: 16,
    fontWeight: '400',
  }),

    ForgotPassText: fontSize => ({
    fontSize: theme.fontSize.base,
    textAlign:'center',
    marginTop:scale(10),
    // color: Colors.gray_7,
    letterSpacing: theme.letterSpacing.tight,
    // fontFamily: theme.fontFamily.base,
    // // lineHeight: 16,
    // fontWeight: '400',
  }),

  inputStyle: (fontSize, flag) => ({
    paddingVertical: 0,
    paddingHorizontal: flag ? 5 : 0,
    color: Colors.gray_7,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
  }),
  errorStyle: {
    color: Colors.red2,
  },
  customButton: {
    width: SearchDimensions.WIDTH100,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.blue7,
    minHeight: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  customforgotButton: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '90%' : '90%',
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.blue7,
    height: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  }),
  buttonText: fontSize => ({
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    color: Colors.white,
    letterSpacing: theme.letterSpacing.wider,
  }),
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
      orientation === Varaitions.LANDSCAPE ? ChangePswdModal.HEIGHT40 : '75%',
    width: SearchDimensions.WIDTH100,
    marginTop:
      orientation === Varaitions.LANDSCAPE ? UpdateAppModal.MARGINTOP8 : '16%',
  }),

  logoContainer: orientation => ({
// flex:0.3,
    backgroundColor: Colors.blue7,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height:
      orientation === Varaitions.LANDSCAPE
        ? ChangePswdModal.HEIGHT20
        : '50%',
  }),

  logoImgPin: {
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    height: 140,
    width: SearchDimensions.WIDTH100,
    marginTop: '5%',
  },

  logoContainerPin: (orientation) => ({
    backgroundColor: Colors.blue7,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
     padding: orientation === Varaitions.LANDSCAPE ? '10%' : 0,
     height: orientation === Varaitions.LANDSCAPE ? 0 : '33%'
  
  }),
  welcomeStyles: { minHeight: LOGIN_VIEW_HEIGHT * 0.08, justifyContent: 'center', alignItems: 'center'
   },
     forgotStyles: { minHeight: LOGIN_VIEW_HEIGHT * 0.14, justifyContent: 'center', alignItems: 'center'
   },
  // Floors as numbers, not '%': a percentage minHeight inside the login
  // ScrollView is left out of its scrollable length, so once the text grew the
  // last line (the copyright) was cut off below the end of the scroll.
  poweredByStyles: { minHeight: LOGIN_VIEW_HEIGHT * 0.18, alignItems: 'center', justifyContent: 'center', marginTop: scale(10)},
  imageStyles: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  logoTextView: {
    fontSize: theme.fontSize.display,
    color: Colors.white,
    letterSpacing: theme.letterSpacing.wider,
  },
  bodyContainer: {
    // flex: 1,
    // width: SearchDimensions.WIDTH2,
    // alignSelf: alignProps.ITEMSCENTER,
    // // marginTop: 20,
    //  paddingVertical:'8%',
    // // alignItems:'center',
    // backgroundColor:'orange'
  },
  bodyfogetContainer: {
    flex:1,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    // marginTop:scale(20),
  //  height: '8%',
    // marginTop: 20,
  },
  activityIndicator: {
    alignSelf: alignProps.ITEMSCENTER,
  },
  loadingText: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.sm,
    color: Colors.gray_7,
    fontFamily: theme.fontFamily.regular,
  }),
  remembertxt: {
    fontSize: theme.fontSize.sm,
    textDecorationColor: Colors.blue7,
    color: Colors.gray_7,
    fontFamily: theme.fontFamily.regular,
  },
  pin: fontSize => ({
    fontSize: theme.fontSize.md,
    color: Colors.gray_7,
    fontFamily: theme.fontFamily.medium,
    fontWeight: '100',
  }),
  fogotpasTxt: fontSize => ({
    fontSize: theme.fontSize.md,
    color: Colors.gray_7,
    fontFamily: theme.fontFamily.medium,
    textDecorationLine: 'underline',
    marginTop: 10,
  }),
  errorTextView: {
    // marginTop: 6,
    width:'90%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf:alignProps.ITEMSCENTER,
  },
  rememberView: {
    marginTop: 8,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  copyrightView: {
    // top: WINDOWHEIGHT / 4.7,
  },
  pinforgot: (orientation) => ({
    marginTop: scale(10),
    flexDirection: FlexProps.DIRECTIONROW,
    // "Forgot Password?" drops below Training rather than off the edge.
    flexWrap: 'wrap',
    rowGap: 8,
    justifyContent:JustifyContentProps.SPACEBETWEEN,
    fontFamily: theme.fontFamily.regular,
    color: Colors.grey12,
  }),
  copyright: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: UpdateAppModal.MARGINTOP_12,
    fontFamily: theme.fontFamily.regular,
    fontStyle: theme.fontStyle.normal,
    marginBottom: UpdateAppModal.MARGINTOP30,
    color: Colors.grey12,
  }),
  loginInputBox: {
    marginTop: scale(10),
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
  },
  loginResetInputBox: {
    marginTop: 10,

    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
    justifyContent: 'center',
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

  resetPasswordInput: {
    marginTop: 10,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
  },
  inputContainerShadow: {
    borderBottomColor: '#D6D6D6',
    borderBottomWidth: 4,
    borderWidth:1,
    borderColor:'#D6D6D6',
    borderRadius:8,
    borderBottomRightRadius: 8,
    borderBottomLeftRadius: 8,
  },

  cancelButton: (orientation, fontSize) => ({
    fontFamily: theme.fontFamily.base,
    fontStyle: theme.fontStyle.normal,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
    textDecorationLine:'underline',
    // paddingHorizontal: orientation === Varaitions.LANDSCAPE ? '5%' : '4.8%',
    flex: 0,
    flexGrow: 0,
  }),
  text: (orientation, fontSize) => ({
    fontFamily: theme.fontFamily.bold,
    fontStyle: theme.fontStyle.normal,
    fontSize: theme.fontSize.xs,
    textAlign: alignProps.ITEMSCENTER,
    color: Colors.white,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP2
        : UpdateAppModal.MARGNTOP3,
  }),

  forgottext: (orientation, fontSize) => ({
    fontFamily: theme.fontFamily.black,
    fontStyle: theme.fontStyle.normal,
    fontSize: theme.fontSize.base,
    textAlign: alignProps.ITEMSCENTER,
    color: Colors.white,
    letterSpacing: 1,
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
  copyRight: (orientation, fontSize) => ({
    alignSelf: alignProps.ITEMSCENTER,
    color: Colors.grey12,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP25
        : UpdateAppModal.MARGINTOP45,
    fontFamily: theme.fontFamily.regular,
    fontStyle: theme.fontStyle.normal,
  }),
  resetcopyRight: (orientation, fontSize) => ({
    alignSelf: alignProps.ITEMSCENTER,
    color: Colors.grey12,
    marginTop:
      orientation === Varaitions.LANDSCAPE
        ? UpdateAppModal.MARGNTOP25
        : UpdateAppModal.MARGINTOP65,
    fontFamily: theme.fontFamily.regular,
    fontStyle: theme.fontStyle.normal,
  }),

  Welcome_view: {
    alignSelf: 'center',
    backgroundColor:'red',
    // height:'10%'
  },

  Service: {
    display: 'flex',
    justifyContent: 'center',
    alignSelf: 'center',
    position: 'absolute',
    bottom: 45,
  },

  COPYRIGHT_TEXT: {
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    fontFamily: theme.fontFamily.regular,
    fontStyle: theme.fontStyle.normal,
    color: Colors.grey12,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.92)', // or semi-transparent black 'rgba(0,0,0,0.5)'
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingTextt: {
    marginTop: 14,
    textAlign: 'center',
    fontSize: theme.fontSize.sm,
    lineHeight: 18,
    color: Colors.grey12,
    fontFamily: theme.fontFamily.regular,
  },
});
export default Loginstyles;
