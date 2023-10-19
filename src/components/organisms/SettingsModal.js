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
import db from '../../sqlDatabase/SqliteMainDb';
import {
  transactionqueries,
  maintenancequeries,
  dropqueries,
} from '../../sqlDatabase/Script.json';

const SettingsModal = ({ModalVisible, handleModal, navigation}) => {
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);

  const logoutFun = () => {
    AsyncStorage.clear();
    LogoutNavigation({
      to: LOGIN,
      navigation: navigation,
    });
  };

  // const logoutFun = () => {
  //   db.transaction(tx => {
  //     dropqueries.forEach(query => {
  //       tx.executeSql(query, [], (_, resultSet) => {
  //         console.log(`Drop All Query executed: ${query}`);
  //       });
  //     });
  //   });
  //   AsyncStorage.clear();
  //   LogoutNavigation({
  //     to: 'LOGIN',
  //     navigation: navigation,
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

                <TouchableOpacity>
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
    height: '48%',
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
