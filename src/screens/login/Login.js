import React from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {Checkbox} from 'react-native-paper';
import LoginStyles from '../login/LoginStyles';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {SubNavigation} from '../../navigation/SubNavigation';
import LoginHeader from '../../components/organisms/LoginHeader';
import {loginAsync} from '../../services/AuthService';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import CustomText from '../../components/atoms/CustomText';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {BOTTOM_TAB_NAVIGATION, FORGET_PASSWORD} from '../../utils/constants';
import SQLite from 'react-native-sqlite-storage';
// import db from '../../utils/SqliteDb';
import db from '../../sqlDatabase/SqliteMainDb';
import {insertLoginCredentials} from '../../utils/SqliteDb';
import NetInfo from '@react-native-community/netinfo';
import RNFS from 'react-native-fs';
// import sqlqueries from '../../utils/script.txt';
import {
  transactionqueries,
  maintenancequeries,
  dropqueries,
} from '../../sqlDatabase/Script.json';
import {WorkOrderscriptList} from '../../utils/wolistscript.json';
import createTable from '../../sqlDatabase/LocalDbComponents/CreateDbScripts';

const CompanyImg = '../../assets/Images/company.png';

const Login = ({navigation}) => {
  const [username, setUsername] = React.useState('');
  const [companyId, setCompanyId] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [pwdEye, setPwdEye] = React.useState(true);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [connectionStatus, setConnectionStatus] = React.useState(false);
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [wolistTable, setwolistTable] = React.useState();
  const [transaction, settransaction] = React.useState();
  const [attachments, setattachments] = React.useState();
  const [isChecked, setIsChecked] = React.useState(false);

  const clearTextInputs = () => {
    setCompanyId('');
    setUsername('');
    setPassword('');
    setisvalid(false);
    seterrTxt('');
  };

  NetInfo.fetch().then(state => {
    console.log('Connection type', state.type);
    setConnectionStatus(state.type);
    console.log('Is connected?', state.isConnected);
    setinternetConnection(state.isConnected);
  });

  // const createTable = async () => {
  //   console.log('clicked');
  //   try {
  //     db.transaction(tx => {
  //       dropqueries.forEach(query => {
  //         tx.executeSql(query, [], (_, resultSet) => {
  //           console.log(`Drop All Query executed: ${query}`);
  //         });
  //       });

  //       transactionqueries.forEach(query => {
  //         tx.executeSql(query, {}, (_, resultSet) => {
  //           console.log(resultSet, 'line76');
  //           // let result = query.includes('work_order(');
  //           // result === true && console.log(query, 'result');
  //           // result === true &&
  //           //   WorkOrderscriptList.map(it => {
  //           //     // console.log(it.id, 'vijay');
  //           //     insertWorkorderlistFn(it, tx);
  //           //   });

  //           console.log(`transactionQuery executed: ${query}`);
  //           SubNavigation({
  //             to: 'Homepage',
  //             params: username,
  //             navigation: navigation,
  //           });
  //         });
  //       });

  //       // Execute queries from the second array
  //       maintenancequeries.forEach(query => {
  //         tx.executeSql(query, [], (_, resultSet) => {
  //           console.log(`maintenanceQuery executed: ${query}`);
  //         });
  //       });
  //     });
  //   } catch (error) {
  //     console.error('Error executing queries:', error);
  //   }

  //   // try {
  //   //   db.transaction(tx => {
  //   //     transactionqueries.forEach(query => {
  //   //       tx.executeSql(query, [], (_, resultSet) => {
  //   //         console.log(`Query executed: ${query}`);
  //   //       });
  //   //     });
  //   //   });
  //   // } catch (error) {
  //   //   console.error('Error executing queries:', error);
  //   // }

  //   // const promise = new Promise((resolve, reject) => {
  //   //   db.transaction(async tx => {
  //   //     await tx.executeSql(
  //   //       'CREATE TABLE IF NOT EXISTS WorkorderList(id INTEGER PRIMARY KEY AUTOINCREMENT, wrk_ord_nbr INT,customer_nbr INT,customer_name  VARCHAR(20),email_address VARCHAR(20),description VARCHAR(20),address VARCHAR(20),address2 VARCHAR(20),city VARCHAR(20),state VARCHAR(20),zip VARCHAR(20),date_enter date,telephone VARCHAR(10),wrk_status VARCHAR(20));',
  //   //     );
  //   //     setwolistTable('Created wolist Table');
  //   //     await tx.executeSql(
  //   //       'CREATE TABLE IF NOT EXISTS Transactions(transaction_id INTEGER PRIMARY KEY AUTOINCREMENT, table_name VARCHAR(30),index_id INT,server_sync BOOLEAN,server_id INT,FOREIGN KEY(index_id) REFERENCES user_table(id));',
  //   //     );
  //   //     settransaction('Created Transaction table');
  //   //     // await tx.executeSql(
  //   //     //   'CREATE TABLE IF NOT EXISTS Attachments(id INTEGER PRIMARY KEY AUTOINCREMENT, type VARCHAR(20), filename VARCHAR(20), file_type  VARCHAR(20), workorder_id INT, customer_id INT, company_id INT, technician_id INT,equipment_id INT, created_by INT, modified_by INT,created_date Time, modified_date Time, path_url VARCHAR(20), thumbnail VARCHAR(2000), workorder_workflow_id INT, workorder_step_id INT);',
  //   //     // );
  //   //     // setattachments('Created Attachments table');
  //   //     resolve();
  //   //   });
  //   // });
  //   // const path = 'assets/queries/script.sql';
  //   // RNFS.readFileAssets(path, 'utf8')
  //   //   .then(content => {
  //   //     // Process the content here
  //   //     console.log(content, 'line87');
  //   //   })
  //   //   .catch(error => {
  //   //     console.error('Error reading file: ', error);
  //   //   });

  //   //callTables();
  //   // return promise;
  // };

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
        const res = await loginAsync(username, password, companyId);
        console.log(res, 'loginres');
        if (res.success === true) {
          await saveUserInLocalStorageAsync(password, 'pswd');
          await saveUserInLocalStorageAsync(companyId, 'companyId');
          setisvalid(false);

          const jsonValue = res.data.techcode;
          console.log(jsonValue, 'test');
          await saveUserInLocalStorageAsync(isChecked, 'isChecked');
          await saveUserInLocalStorageAsync(jsonValue, 'EmpID');
          clearTextInputs();

          SubNavigation({
            to: BOTTOM_TAB_NAVIGATION,
            params: username,
            navigation: navigation,
          });
          createTable(username, navigation);
        } else {
          Alert.alert('No internet', 'Please check your internet connection.');
          await saveUserInLocalStorageAsync(username, 'EmpID');
          // createTable(username, navigation);
        }
      } catch (error) {
        // Handle error appropriately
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
              <View style={LoginStyles.largeView}>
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
              />
            </View>

            <View style={LoginStyles.pinforgot}>
              <TouchableOpacity
                onPress={() => navigation.navigate('PinLoginScreen')}>
                <CustomText
                  txtStyle={LoginStyles.pin}
                  text={Strings.PINLOGIN}
                />
              </TouchableOpacity>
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
