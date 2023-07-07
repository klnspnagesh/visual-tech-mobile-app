import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import AddWorkFlowModal from './AddWorkFlowModal';
import { ModalPositions } from '../../../utils/Values';

const WorkFlowHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
}) => {

  const [AddWorkFlowModalVisible, SetAddWorkFlowModalVisible] =
    React.useState(false);

    const handleClick = ()=>{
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
          style={WorkFlowModalStyles.wfHeadermodalfirst}>
          <View style={WorkFlowModalStyles.wfHeadercenteredView}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.wfHeadermodalView}>
              <View style={WorkFlowModalStyles.wfHeadermodalView}>
                <View
                  style={WorkFlowModalStyles.headerModal}>
                  <TouchableOpacity>
                    <Icon
                      name={'share-social'}
                      size={18}
                      style={WorkFlowModalStyles.woheadericon}
                    />
                  </TouchableOpacity>
                  <Text style={WorkFlowModalStyles.sharetxt}>
                    Share
                  </Text>
                </View>
                <View
                  style={WorkFlowModalStyles.headerModal}>
                  <TouchableOpacity
                    style={WorkFlowModalStyles.headerModal}
                    onPress={handleClick}>
                    <Icon
                      name={'add'}
                      size={20}
                      style={WorkFlowModalStyles.addIcon}
                    />
                    <Text style={WorkFlowModalStyles.sharetxt}>
                      Add WorkFlow
                    </Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={WorkFlowModalStyles.headerModal}>
                  <TouchableOpacity>
                    <Icon
                      name={'search'}
                      size={18}
                      style={WorkFlowModalStyles.headermodalsearchicon}
                    />
                  </TouchableOpacity>
                  <Text style={WorkFlowModalStyles.sharetxt}>
                    Search
                  </Text>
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
