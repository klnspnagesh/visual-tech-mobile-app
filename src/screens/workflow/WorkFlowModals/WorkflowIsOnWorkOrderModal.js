import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  ModalPositions,
} from '../../../utils/Values';
import {WorkflowIsOnWorkOrderModalStyles} from './WorkflowIsOnWorkOrderModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import SaveIcon from '../../../assets/Images/CheckmarkFilled.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import Strings from '../../../utils/Strings';
import { workflows_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';


const WorkflowIsOnWorkOrderModal = ({
  isVisible,
  onClose,
  navigation,
  optinalSelected,
  handleOptionSelect,
}) => {
  const {fontSize} = useFontSize();
  const iconSizeValue = 20;
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_ison_wo_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_ison_wo_backdrop}
          style={WorkflowIsOnWorkOrderModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorkflowIsOnWorkOrderModalStyles.modalView}>
                <ModalHeader
                  title="Workflow is on Work Order"
                  onClose={onClose}
                  closeTestID={workflow_modal_test_ids.workflow_ison_wo_close}
                  inset={8}
                  radius={8}
                />
              

                <View>
                  <Text
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {'This workflow is already on the work order.'}
                  </Text>

                  <Text
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {'Are you sure you would like to'}
                  </Text>
                  <Text
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {'add this workflow again?'}
                  </Text>
                </View>
                <View>
                  <View style={WorkflowIsOnWorkOrderModalStyles.iconTop}>
                      <DynamicButton
                      testID={workflows_test_ids.workflow_ison_workorder_cancel}
                      accessible={true}
                      accessibilityLabel={workflows_test_ids.workflow_ison_workorder_cancel}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                     onPress={onClose}
                      style={{
                        container: WorkflowIsOnWorkOrderModalStyles.btn,
                        text: WorkflowIsOnWorkOrderModalStyles.btnText,
                      }}
                    />

                    <DynamicButton
                      testID={workflows_test_ids.workflow_ison_workorder}
                      accessible={true}
                      accessibilityLabel={workflows_test_ids.workflow_ison_workorder}
                      title={Strings.CONFIRM}
                      Icon={SaveIcon}
                      btnSizeValue={iconSizeValue}
                     onPress={() => {
                          handleOptionSelect(optinalSelected);
                        }}
                      style={{
                        container: WorkflowIsOnWorkOrderModalStyles.btn,
                        text: WorkflowIsOnWorkOrderModalStyles.btnText,
                      }}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default WorkflowIsOnWorkOrderModal;
