import React, {useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Image,
  Pressable,
} from 'react-native';
import {CommunicationTypeModalStyle} from './CommunicationTypeModalStyle';
import {
  ComType,
  Com_Status_Modal_Values,
  ModalProperties,
} from '../../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes, increaseIconSize} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {useFontSize} from '../../../../components/FontSizeContext';
import { communication_test_ids } from '../../../../utils/AutomationTestId';
const FilterImg = '../../../../assets/Images/FilterNewIcon.png';

const CommunicationTypeModal = ({Visible, closeModal, handleCommType}) => {
  const {fontSize, iconSize} = useFontSize();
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

  const typeFilterTestIdMap = {
    [ComType.CHATS]: communication_test_ids.communication_type_chats_filter,
    [ComType.CALLS]: communication_test_ids.communication_type_calls_filter,
    [ComType.EMAIL]: communication_test_ids.communication_type_email_filter,
  };

  const renderStatusView = type =>
    type === ComType.COM_TYPE ? (
      <Pressable
        key={type}
        testID={communication_test_ids.communication_type_modal_cancel}
        accessible={true}
        accessibilityLabel={communication_test_ids.communication_type_modal_cancel}
        onPress={() => closeModal()}>
        <View style={CommunicationTypeModalStyle.comstatusView}>
          <Text style={CommunicationTypeModalStyle.comTypeStyle(fontSize)}>
            {type}
          </Text>
          <Image
            source={require(FilterImg)}
            style={CommunicationTypeModalStyle.filterIcon(iconSize)}
          />
        </View>
      </Pressable>
    ) : (
      <Pressable
        key={type}
        testID={typeFilterTestIdMap[type]}
        accessible={true}
        accessibilityLabel={typeFilterTestIdMap[type]}
        onPress={() => toggleTypeSelection(type)}>
        <View style={CommunicationTypeModalStyle.statusView}>
          <Text style={CommunicationTypeModalStyle.statusText(fontSize)}>
            {type}
          </Text>
          <Icon
            name={
              isTypeSelected(type)
                ? Com_Status_Modal_Values.ellipse_Icon
                : Com_Status_Modal_Values.ellipse_outline_Icon
            }
            size={increaseIconSize(IconSizes.SMALL, iconSize)}
            color={Colors.grey35}
            style={CommunicationTypeModalStyle.statusIcon}
          />
        </View>
      </Pressable>
    );

  return (
    <Modal
      animationType={ModalProperties.ANIMATIONFADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      visible={Visible}
      onRequestClose={closeModal}>
      <Pressable
      testID={communication_test_ids.communication_type_modal_backdrop}
      accessible={true}
      accessibilityLabel={communication_test_ids.communication_type_modal_backdrop}
        style={CommunicationTypeModalStyle.container}
        onPress={closeModal}>
        <View style={CommunicationTypeModalStyle.mainView}>
          <TouchableWithoutFeedback>
            <View style={CommunicationTypeModalStyle.modalView(orientation)}>
              <View style={CommunicationTypeModalStyle.modalParent}>
                <View>{renderStatusView(ComType.COM_TYPE)}</View>
                <View style={{marginTop: '30%'}}>
                  {renderStatusView(ComType.CHATS)}
                </View>
                <View style={{marginTop: '30%'}}>
                  {renderStatusView(ComType.CALLS)}
                </View>
                <View style={{marginTop: '30%'}}>
                  {renderStatusView(ComType.EMAIL)}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </Pressable>
    </Modal>
  );
};

export default CommunicationTypeModal;
