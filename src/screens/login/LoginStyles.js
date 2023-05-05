import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';

const Loginstyles = StyleSheet.create({
  mainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  inputContainer: {
    height: 140,
    justifyContent: 'center',
    marginTop: 15,
    backgroundColor: '#e9ebec',
    borderRadius: 8,
  },
  customTIstyle: {
    height: 35,
    backgroundColor: '#fff ',
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    fontSize: 20,
    borderBottomWidth: 1,
    paddingHorizontal: 5,
    marginTop: 5,
    borderBottomColor: '#c9cccf',
  },
  customTIPswdstyle: {
    height: 40,
    backgroundColor: '#fff ',
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    fontSize: 20,
    borderBottomWidth: 1,
    paddingHorizontal: 5,
    marginTop: 5,
    borderBottomColor: '#e9ebec',
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: '500',
    color: 'black',
    letterSpacing: 0.4,
  },
  signinbutton: {
    marginTop: 20,
  },
  signintocontinue: {
    fontSize: 22,
    fontWeight: '500',
    color: '#7e8388',
    letterSpacing: 0.4,
  },
  inputStyle: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: 'black',
    fontSize: 18,
    fontWeight: '400',
  },
  errorStyle: {
    color: 'red',
  },
  customButton: {
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#1a60a3',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },

  buttonText: {
    fontSize: 14,
    color: 'white',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    fontWeight: 'bold',
  },
  button: {
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowRadius: 8,
    shadowColor: 'rgba(0, 42, 81, 0.08)',
    shadowOpacity: 1,
    backgroundColor: 'white',
    alignItems: 'center',
    paddingVertical: 15,
    borderRadius: 6,
    marginTop: 80,
  },
  logoContainer: {
    backgroundColor: '#1a60a3',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 80,
  },
  logoTextView: {
    fontSize: 30,
    fontWeight: 'bold',
    color: 'white',
    letterSpacing: 0.5,
  },
  bodyContainer: {
    backgroundColor: 'white',
    flex: 2,
    width: '90%',
    alignSelf: 'center',
    marginTop: 20,
  },
  activityIndicator: {
    alignSelf: 'center',
  },
  loadingText: {
    color: '#60666C',
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 22,
    marginTop: 5,
  },
  remembertxt: {
    textAlign: 'center',
    textDecorationLine: 'underline',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  pin: {
    textDecorationLine: 'underline',
    fontSize: 18,
    fontWeight: '600',
  },
  fogotpasTxt: {
    textDecorationLine: 'underline',
    fontSize: 18,
    fontWeight: '600',
  },
  rememberView: {marginTop: 8},
  copyrightView: {marginTop: '30%', justifyContent: 'space-around'},
  pinforgot: {
    marginTop: '10%',
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  copyright: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
export default Loginstyles;
