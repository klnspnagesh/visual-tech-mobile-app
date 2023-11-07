import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  Image,
} from 'react-native';
import {WorkflowErrorModalStyles} from './WorkflowErrorModalStyles';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {
  AttachmentDimensions,
  FontsFamily,
  IconSizes,
  ModalPositions,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
const ForwardImg = '../../../assets/Images/close.png';
const WorkflowErrorModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  requiredSteps,
}) => {
  const filteredSteps = requiredSteps.filter((step) =>step.stepsMissing.length > 0);
  
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleAddWorkFlowCloseModal}>
        <TouchableOpacity
          onPress={handleAddWorkFlowModal}
          style={WorkflowErrorModalStyles.wfaddHeadermodalfirst}>
          <View>
            <TouchableWithoutFeedback
              style={WorkflowErrorModalStyles.addworkflowHeadermodalView}>
              <View style={WorkflowErrorModalStyles.addworkflowHeadermodalView}>
                <View style={WorkflowErrorModalStyles.sortingViews}>
                  <View>
                    <CustomText
                      txtStyle={{
                        paddingHorizontal: 5,
                        color: '#260105',
                        fontFamily: FontsFamily.SOFIAPROBOLD,
                        fontSize: 16,
                        marginTop: 7,
                        marginLeft: 5,
                      }}
                      text={'Required Steps:'}
                    />
                  </View>

                  <TouchableOpacity onPress={handleAddWorkFlowModal}>
                    <Image
                      source={require(ForwardImg)}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={{
                        height: 20,
                        width: 20,
                        marginTop: 10,
                        marginRight: 10,
                      }}
                    />
                  </TouchableOpacity>
                </View>

                <View style={WorkflowErrorModalStyles.scrollMain}>
                  <View style={{marginLeft: 15}}>
                    {requiredSteps.map(workflow => (
                      <View key={workflow.work_order_workflow_id}>
                        <Text
                          style={{
                            color: '#260105',
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            fontSize: 16,

                            marginLeft: 5,
                          }}>
                          {workflow?.workflow_name} :
                        </Text>
                        <Text
                          style={{
                            color: '#260105',
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            fontSize: 16,

                            marginLeft: 5,
                          }}>
                          {JSON.stringify(workflow?.stepsMissing)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default WorkflowErrorModal;
