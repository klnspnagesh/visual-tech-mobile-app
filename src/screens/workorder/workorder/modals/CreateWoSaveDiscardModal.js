import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
} from 'react-native';
import {
  ModalPositions,
} from '../../../../utils/Values';
import {scale} from '../../../../utils/Responsive';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import Strings from '../../../../utils/Strings';
import {CreateWoSaveDiscardStyles} from './CreateWoSaveDiscardStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
import {wo_list_modal_test_ids} from '../../../../utils/AutomationTestId';

const CreateWoSaveDiscardModal = ({isVisible, onClose, _route, navigation, handleDiscardButton,discardText, discardIcon}) => {
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = 22;
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}s
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          testID={wo_list_modal_test_ids.create_wo_discard_modal_backdrop}
          accessible={true}
          accessibilityLabel={wo_list_modal_test_ids.create_wo_discard_modal_backdrop}
          style={CreateWoSaveDiscardStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CreateWoSaveDiscardStyles.modalView}>
                <ModalHeader
                  title={Strings.DISCARDCHANGES}
                  onClose={onClose}
                  closeTestID={wo_list_modal_test_ids.create_wo_discard_modal_close}
                  inset={scale(6)}
                  radius={8}
                />

                <View>
                  <Text
                    style={CreateWoSaveDiscardStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {discardText || Strings.CHANGESHAVENOTSAVED}
                  </Text>
                </View>
                <View>
                  <DynamicButtonGroup style={styles.buttons}>
                    <DynamicButton
                      testID={wo_list_modal_test_ids.create_wo_discard_modal_cancel_button}
                      title={'Cancel'}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={onClose}
                    />
                    <DynamicButton
                      testID={wo_list_modal_test_ids.create_wo_discard_modal_discard_button}
                      title={Strings.DISCARD}
                      Icon={discardIcon || SaveIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={() => {
                        handleDiscardButton();
                      }}
                    />
                  </DynamicButtonGroup>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default CreateWoSaveDiscardModal;
const styles = StyleSheet.create({
  buttons: {
    marginTop: 10,
    paddingHorizontal: scale(4),
    paddingBottom: scale(4),
  },
});
