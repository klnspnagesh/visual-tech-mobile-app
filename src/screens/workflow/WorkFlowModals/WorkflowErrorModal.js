import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';
import {WorkflowErrorModalStyles} from './WorkflowErrorModalStyles';
import Colors from '../../../utils/Colors';
import {
  AttachmentDimensions,
  FontsFamily,
  FontsValues,
  IconSizes,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import {WINDOWWIDTH} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
const ForwardImg = '../../../assets/Images/close.png';

const WorkflowErrorModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  requiredSteps,
}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleAddWorkFlowCloseModal}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_error_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_error_backdrop}
          onPress={handleAddWorkFlowModal}
          style={WorkflowErrorModalStyles.wfaddHeadermodalfirst}>
          <View>
            <TouchableWithoutFeedback
              style={WorkflowErrorModalStyles.addworkflowHeadermodalView}>
              <View style={WorkflowErrorModalStyles.addworkflowHeadermodalView}>
                <View>
                  <View>
                    <View style={styles.mainHeaderView}>
                      <Text style={styles.mainHeaderText(fontSize)}>
                        Please complete below workflows steps.
                      </Text>
                      <Pressable
                        testID={workflow_modal_test_ids.workflow_error_close}
                        accessible={true}
                        accessibilityLabel={workflow_modal_test_ids.workflow_error_close}
                        onPress={handleAddWorkFlowModal}>
                        <Image
                          source={require(ForwardImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={styles.ForwardIconStyle(iconSize)}
                        />
                      </Pressable>
                    </View>

                    <View style={styles.workFlowView}>
                      <ScrollView scrollEnabled={true}>
                        <Pressable>
                          <View style={styles.worlFlowSubview}>
                            {requiredSteps.map(workflow => (
                              <Pressable>
                                <View style={styles.workFlowCardView}>
                                  <View
                                    key={workflow.work_order_workflow_id}
                                    style={styles.workFlowTitle}>
                                    <Text style={styles.workFlowText(fontSize)}>
                                      {workflow?.workflow_name} :
                                    </Text>

                                    <View style={styles.stepView}>
                                      {workflow?.stepsMissing.map(item => (
                                        <View style={styles.stepSubView}>
                                          <Text
                                            style={styles.stepText(fontSize)}>
                                            Step :
                                          </Text>
                                          <Text
                                            style={styles.itemTextStyle(
                                              fontSize,
                                            )}>
                                            {item}
                                          </Text>
                                          <View style={styles.stepBottomView} />
                                        </View>
                                      ))}
                                    </View>
                                  </View>
                                </View>
                              </Pressable>
                            ))}
                          </View>
                          <View style={styles.workFlowBottomView} />
                        </Pressable>
                      </ScrollView>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default WorkflowErrorModal;

const styles = StyleSheet.create({
  workFlowBottomView: {marginBottom: 20},
  stepBottomView: {marginTop: 4},
  stepText: fontSize => ({
    color: 'black',
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  stepSubView: {flexDirection: 'row'},
  stepView: {flexDirection: 'column'},
  workFlowText: fontSize => ({
    color: 'black',
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    marginTop: 10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textDecorationLine: 'underline',
  }),
  workFlowTitle: {
    flex: 1,
    borderWidth: 1,
    width: (WINDOWWIDTH * 75) / 100,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderColor: Colors.bgColor,
  },
  workFlowCardView: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  worlFlowSubview: {flex: 1},
  workFlowView: {
    marginTop: 12,
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainHeaderText: fontSize => ({
    color: 'black',
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  mainHeaderView: {
    paddingHorizontal: 10,
    marginTop: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemTextStyle: {paddingHorizontal: 6, color: 'black', marginTop: 2},
  ForwardIconStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginTop: 3,
  }),
});
