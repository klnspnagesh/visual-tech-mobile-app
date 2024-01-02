import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {ModalPositions, IconSizes} from '../../../utils/Values';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import AddWorkFlowModal from './AddWorkFlowModal';
import {shareFun} from '../../../services/WorkOrderService';
import {Status, TAGSEARCH} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import CustomIcon from '../../../components/atoms/CustomIcon';
import WoStatusUpdateModal from './WoStatusUpdateModal';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';

const WorkFlowHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
  status,
  sono,
  handleNewStatusPush,
}) => {
  const JobStatusValue = route.jobStatus;

  const item = {
    id: route?.sono,
    Customer: {id: route?.custNo},
  };
  const [AddWorkFlowModalVisible, SetAddWorkFlowModalVisible] =
    React.useState(false);
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
    React.useState(false);

  const handleClick = () => {
    SetAddWorkFlowModalVisible(true);
    handleWorkFlowHeaderModal();
  };

  const handleUpdateStatus = () => {
    setWorkFlowStatusModalVisible();
    // handleWorkFlowHeaderModal();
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
                <View
                  pointerEvents={
                    JobStatusValue === Status.COMPLETED ? 'none' : 'auto'
                  }>
                  <TouchableOpacity onPress={handleUpdateStatus}>
                    <View style={ToggleSwitchStyles.headerModal}>
                      <Image
                        source={require('../../../assets/Images/update.png')}
                        style={ToggleSwitchStyles.woheaderupdateicon}
                      />
                      <Text style={ToggleSwitchStyles.sharetxt}>
                        Update Status
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => shareFun(item)}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <Icon
                      name={'share-social'}
                      size={IconSizes.SEMISMALL}
                      style={ToggleSwitchStyles.woheadericon}
                    />

                    <Text style={ToggleSwitchStyles.sharetxt}>Share</Text>
                  </View>
                </TouchableOpacity>
                <View
                  style={ToggleSwitchStyles.headerModal}
                  pointerEvents={
                    JobStatusValue === Status.COMPLETED ? 'none' : 'auto'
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

                <TouchableOpacity
                  onPress={() => {
                    handleWorkFlowHeaderModal();
                    SubNavigation({
                      to: TAGSEARCH,
                      params: {action: true, isSearch: true},
                      navigation: navigation,
                    });
                  }}>
                  <View style={ToggleSwitchStyles.headerModal}>
                    <CustomIcon
                      imageUrl={require(GlobalSearchIcon)}
                      imageStyle={ToggleSwitchStyles.headermodalsearchicon}
                    />
                    <Text style={ToggleSwitchStyles.sharetxt}>Search</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
      <WoStatusUpdateModal
        modalVisible={workFlowStatusModalVisible}
        handleModal={() => setWorkFlowStatusModalVisible(false)}
        navigation={navigation}
        status={route?.jobStatus}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
      />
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
