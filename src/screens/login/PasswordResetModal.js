import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {LogoutNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {UseAppContext} from '../AppContextLogin/LoginAppContext';
import { FontsFamily } from '../../utils/Values';
import { clearAllTableData, clearAsyncStorageExceptMode } from '../../sqlDatabase/LocalDbComponents/ClearAllData';
import RNFetchBlob from 'rn-fetch-blob';

const PasswordResetModal = ({visible, closeModal, navigation, TechEmail, routeCallBack}) => {
  const state = UseAppContext();
  const {handleUsePasswordLoginHide,
    handleIsFromPinManager} = state;
  const handleLogout = async () => {
    await clearAsyncStorageExceptMode();
    await clearAllTableData();
    closeModal();
    LogoutNavigation({
      to: Strings.AUTHPAGE,
      params: '',
      navigation: navigation,
    });
    await RNFetchBlob.fs.unlink(RNFS.CachesDirectoryPath).then(data => { });
    Platform.OS === 'ios'
      ? await RNFetchBlob.fs
        .unlink(RNFS.DocumentDirectoryPath + '/ninepack')
        .then(data => { })
      : await RNFetchBlob.fs
        .unlink(RNFS.ExternalDirectoryPath + '/ninepack')
        .then(data => { });
        handleUsePasswordLoginHide();
        await routeCallBack(false, undefined);
        await handleIsFromPinManager(false);
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={() => closeModal()}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <Text style={styles.title}>Password Reset</Text>
          <Text style={styles.message}>
            An email has been sent to the account associated with your request.
            If the account is valid, you should receive instructions to reset
            your password. Please check your Spam or Junk folder if it doesn't
            appear in your inbox.
          </Text>
          <TouchableOpacity style={styles.button} onPress={handleLogout}>
            <Text style={styles.buttonText}>Return to Login Screen</Text>
            <Image
              source={require('../../assets/Images/Sign_in_circle.png')}
              style={{width: 15, height: 15}}
            />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default PasswordResetModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    backgroundColor: 'white',
    borderRadius: 10,
     padding: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5, // Adds shadow for Android
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'left',
    color: Colors.black,
  },
  message: {
    fontSize: 14,
    color: '#555',
    textAlign: 'left',
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
    lineHeight: 20, // Adds better readability
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
     paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    // borderWidth: 0.2,
  
    marginTop:8,
     borderWidth: 1,
        borderColor: Colors.gray4,
        borderBottomWidth: 3,
  },
  buttonText: {
    color: Colors.black2,
    fontSize: 14,
    marginRight: 5,
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
  },
});
