import React, { memo, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import {Varaitions, WINDOWHEIGHT} from '../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {HandleModeChange} from '../../../utils/OrientationChange';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';

const YesOrNoModal = memo(() => {
  const orientation = HandleModeChange();
  const {yesOrNoModalData, handleYesOrNoModalData} = useTabData();

  const modalCloseHandler = () => {
    handleYesOrNoModalData({isOpen:false, isLoadingOrCheck:false, isAddOrRemoveText:false})
  }

  return (
    <Modal visible={yesOrNoModalData.isOpen} transparent={true} onRequestClose={modalCloseHandler}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent(orientation)}>
          <Text style={styles.modalText}>
            {yesOrNoModalData.isLoadingOrCheck ? yesOrNoModalData.isAddOrRemoveText ? 'Removing Workflow...' : 'Adding Workflow...' : yesOrNoModalData.isAddOrRemoveText ? 'Workflow Removed' : 'Workflow Added'}
          </Text>
          {yesOrNoModalData.isLoadingOrCheck ? (
            <ActivityIndicator size={50} color={Colors.blue7} />
          ) : (
            <View>
              <View
                style={{
                  alignSelf: 'center',
                  width: '90%',
                }}>
                <Icon
                  name="checkmark"
                  size={50}
                  color={Colors.black}
                  style={{alignSelf: 'center'}}
                />
              </View>

              <TouchableOpacity onPress={modalCloseHandler} style={styles.closeButton}>
                <Text style={styles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
});

export default YesOrNoModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 10,
  },
  closeText: {
    fontSize: 16,
  },
  modalContent: orientation => ({
    backgroundColor: '#fff',
    height: (WINDOWHEIGHT * 16) / 100,
    borderRadius: 10,
    width: orientation === Varaitions.LANDSCAPE ? '50%' : '90%',
  }),
  modalText: {
    padding: 10,
    fontSize: 18,
    fontWeight: '600',
  },
});
