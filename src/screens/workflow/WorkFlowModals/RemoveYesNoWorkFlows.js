import React, { memo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Varaitions } from '../../../utils/constants';
import { HandleModeChange } from '../../../utils/OrientationChange';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  JustifyContentProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';

import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import Undo from '../../../assets/Images/undo.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
const RemoveYesNoWorkFlows = memo(() => {
  const { removeWorkflowModalData, handleRemovedWorkflowData, runModalProceedCallback,runModalCancelCallback } = useTabData();
  
  const orientation = HandleModeChange();
  const onModalClose = () => {
    handleRemovedWorkflowData({ isOpen: false, selectedResponse: removeWorkflowModalData.selectedResponse, removedWorkflows: "", })
  }

  return (
    <Modal
      visible={removeWorkflowModalData.isOpen}
      transparent={true}
      onRequestClose={()=>{
        runModalCancelCallback()
        onModalClose()
      }}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent(orientation)}>
          <View>
            <View style={styles.closeView}>
              <View>
                <Text style={styles.modalText}>Remove Workflow?</Text>
              </View>
              <Pressable
                testID={workflow_modal_test_ids.workflow_remove_yesno_close}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_remove_yesno_close}
                style={styles.closeMain}
                onPress={()=>{
                  // runModalCancelCallback()
                  onModalClose()
                }}>
                <View>
                  <CloseIcon width={23} height={23} style={{ marginRight: 5 }} />
                </View>
              </Pressable>
            </View>

            <View >
              <Text style={styles.messageText}>
                A workflow has been added since{" "}
                <Text style={styles.bold}>
                  {removeWorkflowModalData.selectedResponse}
                </Text>{" "}
                was selected. Are you sure you want to change your choice? This will remove the{" "}
                <Text style={styles.bold}>
                  {removeWorkflowModalData.removedWorkflows}{" "}
                </Text>
                workflow.
              </Text>
            </View>

          </View>

          <View
            style={[styles.buttonView]}>
            <Pressable
              testID={workflow_modal_test_ids.workflow_remove_yesno_undo}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_remove_yesno_undo}
              onPress={() => {
                onModalClose()
              }}
            >
              <View
                style={styles.proceedView}>
                <Text
                  style={styles.proceedText}>
                  Undo
                </Text>
                <View>
                <Undo width={18} height={18} style={{ marginLeft: 6 }}/>
                </View>
              </View>
            </Pressable>
            <Pressable
              testID={workflow_modal_test_ids.workflow_remove_yesno_proceed}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_remove_yesno_proceed}
              onPress={() => {
                runModalProceedCallback()
                onModalClose()
              }}
            >
              <View
                style={styles.proceedView}>
                <Text
                  style={styles.proceedText}>
                  Proceed
                </Text>
                <DeleteIcon width={18} height={18} style={{ marginLeft: 5 }}/>               
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
});

export default RemoveYesNoWorkFlows;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  modalContent: orientation => ({
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingBottom: 8,
    width: orientation === Varaitions.LANDSCAPE ? '50%' : '95%',
  }),
  modalText: {
    padding: 8,
    fontSize: 18,
    fontWeight: '600',
  },
  closeView: {
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    flexDirection: FlexProps.DIRECTIONROW,
    width: '99%'
  },
  closeMain: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER
  },
  proceedText: {
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  proceedView: {
    height: 30,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    borderBottomWidth: 3,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  buttonView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    marginTop: 10,
    paddingHorizontal: 15,
  },
messageText: {
  fontSize: 14,
  lineHeight: 22,
  letterSpacing: 0.5,
  textAlign: 'left',
  flexShrink: 1,
  paddingLeft: 8,
},
bold: {
  fontWeight: 'bold',
},
});
