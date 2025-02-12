import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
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
        <TouchableOpacity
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
                      <TouchableOpacity onPress={handleAddWorkFlowModal}>
                        <Image
                          source={require(ForwardImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={styles.ForwardIconStyle(iconSize)}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.workFlowView}>
                      <ScrollView scrollEnabled={true}>
                        <TouchableOpacity>
                          <View style={styles.worlFlowSubview}>
                            {requiredSteps.map(workflow => (
                              <TouchableOpacity>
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
                              </TouchableOpacity>
                            ))}
                          </View>
                          <View style={styles.workFlowBottomView} />
                        </TouchableOpacity>
                      </ScrollView>
                    </View>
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
    // padding: 10,
    paddingHorizontal: 10,
    // marginTop: 5,
    // justifyContent: 'center',
    borderRadius: 4,
    // alignItems: 'center',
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
