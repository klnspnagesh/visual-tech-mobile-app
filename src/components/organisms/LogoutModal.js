// import React from 'react';
// import {
//   View,
//   Modal,
//   TouchableOpacity,
//   TouchableWithoutFeedback,
//   StyleSheet,
// } from 'react-native';
// import CustomButton from '../atoms/CustomButton';
// import Colors from '../../utils/Colors';
// import {
//   ChangePswdModal,
//   FontsFamily,
//   FontsValues,
//   LettersSpacing,
//   paddingValues,
// } from '../../utils/Values';
// import CustomText from '../atoms/CustomText';
// import Strings from '../../utils/Strings';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { LogoutNavigation } from '../../navigation/SubNavigation';
// import { LOGIN } from '../../utils/constants';

// const logoutFun = (navigation) => {
//   AsyncStorage.clear();
//   LogoutNavigation({
//     to: LOGIN,
//     navigation: navigation,
//   });
// };

// const ChangePasswordModal = ({ handlePswdModal, handleModal, navigation, when }) => {
//   const closeModalAndNavigateBack = () => {
//     handlePswdModal(); // Close the current modal

//     if (when === Strings.FORGETPASSWORD) {
//       navigation.goBack(); // Navigate back if 'FORGET_PASSWORD'
//     }
//   };

//   return (
//     <View>
//       <Modal animationType="fade" transparent={true} propagateSwipe={true} visible={handleModal}>
//         <TouchableOpacity onPress={closeModalAndNavigateBack} style={styles.modalfirst}>
//           <View style={styles.centeredView}>
//             <TouchableWithoutFeedback style={styles.pswdmodalView}>
//               <View style={styles.pswdmodalView}>
//                 <View>
//                   <CustomText txtStyle={styles.headertext} text={Strings.PASSWORDRESET} />
//                 </View>
//                 <View style={styles.viewTxt}>
//                   <CustomText txtStyle={styles.textdesc} text={Strings.PSWDTXT} />
//                 </View>

//                 <View>
//                   <CustomButton
//                     btnStyle={styles.customButton}
//                     text={Strings.RETURNHOME}
//                     textStyle={styles.buttonText}
//                     onClick={() => logoutFun(navigation)}
//                   />
//                 </View>
//               </View>
//             </TouchableWithoutFeedback>
//           </View>
//         </TouchableOpacity>
//       </Modal>
//     </View>
//   );
// };

// export default ChangePasswordModal;

// const styles = StyleSheet.create({
//   modalfirst: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: Colors.modalbgColor,
//   },
//   headertext: {
//     fontSize: FontsValues.SEMIMEDIUM,
//     letterSpacing: LettersSpacing.EMSMALLWide,
//     fontFamily: FontsFamily.SOFIAPROBOLD,
//     color: Colors.black3,
//     paddingTop: 5,
//     textAlign: 'center',
//   },
//   pswdmodalView: {
//     margin: 20,
//     backgroundColor: Colors.white,
//     height: ChangePswdModal.HEIGHT,
//     width: ChangePswdModal.WIDTH,
//     borderRadius: 10,
//   },
//   textdesc: {
//     fontSize: FontsValues.SEMISMALL,
//     fontFamily: FontsFamily.SOFIAPROMEDIUM,
//     letterSpacing: LettersSpacing.EMSMALLWide,
//     color: Colors.black3,
//   },
//   viewTxt: {
//     padding: paddingValues.PADDING_10,
//   },
//   centeredView: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   customButton: {
//     width: '90%',
//     alignSelf: 'center',
//     backgroundColor: Colors.blue7,
//     height: 40,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderRadius: 8,
//   },
//   buttonText: {
//     fontSize: FontsValues.SEMISMALL,
//     fontFamily: FontsFamily.SOFIAPROBOLD,
//     color: Colors.white,
//     letterSpacing: LettersSpacing.EMWIDER,
//     textTransform: 'uppercase',
//   },
// });

import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
} from 'react-native';
import CustomButton from '../atoms/CustomButton';
import Colors from '../../utils/Colors';
import {
  ChangePswdModal,
  FontsFamily,
  FontsValues,
  LettersSpacing,
  paddingValues,
} from '../../utils/Values';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import {LogoutNavigation} from '../../navigation/SubNavigation';
import {dropqueries} from '../../sqlDatabase/Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';

const LogoutModal = ({handlePswdModal, handleModal, navigation, when}) => {
  const state = UseAppContext();
  const {handleCloseLogoutModal, hasPin} = state;

  const logoutFun = () => {
    if (hasPin) {
      SubNavigation({
        to: 'EnterPin',
        params: '',
        navigation: navigation,
      });
      handleCloseLogoutModal();
    } else {
      db.transaction(tx => {
        dropqueries.forEach(query => {
          tx.executeSql(query, [], (_, resultSet) => {});
        });
      });
      LogoutNavigation({
        to: Strings.AUTHPAGE,
        navigation: navigation,
      });
      handleCloseLogoutModal();
    }
  };

  const closeModalAndNavigateBack = () => {
    handlePswdModal(); // Close the current modal

    if (when === Strings.FORGETPASSWORD) {
      navigation.goBack(); // Navigate back if 'FORGET_PASSWORD'
    }
  };

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity
          onPress={closeModalAndNavigateBack}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View>
                  <CustomText
                    txtStyle={styles.headertextLogout}
                    text={Strings.LOGOUT}
                  />
                </View>

                <View>
                  <CustomText
                    txtStyle={styles.SubtitleLogout}
                    text={Strings.SUBTITLELOGOUT}
                  />
                </View>

                <View
                  style={{
                    display: 'flex',
                    justifyContent: 'space-evenly',
                    alignItems: 'center',
                    flexDirection: 'row',
                    borderTopColor: 'rgb(194,194,194)',
                    borderTopWidth: 1,
                    width: '100%',
                    bottom: 3,
                    position: 'absolute',
                  }}>
                  <TouchableOpacity
                    onPress={() => {
                      handleCloseLogoutModal();
                    }}
                    style={{width: '50%', padding: 10}}>
                    <Text
                      style={{
                        textAlign: 'center',
                        fontSize: 16,
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                      }}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      logoutFun();
                    }}
                    style={{
                      borderLeftColor: 'rgb(194,194,194)',
                      borderLeftWidth: 1,
                      width: '50%',
                      padding: 10,
                    }}>
                    <Text
                      style={{
                        textAlign: 'center',
                        fontSize: 16,
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                      }}>
                      Confirm
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default LogoutModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },

  headertextLogout: {
    fontSize: FontsValues.EXTRALARGE,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 5,
    textAlign: 'center',
  },

  SubtitleLogout: {
    fontSize: FontsValues.SMALLMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    textAlign: 'center',
  },

  pswdmodalView: {
    backgroundColor: Colors.white,
    height: ChangePswdModal.HEIGHT20,
    width: ChangePswdModal.WIDTH,
    borderRadius: 15,
  },
  textdesc: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: paddingValues.PADDING_10,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customButton: {
    width: '90%',
    alignSelf: 'center',
    backgroundColor: Colors.blue7,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: 'uppercase',
  },
});
