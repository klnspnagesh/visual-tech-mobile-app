import {
  Modal,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {StatusOptionModalStyle} from './StatusOptionModalStyle';
import {Status} from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';
import {IconSizes} from '../../../../utils/Values';

let statusArr = [];

const StatusOptionModal = ({Visible, closeModal, handleWOListByStatus}) => {
  const [isTodo, setIsTodo] = React.useState(false);
  const [isInProgress, setIsInProgress] = React.useState(false);
  const [isHold, setHold] = React.useState(false);
  const [isCompleted, setCompleted] = React.useState(false);

  const statusSelectFun = status => {
    switch (status) {
      case Status.TO_DO:
        setIsTodo(!isTodo);
        if (isTodo === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case Status.IN_PROGRESS:
        setIsInProgress(!isInProgress);
        if (isInProgress === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case Status.HOLD:
        setHold(!isHold);
        if (isHold === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case Status.COMPLETED:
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
        animationType="fade"
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <TouchableOpacity
          style={StatusOptionModalStyle.container}
          onPress={closeModal}>
          <View style={StatusOptionModalStyle.mainView}>
            <TouchableWithoutFeedback>
              <View style={StatusOptionModalStyle.modalView}>
                <View style={StatusOptionModalStyle.modalParent}>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(Status.TO_DO)}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        Status
                      </Text>
                      <Icon
                        name={'filter'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{marginTop: 12}}
                    onPress={() => statusSelectFun(Status.TO_DO)}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        {Status.TO_DO}
                      </Text>
                      <Icon
                        name={isTodo === false ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{marginTop: 12}}
                    onPress={() => statusSelectFun(Status.IN_PROGRESS)}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        {Status.IN_PROGRESS}
                      </Text>
                      <Icon
                        name={
                          isInProgress === false ? 'ellipse-outline' : 'ellipse'
                        }
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{marginTop: 12}}
                    onPress={() => statusSelectFun(Status.HOLD)}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        {Status.HOLD}
                      </Text>
                      <Icon
                        name={isHold === false ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{marginTop: 12}}
                    onPress={() => statusSelectFun(Status.COMPLETED)}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        {Status.COMPLETED}
                      </Text>
                      <Icon
                        name={
                          isCompleted === false ? 'ellipse-outline' : 'ellipse'
                        }
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={StatusOptionModalStyle.statusIcon}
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

export default StatusOptionModal;
