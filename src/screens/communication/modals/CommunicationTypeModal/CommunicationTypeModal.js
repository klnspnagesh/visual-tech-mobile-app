import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import React from 'react';
import {CommunicationTypeModalStyle} from './CommunicationTypeModalStyle';
import {ComType} from '../../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';

let statusArr = [];

const CommunicationTypeModal = ({Visible, closeModal, handleCommType}) => {
  const [isChats, setIsChats] = React.useState(false);
  const [isCalls, setIsCalls] = React.useState(false);
  const [isEmail, setIsEmail] = React.useState(false);

  const statusSelectFun = status => {
    switch (status) {
      case ComType.CHATS:
        setIsChats(!isChats);
        !isChats
          ? (statusArr = [...statusArr, status])
          : (statusArr = statusArr.filter(element => element !== status));
        break;
      case ComType.CALLS:
        setIsCalls(!isCalls);
        !isCalls
          ? (statusArr = [...statusArr, status])
          : (statusArr = statusArr.filter(element => element !== status));
        break;
      case ComType.EMAIL:
        setIsEmail(!isEmail);
        !isEmail
          ? (statusArr = [...statusArr, status])
          : (statusArr = statusArr.filter(element => element !== status));
        break;
      default:
        setIsChats(false);
        setIsCalls(false);
        setIsEmail(false);
        statusArr = [];
        break;
    }
    handleCommType(statusArr);
  };
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <TouchableOpacity
          style={CommunicationTypeModalStyle.container}
          onPress={closeModal}>
          <View style={CommunicationTypeModalStyle.mainView}>
            <TouchableWithoutFeedback>
              <View style={CommunicationTypeModalStyle.modalView}>
                <View style={CommunicationTypeModalStyle.modalParent}>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComType.CHATS)}>
                    <View style={CommunicationTypeModalStyle.statusView}>
                      <Text style={CommunicationTypeModalStyle.statusText}>
                        {ComType.CHATS}
                      </Text>
                      <Icon
                        name={!isChats ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={CommunicationTypeModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComType.CALLS)}>
                    <View style={CommunicationTypeModalStyle.statusView}>
                      <Text style={CommunicationTypeModalStyle.statusText}>
                        {ComType.CALLS}
                      </Text>
                      <Icon
                        name={!isCalls ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={CommunicationTypeModalStyle.statusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => statusSelectFun(ComType.EMAIL)}>
                    <View style={CommunicationTypeModalStyle.statusView}>
                      <Text style={CommunicationTypeModalStyle.statusText}>
                        {ComType.EMAIL}
                      </Text>
                      <Icon
                        name={!isEmail ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={CommunicationTypeModalStyle.statusIcon}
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

export default CommunicationTypeModal;
