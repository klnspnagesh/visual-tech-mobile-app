import React, {useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import {CommunicationTypeModalStyle} from './CommunicationTypeModalStyle';
import {
  ComType,
  Com_Status_Modal_Values,
  ModalProperties,
} from '../../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { HandleModeChange } from '../../../../utils/OrientationChange';
const FilterImg = '../../../../assets/Images/FilterIcon.png';

const CommunicationTypeModal = ({Visible, closeModal, handleCommType}) => {
  const [selectedTypes, setSelectedTypes] = useState([]);
  let orientation = HandleModeChange();
  const toggleTypeSelection = type => {
    const updatedTypes = [...selectedTypes];
    const index = updatedTypes.indexOf(type);

    if (index === -1) {
      updatedTypes.push(type);
    } else {
      updatedTypes.splice(index, 1);
    }

    setSelectedTypes(updatedTypes);
    handleCommType(updatedTypes);
    closeModal();
  };

  const isTypeSelected = type => selectedTypes.includes(type);

  const renderStatusView = type =>
    type === ComType.COM_TYPE ? (
      <TouchableOpacity key={type} onPress={() => closeModal()}>
        <View style={CommunicationTypeModalStyle.comstatusView}>
          <Text style={CommunicationTypeModalStyle.comTypeStyle}>{type}</Text>
          <Image
            source={require(FilterImg)}
            style={CommunicationTypeModalStyle.filterIcon}
          />
        </View>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity key={type} onPress={() => toggleTypeSelection(type)}>
        <View style={CommunicationTypeModalStyle.statusView}>
          <Text style={CommunicationTypeModalStyle.statusText}>{type}</Text>
          <Icon
            name={
              isTypeSelected(type)
                ? Com_Status_Modal_Values.ellipse_Icon
                : Com_Status_Modal_Values.ellipse_outline_Icon
            }
            size={IconSizes.SMALL}
            color={Colors.grey35}
            style={CommunicationTypeModalStyle.statusIcon}
          />
        </View>
      </TouchableOpacity>
    );

  return (
    <Modal
      animationType={ModalProperties.ANIMATIONFADE}
      transparent={true}
      visible={Visible}
      onRequestClose={closeModal}>
      <TouchableOpacity
        style={CommunicationTypeModalStyle.container}
        onPress={closeModal}>
        <View style={CommunicationTypeModalStyle.mainView}>
          <TouchableWithoutFeedback>
            <View style={CommunicationTypeModalStyle.modalView(orientation)}>
              <View style={CommunicationTypeModalStyle.modalParent}>
                {renderStatusView(ComType.COM_TYPE)}
                {renderStatusView(ComType.CHATS)}
                {renderStatusView(ComType.CALLS)}
                {renderStatusView(ComType.EMAIL)}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default CommunicationTypeModal;
