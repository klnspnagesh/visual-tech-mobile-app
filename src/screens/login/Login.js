import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {loginAsync} from '../../services/AuthService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {FORGET_PASSWORD} from '../../utils/constants';
import db from '../../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {
  transactionqueries,
  maintenancequeries,
} from '../../sqlDatabase/Script.json';
import {Checkbox} from 'react-native-paper';
import {insertWorkFlowlistFn} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {localdbStepSummary} from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import localdbStepChoice from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

const CompanyImg = '../../assets/Images/company.png';

const Login = ({navigation}) => {
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [pwdEye, setPwdEye] = React.useState(true);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  // const [connectionStatus, setConnectionStatus] = React.useState(false);
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [isChecked, setIsChecked] = React.useState(false); // Initialize isChecked state

  const clearTextInputs = () => {
    setCompanyId('');
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  };

  NetInfo.fetch().then(state => {
    // setConnectionStatus(state.type);
    setinternetConnection(state.isConnected);
  });

  const connectionCheck = React.useCallback(async () => {
    const network = await InternetConnectionCheck();
    setinternetConnection(network);
  }, []);

  React.useEffect(() => {
    connectionCheck();
  }, [connectionCheck]);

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
              SubNavigation({
                to: 'Homepage',
                params: username,
                navigation: navigation,
              });

              resolve(); // Resolve the outer promise to indicate completion
            })
            .catch(error => {
              reject(error); // Reject the outer promise if any query fails
            });
        });
      });
    } catch (error) {}
  };

  const handleButton = async () => {
    if (
      companyId.length === 0 ||
      username.length === 0 ||
      password.length === 0
    ) {
      setisvalid(true);
    } else {
      try {
        setIsLoading(true);
        if (internetConnection) {
          const res = await loginAsync(username, password, companyId);
          if (res.success === true) {
            await saveUserInLocalStorageAsync(true, 'preAuthTracker');
            await saveUserInLocalStorageAsync(password, 'pswd');
            await saveUserInLocalStorageAsync(companyId, 'companyId');
            setisvalid(false);
            const jsonValue = res.data.techcode;
            await saveUserInLocalStorageAsync(isChecked, 'isChecked');
            await saveUserInLocalStorageAsync(jsonValue, 'EmpID');

            // SubNavigation({
            //   to: 'Homepage',
            //   params: username,
            //   navigation: navigation,
            // });
            createTable();
            clearTextInputs();
          } else {
            setisvalid(true);
            seterrTxt(res.reason);
          }
        } else {
          const user = await getUserFromStorageAsync(Strings.EMPID);
          const pswd = await getUserFromStorageAsync('pswd');
          const company_Id = await getUserFromStorageAsync('companyId');
          SubNavigation({
            to: 'Homepage',
            params: username,
            navigation: navigation,
          });
          // Alert.alert('No internet', 'Please check your internet connection.');
          // createTable();
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handlePwdEyeIcon = () => {
    setPwdEye(!pwdEye);
  };

  return (
    <KeyboardAvoidingView style={LoginStyles.mainView} behavior="padding">
      <StatusBar
        translucent={true}
        backgroundColor={Colors.blue7}
        barStyle="dark-content"
      />

      <View style={LoginStyles.container}>
        <LoginHeader />
        <View style={LoginStyles.bodyContainer}>
          <CustomText
            txtStyle={LoginStyles.welcomeText}
            text={Strings.WELCOME}
          />
          <CustomText
            txtStyle={LoginStyles.signintocontinue}
            text={Strings.SIGININTOCONTINUE}
          />
          <View />

          {isvalid === true &&
          (companyId.length === 0 ||
            username.length === 0 ||
            password.length === 0) ? (
            <View style={LoginStyles.errorTextView}>
              <CustomText
                txtStyle={LoginStyles.errorText}
                text={Strings.PLEASEENTERVALIDCREDENTIALS}
              />
            </View>
          ) : (
            <View style={LoginStyles.errorTextView}>
              <CustomText txtStyle={LoginStyles.errorText} text={errTxt} />
            </View>
          )}
          <View>
            <View style={LoginStyles.inputContainer}>
              <View>
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={Strings.COMPANYID}
                  value={companyId}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setCompanyId(text);
                    setisvalid(false);
                  }}
                  imageurl={require(CompanyImg)}
                />
                <CustomTextInput
                  style={LoginStyles.customTIstyle}
                  placeholder={Strings.USERNAMEEMAIL}
                  value={username}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setUsername(text);
                    setisvalid(false);
                  }}
                  imageurl={require('../../assets/Images/user.png')}
                />

                <CustomTextInput
                  style={LoginStyles.customTIPswdstyle}
                  placeholder={Strings.PASSWORD}
                  value={password}
                  inputStyle={LoginStyles.inputStyle}
                  onChangeText={text => {
                    setPassword(text);
                    setisvalid(false);
                  }}
                  imageurl={require('../../assets/Images/lock.png')}
                  secureText={pwdEye}
                  pwdIcon={pwdEye === false ? 'eye' : 'eye-off'}
                  pwdSize={20}
                  pwdIconColor={Colors.gray3}
                  handlePwdSecure={handlePwdEyeIcon}
                />
              </View>
            </View>
            {!isLoading ? (
              <View style={LoginStyles.signinbutton}>
                <CustomButton
                  btnStyle={LoginStyles.customButton}
                  text={Strings.SIGNIN}
                  textStyle={LoginStyles.buttonText}
                  onClick={handleButton}
                />
              </View>
            ) : (
              <View
                style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
                <ActivityIndicator size="large" color={Colors.blue7} />
              </View>
            )}

            <View style={[LoginStyles.rememberView, LoginStyles.checkBoxView]}>
              <CustomText
                txtStyle={LoginStyles.remembertxt}
                text={Strings.REMEMBERME}
              />
              <Checkbox
                status={isChecked ? 'checked' : 'unchecked'}
                onPress={() => setIsChecked(!isChecked)}
                style={LoginStyles.checkboxStyle}
              />
            </View>

            <View style={LoginStyles.pinforgot}>
              <CustomText txtStyle={LoginStyles.pin} text={Strings.PINLOGIN} />
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: FORGET_PASSWORD,
                    params: '',
                    navigation: navigation,
                  });
                }}>
                <CustomText
                  txtStyle={LoginStyles.fogotpasTxt}
                  text={Strings.FORGOTPASSWORD}
                />
              </TouchableOpacity>
            </View>

            <View style={LoginStyles.copyrightView}>
              <CustomText
                txtStyle={LoginStyles.copyright}
                text={Strings.COPYRIGHT}
              />
            </View>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Login;
