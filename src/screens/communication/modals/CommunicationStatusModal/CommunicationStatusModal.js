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
import {IconSizes} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { HandleModeChange } from '../../../../utils/OrientationChange';
let statusArr = [];
const FilterImg = '../../../../assets/Images/FilterIcon.png';

const CommunicationStatusModal = ({
  Visible,
  closeModal,
  handleWOListByStatus,
}) => {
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
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <TouchableOpacity
          style={CommunicationStatusModalStyle.container}
          onPress={closeModal}>
          <View style={CommunicationStatusModalStyle.mainView}>
            <TouchableWithoutFeedback>
              <View style={CommunicationStatusModalStyle.modalView(orientation)}>
                <View style={CommunicationStatusModalStyle.modalParent}>
                  <TouchableOpacity onPress={closeModal}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text style={CommunicationStatusModalStyle.statusText}>
                        {ComStatus.STATUS}
                      </Text>
                      <Image
                        source={require(FilterImg)}
                        style={CommunicationStatusModalStyle.filterIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComStatus.READ)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text style={CommunicationStatusModalStyle.statusText}>
                        {ComStatus.READ}
                      </Text>
                      <Icon
                        name={
                          isTodo === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComStatus.UNREAD)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text style={CommunicationStatusModalStyle.statusText}>
                        {ComStatus.UNREAD}
                      </Text>
                      <Icon
                        name={
                          isInProgress === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComStatus.VOICEMAILS)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text style={CommunicationStatusModalStyle.statusText}>
                        {ComStatus.VOICEMAILS}
                      </Text>
                      <Icon
                        name={
                          isHold === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={CommunicationStatusModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComStatus.MISSEDCALLS)}>
                    <View style={CommunicationStatusModalStyle.statusView}>
                      <Text style={CommunicationStatusModalStyle.statusText}>
                        {ComStatus.MISSEDCALLS}
                      </Text>
                      <Icon
                        name={
                          isCompleted === false
                            ? Com_Status_Modal_Values.ellipse_outline_Icon
                            : Com_Status_Modal_Values.ellipse_Icon
                        }
                        size={IconSizes.SMALL}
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
