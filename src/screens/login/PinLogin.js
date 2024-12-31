import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  BackHandler,
  Dimensions,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import LoginHeader from '../../components/organisms/LoginHeader';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import PINCode, {
  hasUserSetPinCode,
  resetPinCodeInternalStates,
} from '@haskkor/react-native-pincode';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {SubNavigation} from '../../navigation/SubNavigation';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {useIsFocused} from '@react-navigation/native';
import {
  FontStyle,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../utils/Values';
import {useFontSize} from '../../components/FontSizeContext';

const PinLogin = ({navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [PINCodeStatus, setPINCodeStatus] = useState('choose');
  const {handleSetPassword} = UseAppContext();
  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [storedCompanyId, setStoredCompanyId] = React.useState('');
  const [pswLength, setPswLength] = useState(false);
  const [rerenderFlag, setRerenderFlag] = useState(false);
  const isFocused = useIsFocused();
  const [count, setCount] = useState(0);
  const [isLandscape, setIsLandscape] = useState(
    Dimensions.get('window').width > Dimensions.get('window').height,
  );

  useEffect(() => {
    const getUserId = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      console.log(user, 'pincheck999t');
      const pswd = await getUserFromStorageAsync(Strings.PSWD);
      const company_Id = await getUserFromStorageAsync(Strings.COMPANY_ID);
      setStoredPswd(pswd);
      setStoredCompanyId(company_Id);
      setStoredUser(user);
    };
    getUserId();
  }, []);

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

  //     useEffect(() => {
  //       const handleOrientationChange = () => {
  //           setIsLandscape(Dimensions.get('window').width > Dimensions.get('window').height);
  //       };

  //       Dimensions.addEventListener('change', handleOrientationChange);
  //   }, [isLandscape]);

  useEffect(() => {
    const handleOrientationChange = ({window}) => {
      setIsLandscape(window.width > window.height);
    };

    const subscription = Dimensions.addEventListener(
      'change',
      handleOrientationChange,
    );

    return () => {
      subscription?.remove();
    };
  }, []);

  const finishProcess = async () => {
    console.log('called999t');

    try {
      const hasPinApp = await hasUserSetPinCode();
      console.log('haspin', hasPinApp);

      if (hasPinApp) {
        SubNavigation({
          to: 'Homepage',
          params: storedUser,
          navigation: navigation,
        });
        handleSetPassword();
      }
    } catch (e) {
      console.log(e);
    }
  };

  const handleNewPasscode = () => {
    resetPinCodeInternalStates();
    setPINCodeStatus('choose');
    setRerenderFlag(!rerenderFlag);
    setPswLength(false);
    setCount(0);
  };

  const handlePinLength = e => {
    if (e === 4 && count === 0) {
      setPswLength(true);
      setCount(count + 1);
    } else if (e === 4 && count === 1) {
      setPswLength(false);
      setCount(0);
    }
  };

  const handleLeftComponent = () => {
    return (
      <TouchableOpacity
        style={
          isLandscape
            ? styles.LeftComponentMainViewLandscape
            : styles.LeftComponentMainView
        }
        onPress={() => {
          handleNewPasscode();
        }}>
        {pswLength ? (
          <Text style={styles.LeftComponentText(fontSize)}>
            {Strings.NEW_PASSCODE}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      scrollEnabled={isLandscape ? true : false}
      contentContainerStyle={[
        styles.scrollViewContainer,
        isLandscape && styles.scrollViewContainerLandscape,
      ]}
      bounces={false}>
      <View style={styles.container} key={isFocused ? 'focused' : 'unfocused'}>
        <StatusBar
          translucent={true}
          backgroundColor={Colors.blue7}
          barStyle={Strings.DARKCONTENT}
        />
        <LoginHeader />
        <PINCode
          status={PINCodeStatus}
          touchIDDisabled={true}
          finishProcess={finishProcess}
          buttonDeleteComponent={eraseCharacter => (
            <TouchableOpacity
              style={[
                {position: 'absolute', zIndex: 100, top: 60},
                styles.LeftComponentText(fontSize),
              ]}
              onPress={() => {
                eraseCharacter();
              }}>
              <Text
                style={[
                  styles.PinCodeColumnDeleteButton,
                  isLandscape && styles.PinCodeColumnDeleteButtonLandscape,
                ]}>
                Delete
              </Text>
            </TouchableOpacity>
          )}
          stylePinCodeButtonCircle={styles.CodeButtonCircle}
          styleMainContainer={
            isLandscape ? styles.MainContainerLandScape : styles.MainContainer
          }
          stylePinCodeCircle={styles.PinCodeCircle}
          stylePinCodeTextButtonCircle={styles.PinCodeTextButtonCircle(
            fontSize,
          )}
          stylePinCodeTextSubtitle={styles.PinCodeTextSubtitle(fontSize)}
          stylePinCodeTextTitle={styles.PinCodeTextTitle(fontSize)}
          buttonDeleteText={Strings.DELETE}
          iconButtonDeleteDisabled={true}
          stylePinCodeColumnDeleteButton={[
            styles.PinCodeColumnDeleteButton,
            isLandscape && styles.PinCodeColumnDeleteButtonLandscape,
          ]}
          stylePinCodeDeleteButtonText={styles.PinCodeDeleteButtonText(
            fontSize,
          )}
          titleChoose={Strings.TITLE_CHOOSE}
          titleConfirm={Strings.TITLE_CONFIRM}
          titleConfirmFailed={Strings.TITLE_CONFIRM_FAILED}
          subtitleError="Please try again"
          numbersButtonOverlayColor={Strings.WHITE}
          stylePinCodeDeleteButtonColorHideUnderlay={Strings.BLACK}
          stylePinCodeDeleteButtonColorShowUnderlay={Strings.BLACK}
          stylePinCodeButtonNumber={Strings.BLACK}
          stylePinCodeColorTitle={Strings.BLACK}
          subtitleChoose=" "
          stylePinCodeColumnButtons={
            isLandscape
              ? styles.PinCodeColumnButtonsLandScape
              : styles.PinCodeColumnButtons
          }
          stylePinCodeColorSubtitleError={Strings.BLACK}
          stylePinCodeColorTitleError={Strings.BLACK}
          bottomLeftComponent={handleLeftComponent}
          getCurrentPinLength={e => {
            handlePinLength(e);
          }}
          key={rerenderFlag ? 'rerender1' : 'rerender2'}
        />

        <View style={isLandscape ? styles.ServiceLandScape : styles.Service}>
          <Text style={styles.COPYRIGHT_TEXT(fontSize)}>
            {Strings.COPYRIGHT}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollViewContainer: {
    flexGrow: 1,
    position: 'relative',
  },
  scrollViewContainerLandscape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  container: {
    flex: 1,
    backgroundColor: Colors.INWHITE,
  },
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    textAlign: alignProps.ITEMSCENTER,
    margin: 10,
    marginTop: 20,
  }),
  button: {
    marginBottom: 10,
    padding: 10,
  },
  bold: {
    fontWeight: 'bold',
  },
  seperator: {
    margin: 10,
    marginVertical: 8,
    borderBottomColor: '#737373',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  CodeButtonCircle: {
    borderColor: 'black',
    borderWidth: 1,
    backgroundColor: Colors.INWHITE,
    color: '#fff',
  },

  MainContainer: {
    backgroundColor: Colors.INWHITE,
    marginBottom: '15%',
  },

  MainContainerLandScape: {
    backgroundColor: Colors.INWHITE,
    marginTop: '3%',
  },

  PinCodeCircle: {
    backgroundColor: Colors.INBLACK,
    height: 20,
    width: 20,
    borderRadius: 40,
    marginLeft: 5,
    marginBottom: '15%',
  },

  PinCodeTextButtonCircle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SIZE30, fontSize),
    fontWeight: '300',
  }),

  PinCodeTextSubtitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: '300',
  }),

  PinCodeTextTitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SIZE25, fontSize),
    fontWeight: '500',
  }),

  PinCodeColumnDeleteButton: {
    top: 0,
    color: Strings.BLACK,
  },

  PinCodeColumnDeleteButtonLandscape: {
    top: -25,
  },

  PinCodeDeleteButtonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: '400',
  }),

  PinCodeColumnButtons: {
    top: '-6%',
  },

  PinCodeColumnButtonsLandScape: {
    top: -8,
  },

  LeftComponentMainView: {
    top: '70%',
    width: 245,
    right: '120%',
  },

  LeftComponentMainViewLandscape: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    position: 'absolute',
    width: 245,
    top: '40%',
    right: '0%',
  },

  LeftComponentText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: '400',
    color: 'black',
  }),

  Service: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.ITEMSCENTER,
    position: 'absolute',
    bottom: 20,
  },

  ServiceLandScape: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.ITEMSCENTER,
    position: 'absolute',
    bottom: '1%',
  },

  COPYRIGHT_TEXT: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontStyle: FontStyle.NORMAL,
    color: Colors.grey12,
  }),
});

export default PinLogin;
