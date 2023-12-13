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
import {WINDOWWIDTH} from '../../../utils/constants';
const ForwardImg = '../../../assets/Images/close.png';

const WorkflowErrorModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  requiredSteps,
}) => {
  const filteredSteps = requiredSteps.filter(
    step => step.stepsMissing.length > 0,
  );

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
                <View>
                  <View>
                    <View
                      style={{
                        paddingHorizontal: 10,
                        marginTop: 7,
                        flexDirection: 'row',

                        justifyContent: 'space-between',
                      }}>
                      <Text
                        style={{
                          color: 'black',
                          fontSize: 16,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}>
                        Please complete below workflows steps.
                      </Text>
                      <TouchableOpacity onPress={handleAddWorkFlowModal}>
                        <Image
                          source={require(ForwardImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={{
                            height: 18,
                            width: 18,
                            marginTop: 3,
                          }}
                        />
                      </TouchableOpacity>
                    </View>

                    <View
                      style={{
                        marginTop: 12,
                        height: 280,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <ScrollView scrollEnabled={true}>
                        <TouchableOpacity>
                          <View style={{flex: 1}}>
                            {requiredSteps.map(workflow => (
                              <TouchableOpacity>
                                <View
                                  style={{
                                    flex: 1,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                  }}>
                                  <View
                                    key={workflow.work_order_workflow_id}
                                    style={{
                                      flex: 1,
                                      borderWidth: 1,
                                      width: (WINDOWWIDTH * 75) / 100,
                                      // padding: 10,
                                      paddingHorizontal: 10,
                                      // marginTop: 5,
                                      // justifyContent: 'center',
                                      borderRadius: 4,
                                      // alignItems: 'center',
                                      borderColor: Colors.bgColor,
                                    }}>
                                    <Text
                                      style={{
                                        color: 'black',
                                        fontSize: 15,
                                        marginTop: 10,
                                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                        textDecorationLine: 'underline',
                                      }}>
                                      {workflow?.workflow_name} :
                                    </Text>

                                    <View style={{flexDirection: 'column'}}>
                                      {workflow?.stepsMissing.map(item => (
                                        <View style={{flexDirection: 'row'}}>
                                          <Text
                                            style={{
                                              color: 'black',
                                              fontSize: 15,

                                              fontFamily:
                                                FontsFamily.SOFIAPROMEDIUM,
                                            }}>
                                            Step :
                                          </Text>
                                          <Text
                                            style={{
                                              paddingHorizontal: 6,
                                              color: 'black',
                                              marginTop: 2,
                                            }}>
                                            {item}
                                          </Text>
                                          <View style={{marginTop: 4}} />
                                        </View>
                                      ))}
                                    </View>
                                  </View>
                                </View>
                              </TouchableOpacity>
                            ))}
                          </View>
                          <View style={{marginBottom: 20}} />
                        </TouchableOpacity>
                      </ScrollView>
                    </View>
                    {/* <View style={{marginBottom: 200}}></View> */}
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
