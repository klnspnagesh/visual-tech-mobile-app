import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {LogoutNavigation} from '../../navigation/SubNavigation';
import {LOGIN, WINDOWWIDTH} from '../../utils/constants';
import ChangePasswordModal from './ChangePasswordModal';
import UpdateModal from './UpdateModal';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  IconSizes,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {
  transactionqueries,
  maintenancequeries,
  dropqueries,
} from '../../sqlDatabase/Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import DbTransaction from '../../sqlDatabase/LocalDbComponents/DbTransaction';
import MessageDialog from '../../technician/profile/modals/MessageDialog';
// import db from '../../utils/SqliteDb';

const SettingsModal = ({ModalVisible, handleModal, navigation}) => {
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);
  const [messageDialogVisible, setMessageDialogVisible] = React.useState(false);

  const logoutFun = () => {
    db.transaction(tx => {
      dropqueries.forEach(query => {
        tx.executeSql(query, [], (_, resultSet) => {
          console.log(`Drop All Query executed: ${query}`);
        });
      });
    });
    AsyncStorage.clear();
    LogoutNavigation({
      to: 'Authpage',
      navigation: navigation,
    });
  };

  const transactionFun = () => {
    ModalVisible();
    navigation.navigate('DbTransaction');
  };

  const handleProfile = () => {
    setMessageDialogVisible(true);
    setTimeout(() => {
      setMessageDialogVisible(false);
    }, 30000);
    setTimeout(() => {
      ModalVisible();
    }, 1000);
  };
  // const logoutFun = async navigation => {
  //   try {
  //     await AsyncStorage.clear();
  //     navigation.navigate(LOGIN);
  //     // Drop all tables
  //     const tableNames = ['loginCredentials', 'table2', 'table3']; // Replace with your table names
  //     for (const tableName of tableNames) {
  //       await dropTable(tableName);
  //     }

  //     // Clear AsyncStorage and navigate to login
  //   } catch (error) {
  //     console.error('Logout error:', error);
  //   }
  // };

  // const dropTable = tableName => {
  //   return new Promise((resolve, reject) => {
  //     db.transaction(tx => {
  //       tx.executeSql(
  //         `DROP TABLE IF EXISTS ${tableName}`,
  //         [],
  //         (_, result) => {
  //           console.log(`Table ${tableName} dropped`, result, 'vijay');
  //           resolve(result);
  //         },
  //         (_, error) => {
  //           console.log(`Error dropping table ${tableName}:`, error);
  //           reject(error);
  //         },
  //       );
  //     });
  //   });
  // };

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity onPress={ModalVisible} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.settingsmodalView}>
              <View style={styles.settingsmodalView}>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={Strings.SETTINGS}
                  />
                </View>

                <TouchableOpacity onPress={handleProfile}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={'Profile'}
                    />
                    <Icon
                      name="arrow-forward-outline"
                      size={IconSizes.SMALL}
                      style={styles.iconSize}
                      color={Colors.shadow}
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setchangePswdModalVisible(true)}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.CHANGEPSWD}
                    />
                    <Icon
                      name="arrow-forward-outline"
                      size={IconSizes.SMALL}
                      style={styles.iconSize}
                      color={Colors.shadow}
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity onPress={transactionFun}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.TRANSACTIONLOG}
                    />
                    <Icon
                      name="arrow-forward-outline"
                      size={IconSizes.SMALL}
                      style={styles.iconSize}
                      color={Colors.shadow}
                    />
                  </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setupdateModalVisible(true)}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.UPDATEAPP}
                    />
                    <Icon
                      name="arrow-forward-outline"
                      size={IconSizes.SMALL}
                      style={styles.iconSize}
                      color={Colors.shadow}
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => logoutFun()}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.LOGOUT}
                    />
                    <Icon
                      name="arrow-forward-outline"
                      size={IconSizes.SMALL}
                      style={styles.iconSize}
                      color={Colors.shadow}
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.APPVERSION}
                    />
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>

      <ChangePasswordModal
        handlePswdModal={() => setchangePswdModalVisible(false)}
        handleModal={changePswdModalVisible}
        navigation={navigation}
      />

      <UpdateModal
        handleUpdateModal={() => setupdateModalVisible(false)}
        handleModal={updateModalVisible}
        navigation={navigation}
      />
      <MessageDialog
        isVisible={messageDialogVisible}
        onClose={() => setMessageDialogVisible(false)}
        navigation={navigation}
      />
    </View>
  );
};

export default SettingsModal;
const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: FontsValues.SEMILARGE,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 10,
  },
  firstView: {
    marginTop: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 45,
    width: (WINDOWWIDTH * 78) / 100,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.black3,
  },
  settingstxtView: {
    padding: 8,
  },
  iconSize: {marginTop: 9, marginRight: 13},
  settingsmodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: '55%',
    width: (WINDOWWIDTH * 85) / 100,
    borderRadius: 10,
  },
  innerTextView: {
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    marginTop: 8,
    marginLeft: 5,
    color: Colors.black3,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
