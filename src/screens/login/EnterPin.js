// import {
//   StyleSheet,
//   View,
//   StatusBar,
//   Text,
//   BackHandler,
//   Dimensions,
//   ScrollView,
//   TouchableOpacity,
// } from 'react-native';
// import PINCode, {
//   hasUserSetPinCode,
//   resetPinCodeInternalStates,
//   deleteUserPinCode,
// } from '@haskkor/react-native-pincode';
// import React, {useEffect, useState} from 'react';
// import LoginHeader from '../../components/organisms/LoginHeader';
// import Colors from '../../utils/Colors';
// import Strings from '../../utils/Strings';
// import {SubNavigation} from '../../navigation/SubNavigation';
// import {UseAppContext} from '../AppContextLogin/LoginAppContext';
// import {
//   getUserFromStorageAsync,
//   getLoginTimeStampStorageAsync,
// } from '../../services/LocalStorage';
// import {useIsFocused} from '@react-navigation/native';
// import {TOKEN} from '../../utils/constants';
// import {getmaintenanceData, loginAsync} from '../../services/AuthService';
// import {insertWorkFlowlistFn} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
// import {localdbStepSummary} from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
// import localdbStepChoice from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
// import EnterPinLeftComponent from './EnterPinLeftComponent';
// import {
//   FontStyle,
//   FontsFamily,
//   FontsValues,
//   JustifyContentProps,
//   alignProps,
//   increaseFontSize,
// } from '../../utils/Values';
// import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
// import {localEquipAndManufactureTypes} from '../equipment/components/EquipDropDownAPI';
// import {useFontSize} from '../../components/FontSizeContext';
// import {localdbSponsor} from '../../sqlDatabase/LocalDbComponents/DbSponsor';
// import {localdbSponsorMaintanance} from '../../sqlDatabase/LocalDbComponents/DbSponsorMaintenance';

// const EnterPin = ({navigation, route}) => {
//   const {
//     handleClearPassword,
//     handleShowResetPin,
//     resetPin,
//     handleUsePasswordLogin,
//     handleUsePasswordLoginHide,
//   } = UseAppContext();
//   const {fontSize, iconSize} = useFontSize();
//   const [storedUser, setStoredUser] = React.useState('');
//   const [storedPswd, setStoredPswd] = React.useState('');
//   const [attempts, setAttempts] = React.useState(1);
//   const [timeStamp, setTimeStamp] = useState();
//   const [tokenAsync, setTokenAsync] = useState();
//   const [usePswLogin, setUsePswLogin] = useState(false);
//   const [storedCompanyId, setStoredCompanyId] = React.useState('');
//   const [isLandscape, setIsLandscape] = useState(
//     Dimensions.get('window').width > Dimensions.get('window').height,
//   );
//   const isFocused = useIsFocused();

//   useEffect(() => {
//     const backAction = () => {
//       return true;
//     };

//     const backHandler = BackHandler.addEventListener(
//       'hardwareBackPress',
//       backAction,
//     );
//     return () => backHandler.remove();
//   }, []);

//   useEffect(() => {
//     const getUserId = async () => {
//       const user = await getUserFromStorageAsync(Strings.EMPID);
//       const use_passcode = await getUserFromStorageAsync(
//         Strings.USE_PASSCODE_LOGIN,
//       );
//       const pswd = await getUserFromStorageAsync(Strings.PSWD);
//       const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);
//       const token = await getUserFromStorageAsync(TOKEN);
//       const timeStampAsync = await getLoginTimeStampStorageAsync(
//         Strings.LOGIN_TIME_STAMP,
//       );
//       setStoredPswd(pswd);
//       setStoredCompanyId(company_Id);
//       setStoredUser(user);
//       setTimeStamp(timeStampAsync);
//       setTokenAsync(token);
//       setUsePswLogin(use_passcode);
//     };
//     getUserId();
//   }, []);

//   // useEffect(() => {
//   //   resetPinCodeInternalStates();
//   //   setAttempts(0);
//   // }, [isFocused]);

//   // useEffect(() => {
//   //   const handleOrientationChange = () => {
//   //     setIsLandscape(
//   //       Dimensions.get('window').width > Dimensions.get('window').height,
//   //     );
//   //   };

//   //   Dimensions.addEventListener('change', handleOrientationChange);
//   //   return () => {
//   //     Dimensions.removeEventListener('change', handleOrientationChange);
//   //   };
//   // }, []);

//   const refreshTokenFunction = async () => {
//     try {
//       const network = await InternetConnectionCheck();
//       const user = await getUserFromStorageAsync(Strings.EMPID);
//       const pswd = await getUserFromStorageAsync(Strings.PSWD);
//       const company_Id = await getUserFromStorageAsync(Strings.SPONSOR);

//       if (user && pswd && company_Id) {
//         const res = await loginAsync(user, pswd, company_Id);
//         // const loginTime = await getUserFromStorageAsync(
//         //   Strings.LOGIN_TIME_STAMP,
//         // );

//         if (network && res.success === true) {
//           const maintenanceData = await getmaintenanceData();

//           // Execute these methods in the background
//           Promise.all([
//             insertWorkFlowlistFn(maintenanceData?.workflows),
//             localdbStepSummary(maintenanceData?.workflowSteps),
//             localdbStepChoice(maintenanceData?.workflowStepsChoices),
//             localEquipAndManufactureTypes(maintenanceData?.maintenanceData),
//             localdbSponsor(),
//             localdbSponsorMaintanance(),
//           ])
//             .then(() => {})
//             .catch(error => {
//               console.error('Error in background tasks:', error);
//             });
//         }

//         // Proceed with navigation immediately
//         if (res.user_name === user && res.password === pswd) {
//           SubNavigation({
//             to: Strings.HOMEPAGE,
//             params: user,
//             navigation: navigation,
//           });
//         }
//       }
//     } catch (error) {
//       console.error('Error in refreshTokenFunction:', error);
//     }
//   };

//   const finishProcess = async () => {
//     const hasPin = await hasUserSetPinCode();
//     if (hasPin) {
//       if (
//         storedPswd &&
//         storedCompanyId &&
//         route?.params === `${Strings.PIN_MANAGER}`
//       ) {
//         await deleteUserPinCode();
//         refreshTokenFunction();
//         SubNavigation({
//           to: 'PinLogin',
//           params: storedUser,
//           navigation: navigation,
//         });
//       } else if (storedPswd && storedCompanyId) {
//         refreshTokenFunction();
//         SubNavigation({
//           to: 'Homepage',
//           params: storedUser,
//           navigation: navigation,
//         });
//       } else {
//         navigation.navigate('Login');
//       }
//     }
//   };

//   const clearPin = async () => {
//     await deleteUserPinCode();
//     await resetPinCodeInternalStates();
//     navigation.navigate('Login');
//     handleClearPassword();
//   };

//   const handleErrorAttempts = e => {
//     if (e === 1) {
//       handleShowResetPin();
//     }
//     if (e === 2) {
//     } else if (e >= 3) {
//       handleUsePasswordLoginHide();
//       handleClearPassword();
//       clearPin();
//       SubNavigation({
//         to: 'Login',
//         params: storedUser,
//         navigation: navigation,
//       });
//     }
//   };

//   const handlefailed = e => {
//     handleShowResetPin();
//     if (e) {
//       setAttempts(e);
//       handleErrorAttempts(e);
//     }
//   };

//   const handleLeftComponent = () => {
//     return (
//       <View
//         style={[
//           styles.LeftComponentMainView,
//           isLandscape && styles.LeftComponentMainViewLandscape,
//         ]}>
//         {route.params === 'PinManager' ? (
//           <EnterPinLeftComponent
//             navigation={navigation}
//             handleClearPassword={handleClearPassword}
//             handleUsePasswordLogin={handleUsePasswordLogin}
//             storedUser={storedUser}
//             pinManager={route?.params}
//             isLandscape={isLandscape}
//           />
//         ) : resetPin === true || usePswLogin === true ? (
//           <EnterPinLeftComponent
//             navigation={navigation}
//             handleClearPassword={handleClearPassword}
//             handleUsePasswordLogin={handleUsePasswordLogin}
//             storedUser={storedUser}
//             isLandscape={isLandscape}
//           />
//         ) : null}
//       </View>
//     );
//   };

//   return (
//     <ScrollView
//       scrollEnabled={isLandscape ? true : false}
//       contentContainerStyle={[
//         styles.scrollViewContainer,
//         isLandscape && styles.scrollViewContainerLandscape,
//       ]}
//       bounces={false}>
//       <View style={styles.container} key={isFocused ? 'focused' : 'unfocused'}>
//         <StatusBar
//           translucent={true}
//           backgroundColor={Colors.blue7}
//           barStyle={Strings.DARKCONTENT}
//         />
//         <LoginHeader isLandscape={isLandscape} />

//         <PINCode
//           status="enter"
//           touchIDDisabled={true}
//           finishProcess={finishProcess}
//           buttonDeleteComponent={eraseCharacter => (
//             <TouchableOpacity
//               style={[
//                 {position: 'absolute', zIndex: 100, top: 60},
//                 styles.LeftComponentText(fontSize),
//               ]}
//               onPress={() => {
//                 eraseCharacter();
//               }}>
//               <Text
//                 style={[
//                   styles.PinCodeColumnDeleteButton,
//                   isLandscape && styles.PinCodeColumnDeleteButtonLandscape,
//                 ]}>
//                 Delete
//               </Text>
//             </TouchableOpacity>
//           )}
//           stylePinCodeButtonCircle={styles.pinCodeButtonStyle}
//           styleMainContainer={
//             isLandscape ? styles.MainContainerLandScape : styles.MainContainer
//           }
//           stylePinCodeCircle={styles.pinCodeCircle}
//           stylePinCodeTextButtonCircle={styles.pinCodeCircleButton(fontSize)}
//           stylePinCodeTextSubtitle={styles.pinCodeTextSubTitle(fontSize)}
//           stylePinCodeTextTitle={styles.pinCodeTextTitle(fontSize)}
//           buttonDeleteText={Strings.DELETE}
//           iconButtonDeleteDisabled={true}
//           stylePinCodeColumnDeleteButton={[
//             styles.PinCodeColumnDeleteButton,
//             isLandscape && styles.PinCodeColumnDeleteButtonLandscape,
//           ]}
//           stylePinCodeDeleteButtonText={styles.pinCodeDeleteText(fontSize)}
//           titleEnter={
//             route?.params === `${Strings.PIN_MANAGER}`
//               ? Strings.PIN_MANAGER_TEXT
//               : Strings.TITLE_ENTER
//           }
//           numbersButtonOverlayColor={Strings.WHITE}
//           stylePinCodeDeleteButtonColorHideUnderlay={Strings.BLACK}
//           stylePinCodeDeleteButtonColorShowUnderlay={Strings.BLACK}
//           stylePinCodeButtonNumber={Strings.BLACK}
//           stylePinCodeColorTitle={Strings.BLACK}
//           subtitleChoose=" "
//           stylePinCodeColumnButtons={
//             isLandscape
//               ? styles.PinCodeColumnButtonsLandScape
//               : styles.PinCodeColumnButtons
//           }
//           bottomLeftComponent={handleLeftComponent}
//           onFail={e => {
//             handlefailed(e);
//           }}
//           stylePinCodeColorSubtitleError={Strings.BLACK}
//           stylePinCodeColorTitleError={Strings.BLACK}
//           maxAttempts={5}
//           subtitleError={`${Strings.INVALID_TEXT}${3 - attempts} ${
//             Strings.REMAINING
//           }`}
//         />

//         <View style={isLandscape ? styles.ServiceLandScape : styles.Service}>
//           <Text style={styles.COPYRIGHT_TEXT(fontSize)}>
//             {Strings.COPYRIGHT}
//           </Text>
//         </View>
//       </View>
//     </ScrollView>
//   );
// };

// export default EnterPin;

// const styles = StyleSheet.create({
//   PinCodeColumnButtons: {
//     top: '-6%',
//   },

//   LeftComponentText: fontSize => ({
//     fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
//     fontWeight: '400',
//     color: 'black',
//   }),

//   PinCodeColumnButtonsLandScape: {
//     top: -8,
//   },

//   scrollViewContainer: {
//     flexGrow: 1,
//     position: 'relative',
//   },

//   scrollViewContainerLandscape: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   MainContainer: {
//     backgroundColor: Colors.INWHITE,
//     marginBottom: '15%',
//   },

//   MainContainerLandScape: {
//     backgroundColor: Colors.INWHITE,
//     marginTop: '3%',
//   },

//   pinCodeButtonStyle: {
//     borderColor: Colors.INBLACK,
//     borderWidth: 1,
//     backgroundColor: Colors.INWHITE,
//     color: '#fff',
//   },

//   pinCodeCircleButton: fontSize => ({
//     fontSize: increaseFontSize(FontsValues.SIZE30, fontSize),
//     fontWeight: '300',
//   }),

//   pinCodeCircle: {
//     backgroundColor: Colors.INBLACK,
//     height: 20,
//     width: 20,
//     borderRadius: 40,
//     marginLeft: 5,
//     marginBottom: '15%',
//   },

//   PinCodeColumnDeleteButton: {
//     top: 0,
//     color: Strings.BLACK,
//   },

//   PinCodeColumnDeleteButtonLandscape: {
//     top: -25,
//   },

//   pinCodeTextSubTitle: fontSize => ({
//     fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
//     fontWeight: '300',
//   }),
//   pinCodeTextTitle: fontSize => ({
//     fontSize: increaseFontSize(FontsValues.SIZE25, fontSize),
//     fontWeight: '500',
//   }),

//   pinCodeDeleteText: fontSize => ({
//     color: Colors.inred,
//     fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
//     fontWeight: '400',
//   }),

//   container: {
//     flex: 1,
//     backgroundColor: Strings.WHITE,
//   },

//   LeftComponentMainView: {
//     top: '70%',
//     width: 245,
//     right: '120%',
//   },

//   LeftComponentMainViewLandscape: {
//     display: 'flex',
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//     position: 'absolute',
//     top: '40%',
//     right: '0%',
//   },

//   Service: {
//     display: 'flex',
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     alignSelf: alignProps.ITEMSCENTER,
//     position: 'absolute',
//     bottom: 20,
//   },

//   ServiceLandScape: {
//     display: 'flex',
//     justifyContent: JustifyContentProps.CONTENTCENTER,
//     alignSelf: alignProps.ITEMSCENTER,
//     position: 'absolute',
//     bottom: '1%',
//   },

//   COPYRIGHT_TEXT: fontSize => ({
//     textAlign: alignProps.ITEMSCENTER,
//     alignItems: alignProps.ITEMSCENTER,
//     fontFamily: FontsFamily.SOFIAPROREGULAR,
//     fontStyle: increaseFontSize(FontStyle.NORMAL, fontSize),
//     color: Colors.grey12,
//   }),
// });

import {View, Text} from 'react-native';
import React from 'react';

const EnterPin = () => {
  return (
    <View>
      <Text>EnterPin</Text>
    </View>
  );
};

export default EnterPin;
