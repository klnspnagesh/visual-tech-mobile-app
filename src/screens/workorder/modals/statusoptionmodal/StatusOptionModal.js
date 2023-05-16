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
import { Status } from '../../../../utils/constants';

let statusArr = [];

const StatusOptionModal = ({Visible, closeModal}) => {
  const [isTodo, setIsTodo] = React.useState(false);
  const [isInProgress, setIsInProgress] = React.useState(false);
  const [isHold, setHold] = React.useState(false);
  const [isCompleted, setCompleted] = React.useState(false);

  const statusSelectFun = status => {
    switch (status) {
      case 'To Do':
        setIsTodo(!isTodo);
        if (isTodo === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case 'In Progress':
        setIsInProgress(!isInProgress);
        if (isInProgress === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case 'Hold':
        setHold(!isHold);
        if (isHold === false) {
          statusArr = [...statusArr, status];
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
        }
        break;
      case 'Completed':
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
                  <TouchableOpacity onPress={() => statusSelectFun('To Do')}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        {Status.TO_DO}
                      </Text>
                      <Icon
                        name={isTodo === true ? 'ellipse-outline' : 'ellipse'}
                        size={20}
                        color="grey"
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun('In Progress')}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                      {Status.IN_PROGRESS}
                      </Text>
                      <Icon
                        name={
                          isInProgress === true ? 'ellipse-outline' : 'ellipse'
                        }
                        size={20}
                        color="grey"
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => statusSelectFun('Hold')}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        {Status.HOLD}
                      </Text>
                      <Icon
                        name={isHold === true ? 'ellipse-outline' : 'ellipse'}
                        size={20}
                        color="grey"
                        style={StatusOptionModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun('Completed')}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                      {Status.COMPLETED}
                      </Text>
                      <Icon
                        name={
                          isCompleted === true ? 'ellipse-outline' : 'ellipse'
                        }
                        size={20}
                        color="grey"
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
