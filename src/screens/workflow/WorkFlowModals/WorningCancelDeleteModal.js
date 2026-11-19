import React from 'react';
// import {theme} from '../../../theme';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Pressable,
  StyleSheet,
} from 'react-native';

import {
  ModalPositions,
} from '../../../utils/Values';
// import CustomText from '../../../components/atoms/CustomText';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {WorningCancelDeleteModalStyles} from './WorningCancelDeleteModalStyles.js';
import {useFontSize} from '../../../components/FontSizeContext';

import DeleteIcon from '../../../assets/Images/Delete.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton.jsx';
import { workflows_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId.js';
import { WorkflowIsOnWorkOrderModalStyles } from './WorkflowIsOnWorkOrderModalStyles.js';
import Strings from '../../../utils/Strings.js';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
// import Colors from '../../../utils/Colors';

const WorningCancelDeleteModal = ({
  isVisible,
  onClose,
  navigation,
  takeAction,
}) => {
  const {fontSize} = useFontSize();
  const iconSizeValue = 22;
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_cancel_delete_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_cancel_delete_backdrop}
          style={WorningCancelDeleteModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorningCancelDeleteModalStyles.modalView}>
                {/* <View style={WorningCancelDeleteModalStyles.ImageGalleryView}> */}
                <ModalHeader
                  title={'Warning!!!'}
                  onClose={onClose}
                  closeTestID={workflow_modal_test_ids.workflow_cancel_delete_close}
                  inset={10}
                  radius={8}
                  style={styles.modalHeaderBar}
                />
                {/* <View */}
                {/*   style={[ */}
                {/*     WorningCancelDeleteModalStyles.ImageGalleryView, */}
                {/*     styles.header, */}
                {/*   ]}> */}
                {/*   <View style={WorkflowIsOnWorkOrderModalStyles.fisrtView}> */}
                {/*     <CustomText */}
                {/*       // txtStyle={WorningCancelDeleteModalStyles.ImageGallerytxt( */}
                {/*       //   fontSize, */}
                {/*       // )} */}
                {/*       txtStyle={[ */}
                {/*         WorningCancelDeleteModalStyles.ImageGallerytxt( */}
                {/*           fontSize, */}
                {/*         ), */}
                {/*         styles.headerText, */}
                {/*       ]} */}
                {/*       text={'Warning!!!'} */}
                {/*     /> */}

                {/*     <Pressable */}
                {/*       testID={workflow_modal_test_ids.workflow_cancel_delete_close} */}
                {/*       accessible={true} */}
                {/*       accessibilityLabel={workflow_modal_test_ids.workflow_cancel_delete_close} */}
                {/*       onPress={onClose}> */}
                {/*       <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
                {/*     </Pressable> */}
                {/*   </View> */}
                {/* </View> */}

                <View>
                  <Text
                    style={WorningCancelDeleteModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {'This workflow has information attached to it,'}
                  </Text>
                  <Text
                    // numberOfLines={1}
                    style={WorningCancelDeleteModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {'Are you sure you would like to proceed?'}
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
                      title={'Delete'}
                      Icon={DeleteIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={() => takeAction('DELETE')}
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

export default WorningCancelDeleteModal;

// Red header bar, pulled out over the card's padding (padding 10 in
// WorningCancelDeleteModalStyles.modalView) so it runs edge to edge.
const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  // Keeps the old header's gap below the shared ModalHeader.
  modalHeaderBar: {
    marginBottom: 6,
  },
});
