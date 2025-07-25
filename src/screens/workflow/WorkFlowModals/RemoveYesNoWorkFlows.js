import React, {memo} from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
const RemoveYesNoWorkFlows = memo(() => {
  const {removeWorkflowModalData, handleRemovedWorkflowData} = useTabData();
  const {fontSize} = useFontSize();
  const orientation = HandleModeChange();
  const onModalClose = () => {
    handleRemovedWorkflowData({isOpen:false, selectedResponse:"", removedWorkflows: "", })
  }
  
  return (
    <Modal
      visible={removeWorkflowModalData.isOpen}
      transparent={true}
      onRequestClose={onModalClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent(orientation)}>
          <Text style={styles.modalText}>Remove Workflow?</Text>
         <Text style={{textAlign:'justify',paddingHorizontal: 10,}}>A workflow has been added since <Text style={{fontWeight:"bold"}}>{removeWorkflowModalData.selectedResponse}</Text> was selected. Are you sure you would like to change your choice? This will remove the <Text style={{fontWeight:"bold"}}>{removeWorkflowModalData.removedWorkflows}</Text> workflow.</Text>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              marginTop: 10,
            }}>

            <TouchableOpacity
              onPress={() => {
                removeWorkflowModalData.proceedButtonCallbackHandler();
                onModalClose()
              }}
              >
              <View
                style={{
                  height: 30,
                  paddingHorizontal: 10,
                  borderWidth: 1,
                  borderRadius: 6,
                  borderColor: Colors.gray4,
                  // width: (WINDOWWIDTH * 35) / 100,
                  flexDirection: 'row',
                  marginRight: 10,
                  borderBottomWidth: 3,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <Text
                  style={{
                    textAlign: 'center',
                    // fontSize: increaseFontSize(
                    //   FontsValues.SMALL,
                    //   fontSize,
                    // ),
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                  }}>
                  <Text>Proceed</Text>
                </Text>
              </View>
            </TouchableOpacity>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    borderWidth: 1,
    borderColor: 'gray',
    // justifyContent: 'space-between',
    height: 50,
    width: (WINDOWWIDTH * 30) / 100,
    // alignSelf: 'flex-end',
    padding: 10,
  },
  closeText: {
    fontSize: 16,
  },
  modalContent: orientation => ({
    backgroundColor: '#fff',
    // height: (WINDOWHEIGHT * 17) / 100,
    borderRadius: 10,
    paddingBottom:8,
    width: orientation === Varaitions.LANDSCAPE ? '50%' : '95%',
  }),
  modalText: {
    padding: 10,
    paddingBottom:4,
    fontSize: 18,
    fontWeight: '600',
  },
});
