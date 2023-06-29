import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import AddWorkFlowModal from './AddWorkFlowModal';

const WorkFlowHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route
}) => {
  const [AddWorkFlowModalVisible, SetAddWorkFlowModalVisible] =
    React.useState(false);
  return (
    <View>
      <Modal
        animationType="fade"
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
                  style={{
                    flexDirection: 'row',
                  }}>
                  <TouchableOpacity>
                    <Icon
                      name={'share-social'}
                      size={18}
                      style={{marginTop: 9, marginLeft: 4}}
                    />
                  </TouchableOpacity>
                  <Text style={{marginTop: 10, fontSize: 14, marginLeft: 6}}>
                    Share
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                  }}>
                  <TouchableOpacity
                    style={{flexDirection: 'row'}}
                    onPress={() => SetAddWorkFlowModalVisible(true)}>
                    <Icon
                      name={'add'}
                      size={20}
                      style={{marginTop: 9, marginLeft: 4}}
                    />
                    <Text style={{marginTop: 10, fontSize: 14, marginLeft: 6}}>
                      Add WorkFlow
                    </Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                  }}>
                  <TouchableOpacity>
                    <Icon
                      name={'search'}
                      size={18}
                      style={{marginTop: 9, marginLeft: 4}}
                    />
                  </TouchableOpacity>
                  <Text style={{marginTop: 10, fontSize: 14, marginLeft: 6}}>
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
