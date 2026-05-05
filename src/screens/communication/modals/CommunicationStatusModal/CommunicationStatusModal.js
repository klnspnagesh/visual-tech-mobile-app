import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Image,
  Pressable,
} from 'react-native';
import React from 'react';
import {CommunicationStatusModalStyle} from './CommunicationStatusModalStyle';
import {
  ComStatus,
  Com_Status_Modal_Values,
  ModalProperties,
} from '../../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes, increaseIconSize} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {useFontSize} from '../../../../components/FontSizeContext';
import { communication_test_ids } from '../../../../utils/AutomationTestId';
let statusArr = [];
const FilterImg = '../../../../assets/Images/Status.png';

const CommunicationStatusModal = ({
  Visible,
  closeModal,
  handleWOListByStatus,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [isTodo, setIsTodo] = React.useState(false);
  const [isInProgress, setIsInProgress] = React.useState(false);
  const [isHold, setHold] = React.useState(false);
  const [isCompleted, setCompleted] = React.useState(false);
  let orientation = HandleModeChange();
  const statusSelectFun = status => {
    switch (status) {
      case ComStatus.READ:
        setIsTodo(!isTodo);
        if (isTodo === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case ComStatus.UNREAD:
        setIsInProgress(!isInProgress);
        if (isInProgress === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case ComStatus.VOICEMAILS:
        setHold(!isHold);
        if (isHold === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case ComStatus.MISSEDCALLS:
        setCompleted(!isCompleted);
        if (isCompleted === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;

      default:
        setIsTodo(false);
        setIsInProgress(false);
        setHold(false);
        setCompleted(false);

        break;
    }
    handleWOListByStatus(statusArr);
  };

  return (
    <View>
      <Modal
        animationType={ModalProperties.ANIMATIONFADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <Pressable
          testID={communication_test_ids.communication_status_modal_backdrop}
          accessible={true}
          accessibilityLabel={communication_test_ids.communication_status_modal_backdrop}
          style={CommunicationStatusModalStyle.container}
          onPress={closeModal}>
          <View style={CommunicationStatusModalStyle.mainView}>
            <TouchableWithoutFeedback>
              <View
                style={CommunicationStatusModalStyle.modalView(orientation)}>
                <View style={CommunicationStatusModalStyle.modalParent}>
                  <Pressable
                    testID={communication_test_ids.communication_status_modal_cancel}
                    accessible={true}
                    accessibilityLabel={communication_test_ids.communication_status_modal_cancel}
                    onPress={closeModal}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text
                        style={CommunicationStatusModalStyle.statusText(
                          fontSize,
                        )}>
                        {ComStatus.CANCEL}
                      </Text>
                      <Image
                        source={require(FilterImg)}
                        style={CommunicationStatusModalStyle.filterIcon(
                          iconSize,
                        )}
                      />
                    </View>
                  </Pressable>
                  <Pressable
                    testID={communication_test_ids.communication_status_read_filter}
                    accessible={true}
                    accessibilityLabel={communication_test_ids.communication_status_read_filter}
                    onPress={() => statusSelectFun(ComStatus.READ)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text
                        style={CommunicationStatusModalStyle.statusText(
                          fontSize,
                        )}>
                        {ComStatus.READ}
                      </Text>
                      <Icon
                        name={
                          isTodo === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </Pressable>
                  <Pressable
                  testID={communication_test_ids.communication_status_unread_filter}
                  accessible={true}
                  accessibilityLabel={communication_test_ids.communication_status_unread_filter}
                    onPress={() => statusSelectFun(ComStatus.UNREAD)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text
                        style={CommunicationStatusModalStyle.statusText(
                          fontSize,
                        )}>
                        {ComStatus.UNREAD}
                      </Text>
                      <Icon
                        name={
                          isInProgress === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </Pressable>
                  <Pressable
                  testID={communication_test_ids.communication_status_voicemail_filter}
                  accessible={true}
                  accessibilityLabel={communication_test_ids.communication_status_voicemail_filter}
                    onPress={() => statusSelectFun(ComStatus.VOICEMAILS)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text
                        style={CommunicationStatusModalStyle.statusText(
                          fontSize,
                        )}>
                        {ComStatus.VOICEMAILS}
                      </Text>
                      <Icon
                        name={
                          isHold === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </Pressable>
                  <Pressable
                  testID={communication_test_ids.communication_status_missed_call_filter}
                  accessible={true}
                  accessibilityLabel={communication_test_ids.communication_status_missed_call_filter}
                    onPress={() => statusSelectFun(ComStatus.MISSEDCALLS)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text
                        style={CommunicationStatusModalStyle.statusText(
                          fontSize,
                        )}>
                        {ComStatus.MISSEDCALLS}
                      </Text>
                      <Icon
                        name={
                          isCompleted === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </Pressable>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default CommunicationStatusModal;
