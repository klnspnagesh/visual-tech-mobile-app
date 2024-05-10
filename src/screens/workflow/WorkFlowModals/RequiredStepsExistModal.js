import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
} from 'react-native';
import {CustomerModalStyles} from '../../workorder/modals/customermodal/CustomerModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  IconNames,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../../utils/Values';
import {WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {updateAllStepCompleteAsOne} from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {workflowUpDateStep} from '../../../services/WorkFlowService';
import NetInfo from '@react-native-community/netinfo';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
const Close = '../../../assets/Images/CloseOverlay.png';

const RequiredStepsExistModal = ({...props}) => {
  console.log('RequiredStepsExistModal props', props);
  const [internetConnection, setinternetConnection] = React.useState(true);
  const {dispatch} = WorkOrderUseContext();

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <TouchableOpacity
          style={CustomerModalStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CustomerModalStyles.viewAlign1}>
                <View style={CustomerModalStyles.viewAlign2}>
                  <View style={CustomerModalStyles.viewAlign3}>
                    <View style={CustomerModalStyles.fisrtView}>
                      <View>
                        <Text style={styles.titleOfModal}>
                          {props?.requiredCountWorkflow > 0
                            ? 'Required Steps Exist'
                            : 'Open Steps Remaining'}
                        </Text>
                      </View>
                    </View>

                    <View>
                      <TouchableOpacity onPress={props.props}>
                        <Image
                          source={require(Close)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={CustomerModalStyles.closestepsIcon}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View>
                    <View style={styles.remainSteps}>
                      {props?.requiredCountWorkflow === 0 &&
                      props?.nonRequiredCountWorkflow === 0 ? (
                        <View style={styles.remainStepsSub}>
                          <Text style={styles.remainStepsTxt2}>
                            View Remaining Open Steps
                          </Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            !props?.isAllRequiredStepsAreDone
                              ? props.viewRemaingOpenStepsFun(
                                  true,
                                  props?.getIsReqWWID,
                                  'single',
                                )
                              : props.viewRemaingOpenStepsFun(
                                  false,
                                  props?.getIsReqWWID,
                                  'single',
                                );

                            props.props();
                          }}>
                          <View style={styles.remainStepsSub}>
                            <Text style={styles.remainStepsTxt}>
                              View Remaining Open Steps
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <View>
                    <View style={styles.concelModal}>
                      <TouchableOpacity onPress={props.props}>
                        <View style={styles.cancelModalSub}>
                          <Text style={styles.cancelTxt}>Cancel</Text>
                          <Icon
                            name={IconNames.CLOSE}
                            size={IconSizes.SMALL}
                            color={Colors.INBLACK}
                            style={styles.closeIcon}
                          />
                        </View>
                      </TouchableOpacity>
                      {props?.requiredCountWorkflow === 0 ? (
                        <TouchableOpacity
                          onPress={async () => {
                            if (internetConnection) {
                              dispatch({
                                type:'WORK_FLOW_CONFORM',
                                payload:true,
                              });
                              updateAllStepCompleteAsOne(props?.getIsReqWWID)
                                .then()
                                .catch();
                            } else {
                              updateAllStepCompleteAsOne(props?.getIsReqWWID)
                                .then()
                                .catch();
                              try {
                                await workflowUpDateStep(
                                  props?.getIsReqWWID,
                                  0,
                                );
                              } catch (error) {}
                            }
                            props?.forciblyCompletes(props?.getIsReqWWID);
                            props?.props();
                          }}>
                          <View style={styles.confirmNoBlur}>
                            <Text style={styles.confirmNoBlurTxt}>Confirm</Text>
                            <Icon
                              name={IconNames.SAVE}
                              size={16}
                              color={Colors.INBLACK}
                              style={styles.confirmIconStyles}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.confirmSub}>
                          <Text style={styles.confirmText}>Confirm</Text>
                          <Icon
                            name={IconNames.SAVE}
                            size={16}
                            color={Colors.G979797}
                            style={styles.confirmIconStyles}
                          />
                        </View>
                      )}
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

export default RequiredStepsExistModal;

const styles = StyleSheet.create({
  confirmNoBlurTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: 15,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  confirmNoBlur: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.INBLACK,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  confirmIconStyles: {left: 5, marginTop: 2},
  confirmText: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: 15,
    letterSpacing: 0.5,
    color: Colors.G979797,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  confirmSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.AEAEAE,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  closeIcon: {marginTop: 2, marginLeft: 4},
  cancelTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: 15,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  cancelModalSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderColor: Colors.INBLACK,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  concelModal: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  remainStepsTxt: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: 16,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.INBLACK,
  },

  remainStepsTxt2: {
    textAlign: alignProps.ITEMSCENTER,
    fontSize: 16,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.G979797,
  },

  remainStepsSub: {
    height: 30,
    width: (WINDOWWIDTH * 63) / 100,
    borderWidth: 1,
    borderColor: Colors.INBLACK,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.E9EBEC,
  },
  remainSteps: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  titleOfModal: {
    fontSize: 18,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    letterSpacing: 0.5,
    color: Colors.black,
  },
});
