import React, {useEffect} from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
  Platform
} from 'react-native';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {loginUserDataAsync} from '../../services/AuthService';

import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {
  ENTERPASSCODE,
  equipmentAssignArr,
  FORGET_PASSWORD,
  manufactureAssignArr,
  Varaitions,
} from '../../utils/constants';
import db from '../../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {
  transactionqueries,
  maintenancequeries,
} from '../../sqlDatabase/Script.json';
import {insertWorkFlowlistFn} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {localdbStepSummary} from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import localdbStepChoice from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import {HandleModeChange} from '../../utils/OrientationChange';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import insertUser from '../../sqlDatabase/LocalDbComponents/DbLoginUser';
import {LoginValidation} from './ValidateLogin';
import {localdbAllCustomers} from '../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import {localdbAllTechnicians} from '../../sqlDatabase/LocalDbComponents/DbAllTechnicians';
import {localdbSponsor} from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import {localdbSponsorMaintanance} from '../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';
import {localEquipAndManufactureTypes} from '../equipment/components/EquipDropDownAPI';
import {useFontSize} from '../../components/FontSizeContext';

import {localdbMultiplePdfs} from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import {initialBrowseData} from '../../services/WorkOrderService';
import { CustomisedBGActions, scheduleLoginSuccess, stopBackgroundTasks } from '../../services/CustomisedBGActions';

const Login = ({navigation, EsLintIssues}) => {
  const {fontSize} = useFontSize();
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [storedUser, setStoredUser] = React.useState('');
  const [storedPswd, setStoredPswd] = React.useState('');
  const [storedCompanyId, setStoredCompanyId] = React.useState('');
  const [pwdEye, setPwdEye] = React.useState(true);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [isChecked, setIsChecked] = React.useState(false);
  const state = UseAppContext();
  const {hasPin, usePasswordLogin, handleHideResetPin, handleClearPassword} =
    state;
  const orientation = HandleModeChange();
  EsLintIssues &&
    setIsChecked(false) &&
    storedUser &&
    storedPswd &&
    storedCompanyId;



  useEffect(() => {
    // Need to Clarify on this method calling in both offline and online
    stopBackgroundTasks();
    fetchNetInfo();
    UserData();
    getUserId();
    createQueryTables()
  }, []);

  const createQueryTables = () => {
    new Promise((resolve, reject) => {
        db.transaction(tx => {
          const executeQuery = query =>
            new Promise((resolveQuery, rejectQuery) => {
              tx.executeSql(
                query,
                [],
                (_, resultSet) => resolveQuery(resultSet),
                (_, error) => rejectQuery(error),
              );
            });

          const queryPromises = [
            ...maintenancequeries.map(executeQuery),
            ...transactionqueries.map(executeQuery),
          ];

          Promise.all(queryPromises).then(resolve).catch(reject);
        });
      }); 
  }


  const fetchNetInfo = async () => {
    const source = await NetInfo.fetch();
    setinternetConnection(source.isConnected);
  };

  const UserData = async () => {
    try {
      const response = await loginUserDataAsync();
      insertUser(response.data);
    } catch (error) {}
  };

  const getUserId = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const pswd = await getUserFromStorageAsync(Strings.PSWD);
    const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);

    setStoredUser(user);
    setStoredPswd(pswd);
    setStoredCompanyId(company_Id);
  };

  const onLoginSuccessApiHandlers = async () => {
    await insertWorkFlowlistFn();
    await localdbStepSummary();
    localEquipAndManufactureTypes(undefined)
    .then(res => {
      equipmentAssignArr(res.data[0]?.objects);
      manufactureAssignArr(res.data[1]?.objects);
    })
    .catch({});

    Promise.all([
      localdbAllTechnicians(),
      // localEquipAndManufactureTypes(undefined),
      localdbStepChoice(undefined),
      localdbAllCustomers(),
      localdbSponsor(),
      localdbSponsorMaintanance(),

      localdbMultiplePdfs(),
      initialBrowseData(),
    ])
      .then(() => {})
      .catch(_error => {});
  }

  const createTable = async () => {
    try {
      // await new Promise((resolve, reject) => {
      //   db.transaction(tx => {
      //     const executeQuery = query =>
      //       new Promise((resolveQuery, rejectQuery) => {
      //         tx.executeSql(
      //           query,
      //           [],
      //           (_, resultSet) => resolveQuery(resultSet),
      //           (_, error) => rejectQuery(error),
      //         );
      //       });

      //     const queryPromises = [
      //       ...maintenancequeries.map(executeQuery),
      //       ...transactionqueries.map(executeQuery),
      //     ];

      //     Promise.all(queryPromises).then(resolve).catch(reject);
      //   });
      // }); 
      UserData();
      CustomisedBGActions(onLoginSuccessApiHandlers);
      scheduleLoginSuccess()
      
      
      // const val = await getUserFromStorageAsync('pin_login');
      // await saveUserInLocalStorageAsync(String(val), Strings.PASSCODE);
      // if (String(val).length > 0 && val !== null) {
      //   SubNavigation({to: Strings.HOMEPAGE, params: username, navigation});
      // } else {
        if (!hasPin) {
          SubNavigation({to: 'PinLogin', params: username, navigation});
        } else if (usePasswordLogin && hasPin) {
          clearPin();
          SubNavigation({to: 'PinLogin', params: username, navigation});
        } else {
          SubNavigation({to: Strings.HOMEPAGE, params: username, navigation});
        }
      // }
    
    } catch (error) {}
  };

  const handleButton = async () => {
    if (username.length === 0 || password.length === 0) {
      setisvalid(true);
    } else {
      try {
        setIsLoading(true);

        const res = await LoginValidation(
          internetConnection ? username : storedUser,
          internetConnection ? password : storedPswd,
          0,
        );
        if (internetConnection) { 
          await onlineLoginHandler(res)
        } else {
          await offlinePinLoginHandler(res)
        }
      } catch (error) {
        
      } finally {
        setIsLoading(false);
      }
    }
  };

  const onlineLoginHandler = async (res) => {
    if (res.success) {

      const responseData =  res?.data;
      const storageData = {
          ["create_work_order"]: responseData?.create_work_order === '1',
          ["create_equipment"]: responseData?.create_equipment === '1',
          ["create_contact"]: responseData?.create_contact === '1',
          ["communication_enable"]: responseData?.communication_enable === '1',
          [Strings.TECHEMAIL]: responseData?.email,
          [Strings.VIEWLIMIT]: responseData?.viewLimit,
          [Strings.SPONSOR]: responseData?.sponsor,
          [Strings.TECH_ID]: responseData?.techid,
          [Strings.PSWD]:password,
          [Strings.COMPANYID2]:companyId,
          [Strings.ISCHECKED]:isChecked,  // Need to Cross check once, it is not using properly inside the navigation.js
          [Strings.EMPID]: responseData?.techcode,
      };
  
      for (const [key, value] of Object.entries(storageData)) {
        
          await saveUserInLocalStorageAsync(value, key);
      }
     
      setisvalid(false);
      await createTable();
      clearTextInputs();
    } else {
      setisvalid(true);
      seterrTxt(res.reason);
    }
  }

  const offlinePinLoginHandler = (res) => {
    if (res.user_name === storedUser && password === storedPswd) {
            
      SubNavigation({
        to: 'PinLogin',
        params: username,
        navigation: navigation,
      });
    } else {
      setisvalid(true);
      seterrTxt('Invalid credentials');
    }
  }

  
  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  const clearTextInputs = () => {
    setCompanyId('');
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  };

  const clearPin = async () => {
    handleClearPassword();
  };

  return (
    <KeyboardAvoidingView 
    style={{flexGrow:1}}
    behavior={Platform.OS === "ios" ? "padding" : "height"}
   >
     <StatusBar
       translucent={true}
       backgroundColor={Colors.blue7}
       barStyle={Strings.DARKCONTENT}
     />
    <ScrollView 
    scrollEnabled={orientation === Varaitions.LANDSCAPE} 
    contentContainerStyle={{flexGrow:1}}
    keyboardShouldPersistTaps="always"
    >
        <LoginHeader />
        
          <View style={LoginStyles.bodyContainer}>
            <View style={LoginStyles.Welcome_view}>
              <CustomText
                txtStyle={LoginStyles.welcomeText(fontSize)}
                text={Strings.WELCOME}
              />
              <CustomText
                txtStyle={LoginStyles.signintocontinue(fontSize)}
                text={Strings.SIGININTOCONTINUE}
              />
            </View>
            {isvalid === true &&
            (username.length === 0 || password.length === 0) ? (
              <View style={LoginStyles.errorTextView}>
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={Strings.PLEASEENTERVALIDCREDENTIALS}
                />
              </View>
            ) : (
              <View style={LoginStyles.errorTextView}>
                <CustomText
                  txtStyle={LoginStyles.errorText(fontSize)}
                  text={errTxt}
                />
              </View>
            )}
            <View>
              <View style={LoginStyles.inputContainer}>
                <View style={LoginStyles.inputContainerShadow}>
                  <CustomTextInput
                    style={LoginStyles.customTIstyle(fontSize)}
                    placeholder={Strings.USERNAMEEMAIL}
                    value={username}
                    isUserIcon={true}
                    inputStyle={LoginStyles.inputStyle(fontSize)}
                    onChangeText={text => {
                      setUsername(text);
                      setisvalid(false);
                    }}
                    imageurl={require('../../assets/Images/User_main_fill.png')}
                    editable={!isLoading}
                  />

                  <CustomTextInput
                    style={LoginStyles.customTIPswdstyle(orientation, fontSize)}
                    placeholder={Strings.PASSWORD}
                    value={password}
                    inputStyle={LoginStyles.inputStyle(fontSize)}
                    onChangeText={text => {
                      setPassword(text);
                      setisvalid(false);
                    }}
                    imageurl={require('../../assets/Images/lock_main.png')}
                    secureText={pwdEye}
                    pwdIcon={pwdEye === false ? Strings.EYE : Strings.EYE_OFF}
                    pwdSize={20}
                    pwdIconColor={Colors.gray3}
                    handlePwdSecure={handlePwdEyeIcon}
                    editable={!isLoading}
                  />
                </View>
              </View>
              {!isLoading ? (
                <View style={LoginStyles.signinbutton}>
                  <CustomButton
                    btnStyle={LoginStyles.customButton}
                    text={Strings.SIGNIN}
                    textStyle={LoginStyles.buttonText(fontSize)}
                    onClick={handleButton}
                  />
                </View>
              ) : (
                <View
                  style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
                  <ActivityIndicator
                    size={Strings.LARGE}
                    color={Colors.blue7}
                  />
                </View>
              )}

              <View
                style={LoginStyles.pinforgot(orientation, usePasswordLogin)}>
                {usePasswordLogin && (
                  <View>
                    <TouchableOpacity
                      disabled={isLoading}
                      onPress={() => {
                        handleHideResetPin();
                        SubNavigation({
                          to: ENTERPASSCODE,
                          params: '',
                          navigation: navigation,
                        });
                      }}>
                      <CustomText
                        txtStyle={LoginStyles.pin(fontSize)}
                        text={Strings.PINLOGIN}
                      />
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity
                  disabled={isLoading}
                  onPress={() => {
                    SubNavigation({
                      to: FORGET_PASSWORD,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <CustomText
                    txtStyle={LoginStyles.fogotpasTxt(fontSize)}
                    text={Strings.FORGOTPASSWORD}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={LoginStyles.copyrightView}>
              <CustomText
                txtStyle={LoginStyles.copyright(fontSize)}
                text={Strings.COPYRIGHT}
              />
            </View>
          </View>
        
    </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default Login;
