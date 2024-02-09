import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
  Image,
  BackHandler,
} from 'react-native';
import PINCode, {
  hasUserSetPinCode,
  resetPinCodeInternalStates,
  deleteUserPinCode,
} from '@haskkor/react-native-pincode';
import React, {useEffect} from 'react';
import LoginHeader from '../../components/organisms/LoginHeader';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import LoginStyles from '../login/LoginStyles';
import CustomText from '../../components/atoms/CustomText';
import {SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import {WINDOWWIDTH} from '../../utils/constants';

const EnterPin = ({navigation}) => {
  const {
    handleClearPassword,
    handleShowResetPin,
    resetPin,
    handleUsePasswordLogin,
    handleUsePasswordLoginHide,
  } = UseAppContext();
  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [attempts, setAttempts] = React.useState(null);
  const [storedCompanyId, setStoredCompanyId] = React.useState('');
  const isFocused = useIsFocused();

  useEffect(() => {
    const backAction = () => {
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );
    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const pswd = await getUserFromStorageAsync('pswd');
      const company_Id = await getUserFromStorageAsync('companyId');
      setStoredPswd(pswd);
      setStoredCompanyId(company_Id);
      setStoredUser(user);
    };
    getUserId();
  }, []);

  const finishProcess = async () => {
    const hasPin = await hasUserSetPinCode();
    if (hasPin) {
      if (storedPswd && storedCompanyId) {
        SubNavigation({
          to: 'Homepage',
          params: storedUser,
          navigation: navigation,
        });
      } else {
        navigation.navigate('Login');
      }
    }
  };

  const clearPin = async () => {
    await deleteUserPinCode();
    await resetPinCodeInternalStates();
    navigation.navigate('Login');
    handleClearPassword();
  };

  const LeftComponentCreatePassword = () => {
    return (
      <View style={{marginTop: 7}}>
        <TouchableOpacity
          onPress={() => {
            handleUsePasswordLogin();
            handleClearPassword();
            SubNavigation({
              to: 'Login',
              params: storedUser,
              navigation: navigation,
            });
          }}>
          <Text
            style={{
              marginTop: 3,
              width: WINDOWWIDTH,
              fontSize: FontsValues.MEDIUM,
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
              color: 'black',
              paddingHorizontal: '50%',
              // textAlign: 'center',
            }}>
            Use Password Login
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const handleErrorAttempts = e => {
    if (e === 1) {
      handleShowResetPin();
    }
    if (e === 2) {
      console.log('second');
    } else if (e >= 3) {
      handleUsePasswordLoginHide();
      handleClearPassword();
      clearPin();
      SubNavigation({
        to: 'Login',
        params: storedUser,
        navigation: navigation,
      });
    }
  };

  const handlefailed = e => {
    handleShowResetPin();
    if (e) {
      setAttempts(e);
      handleErrorAttempts(e);
    }
  };

  const handleReset = async () => {
    await clearPin();
    handleClearPassword();
    SubNavigation({
      to: 'Login',
      params: storedUser,
      navigation: navigation,
    });
  };

  return (
    <View style={styles.container} key={isFocused ? 'focused' : 'unfocused'}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle={Strings.DARKCONTENT}
      />
      <LoginHeader />

      {/* still in conformation  */}
      {/* {resetPin &&
        (<View style={{ position: 'absolute', top: 275, zIndex: 100, right: 5 }}>
          <TouchableOpacity onPress={() => { handleReset() }}>
            <Image
              source={require('../../assets/Images/lock_reset.png')}
              style={{ height: 30, width: 30 }}
              resizeMode='contain'
            />
          </TouchableOpacity>
        </View>)} */}

      <PINCode
        status="enter"
        touchIDDisabled={true}
        finishProcess={finishProcess}
        stylePinCodeButtonCircle={{
          borderColor: 'black',
          borderWidth: 1,
          backgroundColor: 'white',
          color: '#fff !important',
        }}
        styleMainContainer={{backgroundColor: 'white'}}
        stylePinCodeCircle={{
          backgroundColor: 'black',
          height: 20,
          width: 20,
          borderRadius: 40,
          top: -35,
        }}
        stylePinCodeTextButtonCircle={{fontSize: 30, fontWeight: '900'}}
        stylePinCodeTextSubtitle={{fontSize: 18, fontWeight: '300'}}
        stylePinCodeTextTitle={{
          fontSize: 25,
          fontWeight: '500',
          marginBottom: 0,
        }}
        bottomLeftComponent={resetPin && LeftComponentCreatePassword}
        buttonDeleteText="Delete"
        iconButtonDeleteDisabled={true}
        stylePinCodeColumnDeleteButton={{
          top: 25,
          color: 'black',
        }}
        stylePinCodeDeleteButtonText={{
          color: 'red',
          fontSize: 16,
          fontWeight: '900',
          letterSpacing: 0.8,
          fontFamily: FontsFamily.SOFIAPROMEDIUM,
        }}
        titleEnter="Login passcode required"
        numbersButtonOverlayColor="white"
        stylePinCodeDeleteButtonColorHideUnderlay="black"
        stylePinCodeDeleteButtonColorShowUnderlay="black"
        stylePinCodeButtonNumber="black"
        stylePinCodeColorTitle="black"
        stylePinCodeHiddenPasswordCircle="red"
        subtitleChoose=" "
        stylePinCodeColumnButtons={{top: -60}}
        onFail={e => {
          handlefailed(e);
        }}
        colorPasswordError="yellow"
        stylePinCodeColorSubtitleError="black"
        stylePinCodeColorTitleError="black"
        maxAttempts={5}
      />
    </View>
  );
};

export default EnterPin;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FCFF',
    // position: 'relative',
  },

  LeftComponentMainView: {
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    // alignItems: alignProps.ITEMSCENTER,
    flex: 1,

    // display: 'flex',

    // top: -16,
    // width: 150,
    // right: 80,
  },

  LeftComponentText: {
    fontSize: 16,
    fontWeight: '900',
    color: 'black',
  },
});
