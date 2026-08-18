import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Pressable,
} from 'react-native';
import {
  ModalPositions,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import {WorningNotSelectedModalStyles} from './WorningNotSeinModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import ArrowIcon from '../../../assets/Images/arrowLeft.svg';
import DynamicButton from '../../../components/DynamicButton';
import { workflows_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { WorkflowIsOnWorkOrderModalStyles } from './WorkflowIsOnWorkOrderModalStyles';
import Strings from '../../../utils/Strings';

const WorningNotSelectedModal = ({isVisible, onClose, navigation}) => {
    const {iconSize} = useFontSize();
    const iconSizeValue = increaseIconSize(20, iconSize);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_not_selected_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_not_selected_backdrop}
          style={WorningNotSelectedModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorningNotSelectedModalStyles.modalView}>
                <View style={WorningNotSelectedModalStyles.ImageGalleryView}>
                  <View style={WorningNotSelectedModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={WorningNotSelectedModalStyles.ImageGallerytxt}
                      text={'Not selected !!!'}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={WorningNotSelectedModalStyles.custdescTxtStyle}>
                    {'No workflow has been added or removed, Would'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={WorningNotSelectedModalStyles.custdescTxtStyle2}>
                    {'you still like to stay or back to workflows?'}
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
                      title={'Back'}
                      Icon={ArrowIcon}
                      btnSizeValue={iconSizeValue}
                       onPress={() => navigation.goBack()}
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

export default WorningNotSelectedModal;
