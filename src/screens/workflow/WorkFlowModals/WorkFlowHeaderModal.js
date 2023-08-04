import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {ModalPositions, IconSizes} from '../../../utils/Values';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import AddWorkFlowModal from './AddWorkFlowModal';
import {shareFun} from '../../../services/WorkOrderService';
// import {shareFun} from '../../../services/WorkOrderService';

const WorkFlowHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
}) => {
  const JobStatusValue = route.jobStatus;

  const item = {
    id: route?.sono,
    Customer: {id: route?.custNo},
  };
  const [AddWorkFlowModalVisible, SetAddWorkFlowModalVisible] =
    React.useState(false);

  const handleClick = () => {
    SetAddWorkFlowModalVisible(true);
    handleWorkFlowHeaderModal();
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleWorkflowHeaderCloseModal}>
        <TouchableOpacity
          onPress={handleWorkFlowHeaderModal}
          style={ToggleSwitchStyles.wfHeadermodalfirst}>
          <View style={ToggleSwitchStyles.wfHeadercenteredView}>
            <TouchableWithoutFeedback
              style={ToggleSwitchStyles.wfHeadermodalView}>
              <View style={ToggleSwitchStyles.wfHeadermodalView}>
                <View style={ToggleSwitchStyles.headerModal}>
                  <TouchableOpacity onPress={() => shareFun(item)}>
                    <Icon
                      name={'share-social'}
                      size={IconSizes.SEMISMALL}
                      style={ToggleSwitchStyles.woheadericon}
                    />
                  </TouchableOpacity>
                  <Text style={ToggleSwitchStyles.sharetxt}>Share</Text>
                </View>
                <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={
                    JobStatusValue === 'Completed' ? 'none' : 'auto'
                  }>
                  <TouchableOpacity
                    style={ToggleSwitchStyles.headerModal}
                    onPress={handleClick}>
                    <Icon
                      name={'add'}
                      size={IconSizes.SMALL}
                      style={ToggleSwitchStyles.addIcon}
                    />
                    <Text style={ToggleSwitchStyles.sharetxt}>
                      Add WorkFlow
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={ToggleSwitchStyles.headerModal}>
                  <TouchableOpacity>
                    <Icon
                      name={'search'}
                      size={IconSizes.SEMISMALL}
                      style={ToggleSwitchStyles.headermodalsearchicon}
                    />
                  </TouchableOpacity>
                  <Text style={ToggleSwitchStyles.sharetxt}>Search</Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>

      <AddWorkFlowModal
        handleAddWorkFlowModal={() => SetAddWorkFlowModalVisible(false)}
        handleAddWorkFlowCloseModal={AddWorkFlowModalVisible}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
        navigation={navigation}
        route={route}
      />
    </View>
  );
};
export default WorkFlowHeaderModal;
