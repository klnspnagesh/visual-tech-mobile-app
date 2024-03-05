import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollViewComponent,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import {LogoutNavigation} from '../../navigation/SubNavigation';
import {EMP_NAME, Varaitions} from '../../utils/constants';
import ChangePasswordModal from './ChangePasswordModal';
import UpdateModal from './UpdateModal';
import LogoutModal from './LogoutModal';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  IconSizes,
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {dropqueries} from '../../sqlDatabase/Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import MessageDialog from '../../technician/profile/modals/MessageDialog';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import moment from 'moment';
import TextManagerModal from './TextManagerModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import {hasUserSetPinCode} from '@haskkor/react-native-pincode';
// import db from '../../utils/SqliteDb';

const SettingsModal = ({ModalVisible, handleModal, navigation}) => {
  const [changePswdModalVisible, setchangePswdModalVisible] =
    React.useState(false);
  const [textManagerModal, setTextManagerModal] = React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);
  const [messageDialogVisible, setMessageDialogVisible] = React.useState(false);
  const [techname, settechName] = React.useState('');
  const [techid, settechid] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const state = UseAppContext();
  const {
    hasPin,
    logoutModalStatus,
    handleOpenLogoutModal,
    handleUsePasswordLogin,
  } = state;

  let orientation = HandleModeChange();

  const getUserFromStorage = React.useCallback(async () => {
    const name = await getUserFromStorageAsync(EMP_NAME);
    settechName(name);
    const id = await getUserFromStorageAsync('EmpID');
    settechid(id);
    const phonenbr = await getUserFromStorageAsync('PHONENBR');
    setPhone(phonenbr);
    const mail = await getUserFromStorageAsync('EMAIL');
    setEmail(mail);
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);

  const handleLogoutModal = () => {
    handleOpenLogoutModal();
    handleUsePasswordLogin();
  };

  const transactionFun = () => {
    ModalVisible();
    navigation.navigate(Strings.DBTRANSACTION);
  };

  // const handleProfile = () => {
  //   setMessageDialogVisible(true);
  // };

  const handlePinManager = async () => {
    const hasPinApp = await hasUserSetPinCode();
    if (hasPinApp) {
      SubNavigation({
        to: 'EnterPin',
        params: 'PinManager',
        navigation: navigation,
      });
    }
  };

  return (
    <View>
      <Modal
        animationType={Strings.FADE}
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
                    text={`Hello (${techname})!`}
                  />
                </View>
                <View style={styles.profileView}>
                  <Text style={styles.profileInfo}>User ID: {techid}</Text>
                  <Text style={styles.profileInfo}>Phone Number: {phone}</Text>
                  <Text style={styles.profileInfo}>Email: {email}</Text>
                </View>
                {/* //commented Code Required */}
                {/* <TouchableOpacity onPress={handleProfile}>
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
                </TouchableOpacity> */}

                <TouchableOpacity
                  onPress={() => setchangePswdModalVisible(true)}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.CHANGEPSWD}
                    />
                    <Icon
                      name={Strings.ICONAFO}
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
                <TouchableOpacity onPress={() => setTextManagerModal(true)}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.TEXT_ICON_SETTING}
                    />
                    <Icon
                      name={Strings.ICONAFO}
                      size={IconSizes.SMALL}
                      style={styles.iconSize}
                      color={Colors.shadow}
                    />
                  </View>
                </TouchableOpacity>
                {/* commented Code Required */}
                {/* <TouchableOpacity onPress={() => setupdateModalVisible(true)}>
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
                </TouchableOpacity> */}

                {/* <TouchableOpacity onPress={() => logoutFun()}>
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
                </TouchableOpacity> */}

                <TouchableOpacity
                  onPress={() => {
                    handlePinManager();
                  }}>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.PIN_MANAGER_MODAL}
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
                  onPress={() => {
                    handleLogoutModal();
                  }}>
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

                <View style={styles.versionView}>
                  <Text style={styles.profileInfo}>
                    App Version : 23.02.2024
                  </Text>
                </View>

                {/* <TouchableOpacity>
                  <View style={styles.firstView}>
                    <CustomText
                      txtStyle={styles.innerTextView}
                      text={Strings.APPVERSION}
                    />
                  </View>
                </TouchableOpacity> */}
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

      <TextManagerModal
        handlePswdModal={() => setTextManagerModal(false)}
        handleModal={textManagerModal}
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

      {logoutModalStatus && (
        <LogoutModal
          navigation={navigation}
          handlePswdModal={() => setchangePswdModalVisible(false)}
        />
      )}
    </View>
  );
};

export default SettingsModal;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: 17,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    // paddingHorizontal: 10,
  },
  firstView: {
    marginTop: 10,
    alignItems: alignProps.ITEMSCENTER,
    // alignSelf: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 10,
    height: 48,
    width: '100%',
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  settingstxtView: {
    // padding: 5,
  },
  iconSize: {},
  settingsmodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: '46%',
    width: '88%',
    padding: '5%',
    borderRadius: 10,
    overflow: 'hidden',
  },
  innerTextView: {
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    // marginTop: 10,
    // marginLeft: 5,
    color: Colors.black3,
  },
  centeredView: {
    display: 'flex',
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  profileInfo: {
    fontSize: 12,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontWeight: '500',
    color: '#585A5B',
  },
  versionView: {
    alignItems: 'flex-end',
    marginTop: 5,
    marginRight: 20,
  },
  profileView: {},
});
