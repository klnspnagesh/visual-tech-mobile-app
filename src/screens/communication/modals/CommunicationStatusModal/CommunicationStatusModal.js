import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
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
        <TouchableOpacity
          style={CommunicationStatusModalStyle.container}
          onPress={closeModal}>
          <View style={CommunicationStatusModalStyle.mainView}>
            <TouchableWithoutFeedback>
              <View
                style={CommunicationStatusModalStyle.modalView(orientation)}>
                <View style={CommunicationStatusModalStyle.modalParent}>
                  <TouchableOpacity onPress={closeModal}>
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
                  </TouchableOpacity>
                  <TouchableOpacity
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
                  </TouchableOpacity>
                  <TouchableOpacity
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
                  </TouchableOpacity>
                  <TouchableOpacity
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
                  </TouchableOpacity>
                  <TouchableOpacity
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
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default CommunicationStatusModal;
