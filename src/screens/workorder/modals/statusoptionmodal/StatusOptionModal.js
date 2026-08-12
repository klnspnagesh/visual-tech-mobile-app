import {
  Image,
  Modal,
  Text,
  TouchableWithoutFeedback,
  View,
  StyleSheet,
  Pressable,
} from 'react-native';
import React, {useState} from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {StatusOptionModalStyle} from './StatusOptionModalStyle';
import {Status} from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';
import {IconSizes, increaseIconSize} from '../../../../utils/Values';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../../services/LocalStorage';
import {useFontSize} from '../../../../components/FontSizeContext';
import {wo_list_modal_test_ids} from '../../../../utils/AutomationTestId';
const FilterMain = '../../../../assets/Images/FilterNewIcon.png';

const StatusOptionModal = ({
  Visible,
  closeModal,
  handleWOListByStatus,
  isFocused,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [selectedStatus, setSelectedStatus] = useState(new Set());

  const toggleStatus = status => {
    const updatedStatus = new Set(selectedStatus);

    if (updatedStatus.has(status)) {
      updatedStatus.delete(status);
    } else {
      updatedStatus.add(status);
    }
    saveUserInLocalStorageAsync(
      Array.from(updatedStatus),
      'SET_SELECTED_STATUS',
    );
    setSelectedStatus(updatedStatus);
    handleWOListByStatus(Array.from(updatedStatus));
  };

  const renderStatusButton = status => (
    <Pressable
      testID={wo_list_modal_test_ids.status_option_modal_status_toggle(status)}
      accessible={true}
      accessibilityLabel={wo_list_modal_test_ids.status_option_modal_status_toggle(status)}
      style={styles.renderStatusTuchView}
      onPress={() => toggleStatus(status)}>
      <View style={StatusOptionModalStyle.statusView}>
        <Text style={StatusOptionModalStyle.statusText(fontSize)}>
          {status}
        </Text>
        <Icon
          name={selectedStatus.has(status) ? 'ellipse' : 'ellipse-outline'}
          size={increaseIconSize(IconSizes.SMALL, iconSize)}
          color={Colors.grey35}
          style={StatusOptionModalStyle.statusIcon}
        />
      </View>
    </Pressable>
  );

  React.useEffect(() => {
    (async () => {
      try {
        let getSelectedStatus = await getUserFromStorageAsync(
          'SET_SELECTED_STATUS',
        );
        setSelectedStatus(new Set(getSelectedStatus));
      } catch (error) {}
    })();
  }, [isFocused]);

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        visible={Visible}
        onRequestClose={closeModal}>
        <Pressable
          testID={wo_list_modal_test_ids.status_option_modal_backdrop}
          accessible={true}
          accessibilityLabel={wo_list_modal_test_ids.status_option_modal_backdrop}
          style={StatusOptionModalStyle.container}
          onPress={closeModal}>
          <View style={StatusOptionModalStyle.mainView}>
            <TouchableWithoutFeedback>
              <View style={StatusOptionModalStyle.modalView}>
                <View style={StatusOptionModalStyle.modalParent}>
                  <Pressable
                    testID={wo_list_modal_test_ids.status_option_modal_header_close}
                    accessible={true}
                    accessibilityLabel={wo_list_modal_test_ids.status_option_modal_header_close}
                    onPress={closeModal}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText(fontSize)}>
                        Status
                      </Text>
                      <Image
                        source={require(FilterMain)}
                        style={StatusOptionModalStyle.statusTextIcon(iconSize)}
                      />
                    </View>
                  </Pressable>

                  {renderStatusButton(Status.TO_DO)}
                  {renderStatusButton(Status.IN_PROGRESS)}
                  {renderStatusButton(Status.HOLD)}
                  {renderStatusButton(Status.COMPLETED)}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default StatusOptionModal;

const styles = StyleSheet.create({
  renderStatusTuchView: {marginTop: 12},
});
