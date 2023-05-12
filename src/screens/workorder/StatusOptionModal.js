import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';

let statusArr = [];

const StatusOptionModal = ({Visible, closeModal, handleWOListByStatus}) => {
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
          handleWOListByStatus(statusArr);
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
          handleWOListByStatus(statusArr);
        }
        break;
      case 'In Progress':
        setIsInProgress(!isInProgress);
        if (isInProgress === false) {
          statusArr = [...statusArr, status];
          handleWOListByStatus(statusArr);
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
          handleWOListByStatus(statusArr);
        }
        break;
      case 'Hold':
        setHold(!isHold);
        if (isHold === false) {
          statusArr = [...statusArr, status];
          handleWOListByStatus(statusArr);
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
          handleWOListByStatus(statusArr);
        }
        break;
      case 'Completed':
        setCompleted(!isCompleted);
        if (isCompleted === false) {
          statusArr = [...statusArr, status];
          handleWOListByStatus(statusArr);
        } else {
          const newSArr = statusArr.filter(element => element !== status);
          statusArr = newSArr;
          handleWOListByStatus(statusArr);
        }
        break;

      default:
        setIsTodo(false);
        setIsInProgress(false);
        setHold(false);
        setCompleted(false);
        handleWOListByStatus(statusArr);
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
        <TouchableOpacity style={styles.container} onPress={closeModal}>
          <View style={styles.mainView}>
            <TouchableWithoutFeedback>
              <View style={styles.modalView}>
                <View style={styles.modalParent}>
                  <TouchableOpacity onPress={() => statusSelectFun('To Do')}>
                    <View style={styles.statusView}>
                      <Text style={styles.statusText}>To Do</Text>
                      <Icon
                        name={isTodo === true ? 'ellipse-outline' : 'ellipse'}
                        size={20}
                        color="grey"
                        style={styles.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun('In Progress')}>
                    <View style={styles.statusView}>
                      <Text style={styles.statusText}>In Progress</Text>
                      <Icon
                        name={
                          isInProgress === true ? 'ellipse-outline' : 'ellipse'
                        }
                        size={20}
                        color="grey"
                        style={styles.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => statusSelectFun('Hold')}>
                    <View style={styles.statusView}>
                      <Text style={styles.statusText}>Hold</Text>
                      <Icon
                        name={isHold === true ? 'ellipse-outline' : 'ellipse'}
                        size={20}
                        color="grey"
                        style={styles.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun('Completed')}>
                    <View style={styles.statusView}>
                      <Text style={styles.statusText}>Completed</Text>
                      <Icon
                        name={
                          isCompleted === true ? 'ellipse-outline' : 'ellipse'
                        }
                        size={20}
                        color="grey"
                        style={styles.statusIcon}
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

const styles = StyleSheet.create({
  statusIcon: {paddingVertical: 5, paddingRight: 5},
  statusText: {
    color: '#000',
    fontSize: 17,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    alignItems: 'center',
    alignSelf: 'flex-end',
    borderRadius: 8,
  },
  modalParent: {height: 150, justifyContent: 'space-around'},
  modalView: {height: 150, width: 110, alignSelf: 'flex-end', marginTop: 140},
  mainView: {width: '90%', height: 190, justifyContent: 'center'},
  container: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'},
});
