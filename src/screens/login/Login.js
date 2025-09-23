import React, {useEffect, useState} from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Text,
  Image,
  Platform,
} from 'react-native';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {loginUserDataAsync} from '../../services/AuthService';

import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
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
import {localdbAllTechnicians} from '../../sqlDatabase/LocalDbComponents/DbAllTechnicians';
import {localdbSponsor} from '../../sqlDatabase/LocalDbComponents/DbSponsor';
import {localdbSponsorMaintanance} from '../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';
import {localEquipAndManufactureTypes} from '../equipment/components/EquipDropDownAPI';
import {useFontSize} from '../../components/FontSizeContext';

import {localdbMultiplePdfs} from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import {
  downloadMasterFields,
  downloadPreferences,
  downloadTagsBasedOnSponsor,
  initialBrowseData,
} from '../../services/WorkOrderService';
import {
  CustomisedBGActions,
  scheduleLoginSuccess,
  stopBackgroundTasks,
} from '../../services/CustomisedBGActions.android';

import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { alignProps, FontsFamily } from '../../utils/Values';
import { SafeAreaView } from 'react-native-safe-area-context';
import DeviceInfo from 'react-native-device-info';

const Login = ({ navigation, EsLintIssues }) => {

  const appVersion = DeviceInfo.getVersion();
  const { fontSize } = useFontSize();
  const [username, setUsername] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [password, setPassword] = useState('');
  const [storedUser, setStoredUser] =useState('');
  const [storedPswd, setStoredPswd] =useState('');
  const [storedCompanyId, setStoredCompanyId] =useState('');
  const [pwdEye, setPwdEye] =useState(true);
  const [isvalid, setisvalid] =useState(false);
  const [errTxt, seterrTxt] =useState('');
  const [isLoading, setIsLoading] =useState(false);
  const [internetConnection, setinternetConnection] =useState(false);
  const [isChecked, setIsChecked] =useState(false);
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
    stopBackgroundTasks();
    fetchNetInfo();
    UserData();
    getUserId();
    createQueryTables();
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
  };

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
      // downloadPreferences(),
      // localdbAllCustomers(),
      downloadPreferences(),
      downloadMasterFields(),
      localdbSponsor(),
      localdbSponsorMaintanance(),
      downloadTagsBasedOnSponsor(),
      localdbMultiplePdfs(),
      initialBrowseData(),
    ])
      .then(() => {})
      .catch(_error => {});
  };

  const createTable = async () => {
    try {
      UserData();
      if (Platform.OS === 'android') {
        CustomisedBGActions(onLoginSuccessApiHandlers);
        scheduleLoginSuccess();
      } else {
        await onLoginSuccessApiHandlers();
      }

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
        await removeUserFromStorageAsync(Strings.PERSISTENCE_KEY);

        const res = await LoginValidation(
          internetConnection ? username : storedUser,
          internetConnection ? password : storedPswd,
          0,
        );
        if (internetConnection) {
          await onlineLoginHandler(res);
        } else {
          await offlinePinLoginHandler(res);
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    }
  };

  const onlineLoginHandler = async res => {
    if (res.success) {
      const responseData = res?.data;
      const storageData = {
        ['create_work_order']: responseData?.create_work_order === '1',
        ['create_equipment']: responseData?.create_equipment === '1',
        ['create_contact']: responseData?.create_contact === '1',
        ['communication_enable']: responseData?.communication_enable === '1',
        [Strings.TECHEMAIL]: responseData?.email,
        [Strings.VIEWLIMIT]: responseData?.viewLimit,
        [Strings.SPONSOR]: responseData?.sponsor,
        [Strings.TECH_ID]: responseData?.techid,
        [Strings.PSWD]: password,
        [Strings.COMPANYID2]: responseData?.company_id,
        [Strings.ISCHECKED]: isChecked,
        [Strings.EMPID]: responseData?.techcode,
        [Strings.DIVISION_ID]: responseData?.company_id,
        [Strings.TECH_AVATAR]: responseData?.technician_avatar,
        [Strings.TECH_NAME]: responseData?.technician_name,
        [Strings.USER_ID]: responseData?.user_id,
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
  };

  const offlinePinLoginHandler = res => {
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
  };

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
    <SafeAreaView style={{flex:1}} edges={['left','right']}>
      <KeyboardAwareScrollView style={{flex:1}} contentContainerStyle={{flexGrow: 1}} 
      bounces={false}
      keyboardShouldPersistTaps={'handled'} enableOnAndroid>


        <LoginHeader /> 


        <View style={LoginStyles.welcomeStyles}>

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
        <View style={{alignSelf:'center',width:'95%'}}>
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

          <View style={LoginStyles.pinforgot(orientation, usePasswordLogin)}>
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
              <Text style={LoginStyles.fogotpasTxt(fontSize)}>{Strings.FORGOTPASSWORD}</Text>
            </TouchableOpacity>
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
              <ActivityIndicator size={Strings.LARGE} color={Colors.blue7} />
            </View>
          )}
        </View>

        <View style={LoginStyles.poweredByStyles}>
          <Text style={{ textAlign: 'center' }}>Powered By</Text>
          <View style={LoginStyles.imageStyles}>
            <Image
              source={require('../../assets/Images/nlogo.png')}
              size={10}
              style={{ height: 80, width: 100 }}
              resizeMode='contain'
            />
            <Image
              source={require('../../assets/Images/vtLogo.png')}
              size={10}
              style={{ height: 70, width: 100 }}
              resizeMode='contain'
            />
          </View>
        </View>
        <View style={{padding: 10}}>
          <Text style={{
            textAlign: alignProps.ITEMSCENTER,
            alignItems: alignProps.ITEMSCENTER,
            fontFamily: FontsFamily.SOFIAPROREGULAR,
            color: Colors.grey12,
          }}>App Version: {appVersion}</Text>
        </View>


        <View style={{ padding: 0 }}>
          <Text style={{
            textAlign: alignProps.ITEMSCENTER,
            alignItems: alignProps.ITEMSCENTER,
            fontFamily: FontsFamily.SOFIAPROREGULAR,
            color: Colors.grey12,
          }}>{Strings.COPYRIGHT}</Text>
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

export default Login;
