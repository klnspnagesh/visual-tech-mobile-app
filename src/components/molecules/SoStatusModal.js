import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import NoteDelete2Styles from '../../screens/notes/modals/NoteDeleteModalStyles';
import CustomText from '../../components/atoms/CustomText';
import ModalHeader from '../../components/molecules/ModalHeader';
import Strings from '../../utils/Strings';
import {Status} from '../../utils/constants';
import {wostatusasync} from '../../services/WorkOrderService';
import {ModalPositions} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {molecules_common_test_ids} from '../../utils/AutomationTestId';
import {renameText} from '../../Hooks/usePageNames';

const SoStatusModal = ({handleNewStatusPush, ...props}) => {
  const {fontSize} = useFontSize();
  const handleNewStatus = async () => {
    const res = await wostatusasync(props.sono, Status.IN_PROGRESS);
    if (res?.success) {
      handleNewStatusPush(res);
    }
    props.props();
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={props.props3}>
      <Pressable
        testID={molecules_common_test_ids.so_status_modal_backdrop}
        accessible={true}
        accessibilityLabel={molecules_common_test_ids.so_status_modal_backdrop}
        style={NoteDelete2Styles.mainView3}
        onPress={props.props}>
        <TouchableWithoutFeedback>
          <View style={NoteDelete2Styles.modalView3}>
            <ModalHeader title={Strings.CHANGE_STATUS} inset={10} radius={3} />
            <View>
              <View>
                <View style={NoteDelete2Styles.textViewAlert}>
                  <CustomText
                    txtStyle={NoteDelete2Styles.ImageGallerytxt3(fontSize)}
                    text={Strings.STATUSALERT1}
                  />
                  <CustomText
                    txtStyle={NoteDelete2Styles.ImageGallerytxt3(fontSize)}
                    text={renameText(Strings.STATUSALERT2)}
                  />
                  <CustomText
                    txtStyle={NoteDelete2Styles.ImageGallerytxt3(fontSize)}
                    text={Strings.STATUSALERT3}
                  />
                </View>
              </View>
            </View>

            <View
              style={{flexDirection: 'row', justifyContent: 'space-around'}}>
              <Pressable
                testID={molecules_common_test_ids.so_status_modal_no}
                accessible={true}
                accessibilityLabel={molecules_common_test_ids.so_status_modal_no}
                onPress={props.props}>
                <View style={NoteDelete2Styles.button1View}>
                  <Text style={NoteDelete2Styles.button1Text(fontSize)}>
                    No
                  </Text>
                </View>
              </Pressable>

              <View>
                <Pressable
                  testID={molecules_common_test_ids.so_status_modal_yes}
                  accessible={true}
                  accessibilityLabel={molecules_common_test_ids.so_status_modal_yes}
                  onPress={() => handleNewStatus()}>
                  <View style={NoteDelete2Styles.button2View}>
                    <Text style={NoteDelete2Styles.button2Text(fontSize)}>
                      Yes
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
    </Modal>
  );
};

export default SoStatusModal;
