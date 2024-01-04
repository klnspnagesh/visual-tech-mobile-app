import {
  Image,
  Modal,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  StyleSheet,
} from 'react-native';
import React, {useState} from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import {StatusOptionModalStyle} from './StatusOptionModalStyle';
import {Status} from '../../../../utils/constants';
import Colors from '../../../../utils/Colors';
import {IconSizes} from '../../../../utils/Values';

const FilterMain = '../../../../assets/Images/FilterIcon.png';

const StatusOptionModal = ({Visible, closeModal, handleWOListByStatus}) => {
  const [selectedStatus, setSelectedStatus] = useState(new Set());

  const toggleStatus = status => {
    const updatedStatus = new Set(selectedStatus);

    if (updatedStatus.has(status)) {
      updatedStatus.delete(status);
    } else {
      updatedStatus.add(status);
    }

    setSelectedStatus(updatedStatus);
    handleWOListByStatus(Array.from(updatedStatus));
  };

  const renderStatusButton = status => (
    <TouchableOpacity
      style={styles.renderStatusTuchView}
      onPress={() => toggleStatus(status)}>
      <View style={StatusOptionModalStyle.statusView}>
        <Text style={StatusOptionModalStyle.statusText}>{status}</Text>
        <Icon
          name={selectedStatus.has(status) ? 'ellipse' : 'ellipse-outline'}
          size={IconSizes.SMALL}
          color={Colors.grey35}
          style={StatusOptionModalStyle.statusIcon}
        />
      </View>
    </TouchableOpacity>
  );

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
                  <TouchableOpacity onPress={closeModal}>
                    <View style={StatusOptionModalStyle.statusView}>
                      <Text style={StatusOptionModalStyle.statusText}>
                        Status
                      </Text>
                      <Image
                        source={require(FilterMain)}
                        style={StatusOptionModalStyle.statusTextIcon}
                      />
                      {/* <Icon
                        name={'filter'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={StatusOptionModalStyle.statusIcon}
                      /> */}
                    </View>
                  </TouchableOpacity>

                  {renderStatusButton(Status.TO_DO)}
                  {renderStatusButton(Status.IN_PROGRESS)}
                  {renderStatusButton(Status.HOLD)}
                  {renderStatusButton(Status.COMPLETED)}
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
  renderStatusTuchView: {marginTop: 12},
});
