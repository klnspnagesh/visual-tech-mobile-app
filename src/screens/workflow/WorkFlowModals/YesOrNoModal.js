
import React, { memo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {HandleModeChange} from '../../../utils/OrientationChange';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { alignProps, FontsFamily, JustifyContentProps } from '../../../utils/Values';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import { isTablet } from 'react-native-device-info';
const YesOrNoModal = memo(() => {
  const orientation = HandleModeChange();
  const {yesOrNoModalData, handleYesOrNoModalData} = useTabData();
 
  const modalCloseHandler = () => {
    handleYesOrNoModalData({isOpen:false, isLoadingOrCheck:false, isAddOrRemoveText:false})
  }
 
const action = yesOrNoModalData.isAddOrRemoveText ? 'remove' : 'add';
const isLoading = yesOrNoModalData.isLoadingOrCheck;
  return (
    <Modal visible={yesOrNoModalData.isOpen} transparent={true} onRequestClose={modalCloseHandler}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent(orientation)}>
          <Text style={styles.modalText}>
            {isLoading ? (
              action === 'remove' ? (
                'Removing Workflow...'
              ) : yesOrNoModalData.workFlowAdding ? (
                <>
                  Adding Workflow{' '}
                  <Text style={styles.workflowName}>
                    {yesOrNoModalData.workFlowAdding}
                  </Text>
                  ...
                </>
              ) : (
                'Adding Workflow...'
              )
            ) : action === 'remove' ? (
              'Workflow Removed'
            ) : yesOrNoModalData.workFlowAdding ? (
              <>
                Workflow{' '}
                <Text style={styles.workflowName}>
                  {yesOrNoModalData.workFlowAdding}
                </Text>{' '}
                Added
              </>
            ) : null}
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
 
              <Pressable onPress={modalCloseHandler} style={styles.actionButton}>
                <Text style={styles.closeText}>Close</Text>
                  <View style={styles.iconWrapper}>
                    <CloseRoundIcon width={18} height={18} />
                  </View>
              </Pressable>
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
    marginTop:'8%'
  },
  closeText: {
    fontSize: 16,
  },
  modalContent: orientation => ({
    backgroundColor: '#fff',
    height:'auto',
    minHeight:'15%',
    borderRadius: 10,
    width: orientation === Varaitions.LANDSCAPE ? '50%' : '90%',
  }),
  modalText: {
    padding: 10,
    fontSize: 16,
    fontWeight: '300',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
 
  workflowName: {
    fontWeight: '600',
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  },
  actionButton: {
    width: isTablet() ? Platform.OS === 'ios' ? WINDOWWIDTH*0.10: WINDOWWIDTH*0.12 : WINDOWWIDTH*0.2,
    alignSelf:'flex-end',
    justifyContent:JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginHorizontal: 10,
    backgroundColor: Colors.white,
    marginTop: isTablet()
    ? Platform.OS === 'ios' ? '7%' : '9%'
    : Platform.OS === 'ios' ? '-5%' : '-7%',
    marginBottom: 10,
    flexDirection:'row'
  },
    iconWrapper: {
    height: 28,
    width: 28,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
    marginTop:2
    // marginLeft: 5,
  },
});
 