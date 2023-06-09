import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import React from 'react';
import {CommunicationTypeModalStyle} from './CommunicationTypeModalStyle';
import {
  CALLS,
  CHATS,
  ComType,
  EMAIL,
  EMAILS,
} from '../../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';

let statusArr = '';

const CommunicationTypeModal = ({Visible, closeModal, handleCommType}) => {
  const [isChats, setIsChats] = React.useState(false);
  const [isCalls, setIsCalls] = React.useState(false);
  const [isEmail, setIsEmail] = React.useState(false);

  const statusSelectFun = status => {
    switch (status) {
      case ComType.CHATS:
        setIsChats(!isChats);
        setIsCalls(false);
        setIsEmail(false);
        if (isChats === false) {
          statusArr = CHATS;
        } else {
          statusArr = '';
        }
        break;
      case ComType.CALLS:
        setIsCalls(!isCalls);
        setIsChats(false);
        setIsEmail(false);
        if (isCalls === false) {
          statusArr = CALLS;
        } else {
          statusArr = '';
        }
        break;
      case ComType.EMAIL:
        setIsEmail(!isEmail);
        setIsChats(false);
        setIsCalls(false);
        if (isEmail === false) {
          statusArr = EMAILS;
        } else {
          statusArr = '';
        }
        break;
      default:
        setIsChats(false);
        setIsCalls(false);
        setIsEmail(false);
        statusArr = '';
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
                        name={isChats === false ? 'ellipse-outline' : 'ellipse'}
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
                        name={isCalls === false ? 'ellipse-outline' : 'ellipse'}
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
                        name={isEmail === false ? 'ellipse-outline' : 'ellipse'}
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
