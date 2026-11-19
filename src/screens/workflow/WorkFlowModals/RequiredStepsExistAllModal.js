import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import {CustomerModalStyles} from '../../workorder/modals/customermodal/CustomerModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../../theme';
import {
  FlexProps,
  IconNames,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../../utils/Values';
import {BOTTOM_TAB_NAVIGATION, WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {HandleModeChange} from '../../../utils/OrientationChange';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CheckIcon from '../../../assets/Images/tick_fill.svg';
import StepIcon from '../../../assets/Images/AllSteps.svg';
import { EventRegister } from 'react-native-event-listeners';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { completeWoDoneStatus } from '../../../services/WorkOrderDoneStatusService';
import { ensureSignatureForStatus } from '../../../services/StatusSignatureGate';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { getIsManualWorkflow } from '../../../utils/rolePermissions';
import { numericIdOrRaw } from '../../../components/MathTruncHandler';
import ModalHeader from '../../../components/molecules/ModalHeader';

const RequiredStepsExistAllModal = ({ onClose, isOpen, viewRemaingOpenStepsFun, requiredCount, forciblyCompletesAll, wflows, work_order_id, status, assignmentId, navigation, incompleteWorkflowNames }) => {
  const {fontSize} = useFontSize();
  const iconSizeValue = 24;
  const orientation = HandleModeChange();

  const forciblyCompletesLocalAll = async () => {
    const setLoadingStatus = useLabourStore.getState().setLoadingStatus;
    const updateWorkOrderFields = useWorkOrderListStore.getState().updateWorkOrderField;
    setLoadingStatus(status)
    try{
    if (status == 'DONE') {
      const isManual = getIsManualWorkflow();
      await completeWoDoneStatus({
        sono: numericIdOrRaw(work_order_id),
        assignmentid: assignmentId || '',
        apiStatus: status,
        isManual,
        navigation,
      });
      onClose(assignmentId);
    } else if (status == 'Departed' || status == 'LUNCH') {
      await onClose(assignmentId);
    } else {
     const gate = await ensureSignatureForStatus({
      sono: work_order_id,
      targetStatus: status,
      closeCurrentModal: () => onClose(assignmentId),
     });
     if (!gate.proceed) return;
     EventRegister.emit(
      'Wo status change',
      status,
    );
    updateWorkOrderFields(assignmentId, 'status', status);
    await forciblyCompletesAll(
      wflows,
      work_order_id,
      status,
    );

    }
  } catch (error) {
        console.error("Error in forciblyCompletesLocalAll:", error);
    } finally{
        setLoadingStatus('');
    }
  };

  
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isOpen}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_required_steps_all_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_all_backdrop}
          style={CustomerModalStyles.mainView}
          onPress={() => onClose(assignmentId)}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CustomerModalStyles.newView(orientation)}>
                <View>
                  <View>
                    {/* <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        padding: 5,
                      }}> */}
                    <ModalHeader
                      title={
                        requiredCount > 0
                          ? 'Required Workflows Exist'
                          : 'Open Workflows Remaining'
                      }
                      onClose={() => onClose(assignmentId)}
                      closeTestID={workflow_modal_test_ids.workflow_required_steps_all_close}
                      radius={8}
                    />
                    {/* <View style={styles.header}> */}
                    {/*   <View style={styles.titleShrink}> */}
                    {/*     <Text */}
                    {/*       style={[ */}
                    {/*         styles.titleOfModal(fontSize), */}
                    {/*         styles.headerText, */}
                    {/*       ]}> */}
                    {/*       {requiredCount > 0 */}
                    {/*         ? 'Required Workflows Exist' */}
                    {/*         : 'Open Workflows Remaining'} */}
                    {/*     </Text> */}
                    {/*   </View> */}
                    {/*   <View> */}
                    {/*     <Pressable */}
                    {/*       testID={workflow_modal_test_ids.workflow_required_steps_all_close} */}
                    {/*       accessible={true} */}
                    {/*       accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_all_close} */}
                    {/*       onPress={() => onClose(assignmentId)}> */}
                    {/*       <CloseIcon */}
                    {/*         width={iconSizeValue} */}
                    {/*         height={iconSizeValue} */}
                    {/*       /> */}
                    {/*     </Pressable> */}
                    {/*   </View> */}
                    {/* </View> */}
                  </View>

                  {incompleteWorkflowNames && incompleteWorkflowNames.length > 0 && (
                    <View style={styles.workflowSection}>
                      <ScrollView
                        style={styles.workflowList}
                        nestedScrollEnabled>
                        {incompleteWorkflowNames.map(item => (
                          <View
                            key={item.work_order_workflow_id}
                            style={styles.workflowNameRow}>
                            <Icon
                              name="ellipse"
                              size={theme.iconSize.px7}
                              color={Colors.INBLACK}
                              style={styles.workflowDot}
                            />
                            <Text
                              style={styles.workflowItemTxt(fontSize)}
                              >
                              {item.label || 'Unnamed Workflow'}
                            </Text>
                          </View>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  <View>
                    <View style={styles.concelModal}>
                      {incompleteWorkflowNames && incompleteWorkflowNames.length > 0 && (
                        <Pressable
                          testID={workflow_modal_test_ids.workflow_required_steps_all_view}
                          accessible={true}
                          accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_all_view}
                          style={styles.viewWorkflowsButtonFlex}
                          onPress={() => {
                            viewRemaingOpenStepsFun(false, 0, wflows);
                            onClose(assignmentId);
                          }}>
                          <View style={styles.remainStepsSub}>
                            <Text
                              style={styles.cancelTxt(fontSize)}
                              numberOfLines={1}
                              adjustsFontSizeToFit>
                              {requiredCount > 0 ? 'View Required Workflows' : 'View Remaining Workflows'}
                            </Text>
                          <StepIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            style={{marginLeft:4}}
                          />
                          </View>
                        </Pressable>
                      )}
                      {/* <Pressable style={styles.cancelButtonFlex}
                        testID={workflow_modal_test_ids.workflow_required_steps_all_cancel}
                        accessible={true}
                        accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_all_cancel}
                        onPress={() => onClose(assignmentId)}>
                        <View style={styles.cancelModalSub}>
                          <Icon
                            name={IconNames.CLOSE}
                            size={theme.iconSize.px22}
                            color={Colors.INBLACK}
                          />
                        </View>
                      </Pressable> */}
                      {requiredCount === 0 && (
                        <Pressable
                          testID={workflow_modal_test_ids.workflow_required_steps_all_confirm}
                          accessible={true}
                          accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_all_confirm}
                          style={styles.buttonFlex}
                          onPress={forciblyCompletesLocalAll}>
                          <View style={styles.confirmNoBlur}>
                            <Text style={styles.cancelTxt(fontSize)}>Confirm</Text>
                              <CheckIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                            {/* <Icon
                              name={IconNames.SAVE}
                              size={theme.iconSize.px22}
                              color={Colors.INBLACK}
                              style={styles.confirmIconStyles}
                            /> */}
                          </View>
                        </Pressable>
                      )}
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

export default RequiredStepsExistAllModal;

const styles = StyleSheet.create({
  confirmNoBlurTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: theme.fontFamily.medium,
  }),
  confirmNoBlur: {
    minHeight: 30,
    paddingVertical: 5,
    // paddingHorizontal: 4,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.E9EBEC,
  },
  buttonFlex: {
    flex: 0.35,
    marginHorizontal: 2,
  },
  cancelButtonFlex: {
    flex: 0.1,
    // marginHorizontal: 4,
  },
  viewWorkflowsButtonFlex: {
    flex: 0.7,
    marginHorizontal: 2,
  },
  confirmIconStyles: {marginLeft: 4},
  confirmText: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: theme.fontFamily.medium,
    // textAlign: alignProps.ITEMSCENTER,
    // fontSize: theme.fontSize.md,
    // letterSpacing: 0.5,
    // // color: Colors.G979797,
    // fontFamily: theme.fontFamily.black,
  }),
  confirmSub: {
    height: 30,
    width: (WINDOWWIDTH * 44) / 100,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.E9EBEC,
  },
  eyeIcon: {marginTop: 2, marginLeft: 4},
  cancelTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: theme.fontFamily.medium,
  }),
  cancelModalSub: {
    minHeight: 30,
    paddingVertical: 5,
     paddingHorizontal: 2,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.E9EBEC,
  },
  concelModal: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 4,
  },
  remainStepsTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.black,
    color: Colors.INBLACK,
  }),
  remainStepsTxt2: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.G979797,
  }),
  remainStepsSub: {
    minHeight: 30,
    paddingVertical: 5,
    paddingHorizontal: 2,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderBottomColor: Colors.gray4,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.E9EBEC,
  },
  // Red header bar. The card (CustomerModalStyles.newView) has no padding, so
  // the row already runs edge to edge.
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
    marginBottom: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  titleShrink: {flexShrink: 1},
  titleOfModal: fontSize => ({
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.black,
    letterSpacing: 0.5,
    color: Colors.black,
    paddingHorizontal: 5,
  }),
  workflowSection: {
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  workflowList: {
    maxHeight: 160,
  },
  workflowNameRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  workflowDot: {
    marginRight: 8,
  },
  workflowItemTxt: fontSize => ({
    flex: 1,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: theme.fontFamily.medium,
  }),
});
