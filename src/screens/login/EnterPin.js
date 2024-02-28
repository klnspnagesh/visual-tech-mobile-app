import {
  StyleSheet,
  View,
  StatusBar,
  Text,
  BackHandler,
  Dimensions,
} from 'react-native';
import PINCode, {
  hasUserSetPinCode,
  resetPinCodeInternalStates,
  deleteUserPinCode,
} from '@haskkor/react-native-pincode';
import React, {useEffect, useState} from 'react';
import LoginHeader from '../../components/organisms/LoginHeader';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import {
  getUserFromStorageAsync,
  getLoginTimeStampStorageAsync,
} from '../../services/LocalStorage';
import {useIsFocused} from '@react-navigation/native';
import {TOKEN} from '../../utils/constants';
import {loginAsync} from '../../services/AuthService';
import {insertWorkFlowlistFn} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {localdbStepSummary} from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import localdbStepChoice from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  maintenancequeries,
  transactionqueries,
} from '../../sqlDatabase/Script.json';
import EnterPinLeftComponent from './EnterPinLeftComponent';
import {FontStyle, FontsFamily, alignProps} from '../../utils/Values';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

const EnterPin = ({navigation, EsLintIssues}) => {
  const {
    handleClearPassword,
    handleShowResetPin,
    resetPin,
    handleUsePasswordLogin,
    handleUsePasswordLoginHide,
  } = UseAppContext();
  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [attempts, setAttempts] = React.useState(1);
  const [timeStamp, setTimeStamp] = useState();
  const [tokenAsync, setTokenAsync] = useState();
  const [usePswLogin, setUsePswLogin] = useState(false);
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
      const use_passcode = await getUserFromStorageAsync('use_passcode_login')
      const pswd = await getUserFromStorageAsync('pswd');
      const company_Id = await getUserFromStorageAsync('companyId');
      const token = await getUserFromStorageAsync(TOKEN);
      const timeStampAsync = await getLoginTimeStampStorageAsync(
        Strings.LOGIN_TIME_STAMP,
      );
      setStoredPswd(pswd);
      setStoredCompanyId(company_Id);
      setStoredUser(user);
      setTimeStamp(timeStampAsync);
      setTokenAsync(token);
      setUsePswLogin(use_passcode)
    };
    getUserId();
  }, []);

  useEffect(()=>{
    resetPinCodeInternalStates()
    setAttempts(0)
  },[isFocused])

  // const storedTimestamp = parseInt(timeStamp, 10)
  // const currentTimestamp = Date.now();
  //   const differenceInMilliseconds = currentTimestamp - storedTimestamp;
  //   // const differenceInMinutes = differenceInMilliseconds / (1000 * 60);
  //   const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60)
  // console.log(storedTimestamp,currentTimestamp,differenceInHours,"ani:::::::::::::::::")

  // const getToken = async () => {
  //   console.log('true')
  //   const timeStampAsync = await getLoginTimeStampStorageAsync(Strings.LOGIN_TIME_STAMP)
  //   const storedTimestamp = parseInt(timeStampAsync, 10)
  //   const currentTimestamp = Date.now();

  //   const differenceInMilliseconds = currentTimestamp - storedTimestamp;
  //   const differenceInMinutes = differenceInMilliseconds / (1000 * 60);
  // const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60)
  // console.log(storedTimestamp,currentTimestamp,differenceInHours,"ani:::::::::::::::::")
  //   console.log(differenceInMinutes, "ani")
  //   if (differenceInMinutes > 1) {
  //     console.log('true chk')
  //     await getRegenerateTokenLogin(tokenAsync)
  //   }
  // }

  // const checkTokenExpiration = async () => {
  //   try {
  //     // Retrieve token expiry time from AsyncStorage
  //     const tokenExpiryTime = getUserFromStorageAsync(TOKEN_EXP_TIME);
  //     if (tokenExpiryTime) {
  //        const currentTime = new Date().getTime();
  //       const expiryTime = parseInt(tokenExpiryTime);
  //       const threshold = 5 * 60 * 1000; // 5 minutes threshold before expiry
  //       if (currentTime) {       //expiryTime - currentTime < threshold
  //           // Token is about to expire, refresh it
  //           const regeratedToken = getUserFromStorageAsync(TOKEN)
  //           console.log(regeratedToken,"calledsdf")
  //            return await getRegenerateTokenLogin(regeratedToken);       }     }
  //            return true; // Token is not expired
  //           } catch (error) {     console.error('Error checking token expiration:', error);
  //           return false; // Unable to determine token expiration
  //          } };

  const createTable = async () => {
    try {
      await new Promise((resolve, reject) => {
        db.transaction(tx => {
          const executeQuery = query => {
            return new Promise((resolveQuery, rejectQuery) => {
              tx.executeSql(
                query,
                [],
                (_, resultSet) => {
                  resolveQuery();
                },
                (_, error) => {
                  rejectQuery(error);
                },
              );
            });
          };

          const queryPromises = [];

          // Execute maintenance queries
          maintenancequeries.forEach(query => {
            queryPromises.push(executeQuery(query));
          });

          // Execute transaction queries
          for (const query of transactionqueries) {
            queryPromises.push(executeQuery(query));
          }
          // Wait for all queries to complete
          Promise.all(queryPromises)
            .then(() => {
              insertWorkFlowlistFn();
              localdbStepSummary();
              localdbStepChoice();
              resolve(); // Resolve the outer promise to indicate completion
            })
            .catch(error => {
              reject(error); // Reject the outer promise if any query fails
            });
        });
      });
    } catch (error) {}
  };

  const refreshTokenFunction = async () => {
    const network = await InternetConnectionCheck();
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const pswd = await getUserFromStorageAsync('pswd');
    const company_Id = await getUserFromStorageAsync('companyId');
    if (user && pswd && company_Id) {
      const res = await loginAsync(user, pswd, company_Id);
      if (network) {
        if (res.success === true) {
          await createTable();
        }
      } else {
        if (res.user_name === user && res.password === pswd) {
          SubNavigation({
            to: Strings.HOMEPAGE,
            params: user,
            navigation: navigation,
          });
        }
      }
    }
  };

  const finishProcess = async () => {
    const hasPin = await hasUserSetPinCode();
    if (hasPin) {
      if (storedPswd && storedCompanyId) {
        refreshTokenFunction();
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

  const handleErrorAttempts = e => {
    if (e === 1) {
      handleShowResetPin();
    }
    if (e === 2) {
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

  // const handleReset = async () => {
  //   await clearPin();
  //   handleClearPassword();
  //   SubNavigation({
  //     to: 'Login',
  //     params: storedUser,
  //     navigation: navigation,
  //   });
  // };



  return (
    <View style={styles.container} key={isFocused ? 'focused' : 'unfocused'}>
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle={Strings.DARKCONTENT}
      />
      <LoginHeader />

      <PINCode
        status="enter"
        touchIDDisabled={true}
        finishProcess={finishProcess}
        stylePinCodeButtonCircle={styles.pinCodeButtonStyle}
        styleMainContainer={styles.pinCodeContain}
        stylePinCodeCircle={styles.pinCodeCircle}
        stylePinCodeTextButtonCircle={styles.pinCodeCircleButton}
        stylePinCodeTextSubtitle={styles.pinCodeTextSubTitle}
        stylePinCodeTextTitle={styles.pinCodeTextTitle}
        buttonDeleteText={Strings.DELETE}
        iconButtonDeleteDisabled={true}
        stylePinCodeColumnDeleteButton={styles.pinCodeDeleteButton}
        stylePinCodeDeleteButtonText={styles.pinCodeDeleteText}
        titleEnter={Strings.TITLE_ENTER}
        numbersButtonOverlayColor={Strings.WHITE}
        stylePinCodeDeleteButtonColorHideUnderlay={Strings.BLACK}
        stylePinCodeDeleteButtonColorShowUnderlay={Strings.BLACK}
        stylePinCodeButtonNumber={Strings.BLACK}
        stylePinCodeColorTitle={Strings.BLACK}
        stylePinCodeHiddenPasswordCircle="red"
        subtitleChoose=" "
        stylePinCodeColumnButtons={styles.PinCodeColumnButtons}
        onFail={e => {
          handlefailed(e);
        }}
        stylePinCodeColorSubtitleError={Strings.BLACK}
        stylePinCodeColorTitleError={Strings.BLACK}
        maxAttempts={5}
        subtitleError={`Invalid Pin. Please try again.${
          3 - attempts
        } Remaining`}
      />

<View style={styles.LeftComponentMainView}>
{resetPin === true || usePswLogin === true ? (
        <EnterPinLeftComponent
        navigation={navigation}
        handleClearPassword={handleClearPassword}
        handleUsePasswordLogin={handleUsePasswordLogin}
        storedUser={storedUser}
        />
        ):null}
      </View>

      <View style={styles.Service}>
        <Text style={styles.COPYRIGHT_TEXT}>{Strings.COPYRIGHT}</Text>
      </View>
    </View>
  );
};

export default EnterPin;

const styles = StyleSheet.create({
  PinCodeColumnButtons: {top: -55},
  pinCodeButtonStyle: {
    borderColor: 'black',
    borderWidth: 1,
    backgroundColor: 'white',
    color: '#fff',
  },
  pinCodeContain: {backgroundColor: Colors.INWHITE, top: -10},
  pinCodeCircleButton: {fontSize: 30, fontWeight: '300'},
  pinCodeCircle: {
    backgroundColor: Colors.INBLACK,
    height: 20,
    width: 20,
    borderRadius: 40,
    top: -30,
    marginLeft: 5,
  },
  pinCodeTextSubTitle: {fontSize: 18, fontWeight: '400'},
  pinCodeTextTitle: {fontSize: 25, fontWeight: '500'},
  pinCodeDeleteButton: {top: 60, color: Colors.INBLACK},
  pinCodeDeleteText: {color: Colors.inred, fontSize: 16, fontWeight: '900'},
  container: {
    flex: 1,
    backgroundColor: 'white',
    position: 'relative',
  },

  LeftComponentMainView: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: Dimensions.get('screen').width / 4.5,
    left: Dimensions.get('screen').width / 25,
  },

  Service: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  COPYRIGHT_TEXT: {
    textAlign: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontStyle: FontStyle.NORMAL,
    color: Colors.grey12,
  },
});
