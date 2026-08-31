import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
} from 'react-native';
import { CustomerModalStyles } from '../../workorder/modals/customermodal/CustomerModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import { WINDOWWIDTH } from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { HandleModeChange } from '../../../utils/OrientationChange';

 
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import StepTableComponent from '../../../utils/StepTableComponent';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { getRolePermission } from '../../../utils/rolePermissions';
import StepIcon from '../../../assets/Images/AllSteps.svg';
import CheckIcon from '../../../assets/Images/tick_fill.svg';

const RequiredStepsExistModal = ({ ...props }) => {

  const { fontSize, iconSize } = useFontSize();
  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(24, iconSize);
  const canConfirmRequiredSteps = getRolePermission('workOrders.details.tabs.workflows.requiredSteps.confirm');
 
 
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.onVisible}>
          <View  style={CustomerModalStyles.mainView}>
              <View style={CustomerModalStyles.newView(orientation)}>
                  <View
                    style={styles.headerText}>
                    <View>
                      <Text style={styles.titleOfModal(fontSize)}>
                        {props?.requiredCountWorkflow > 0
                          ? 'Required Steps Exist'
                          : 'Open Steps Remaining'}
                      </Text>
                    </View>
                    <View>
                      <Pressable
                        testID={workflow_modal_test_ids.workflow_required_steps_close}
                        accessible={true}
                        accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_close}
                        hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                      onPress={props.onClose}>
                        <CloseIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </Pressable>
                    </View>
                  </View>
            <StepTableComponent tableData={props?.workflowStepType} />
                  <View
                    style={styles.stepTable}>
                    <View style={styles.remainSteps}>
                        <Pressable
                          testID={workflow_modal_test_ids.workflow_required_steps_view}
                          accessible={true}
                          accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_view}
                          disabled={props?.requiredCountWorkflow === null}
                          onPress={() => {
                            const isRequiredZero = props?.requiredCountWorkflow === 0;
                            const isAllChecked = props?.allStepsChecked;

                            const isSingleCheckRequired = isRequiredZero
                              ? props?.isAllRequiredStepsAreDone
                                  : props?.requiredCountWorkflow > 0
                                  ? props?.isAllRequiredStepsAreDone
                                  : false;
                              const isSingleCheckRequired2 =
                                props?.requiredCountWorkflow > 0
                                  ? props?.isAllNonRequiredStepsAreDone
                                  : false;
                              props.viewRemaingOpenStepsFun(
                                isSingleCheckRequired,
                                props?.getIsReqWWID,
                                isAllChecked ? 'children' : 'single',
                                !isAllChecked ? isSingleCheckRequired2 : undefined
                              );
                        props.onClose();
                      }}
                      style={styles.remainStepsSub}>
                      <Text style={styles.cancelTxt(fontSize)}>{props?.requiredCountWorkflow > 0 ?  'View Required Steps' : "View Open Steps"}</Text>
                        <StepIcon
                                                  width={iconSizeValue}
                                                  height={iconSizeValue}
                                                  style={{marginLeft:4}}
                                                />
                    </Pressable>
                  </View>
 
  {/* Show Confirm only if requiredCountWorkflow === 0 */}
                      {props?.requiredCountWorkflow === 0 && canConfirmRequiredSteps && (
                        <Pressable
                          testID={workflow_modal_test_ids.workflow_required_steps_confirm}
                          accessible={true}
                          accessibilityLabel={workflow_modal_test_ids.workflow_required_steps_confirm}
                          onPress={async () => {
                            await props?.forciblyCompletes(props?.getIsReqWWID);
                            props?.onClose();
                          }}
                
                        >
                          <View style={styles.confirmNoBlur}>
                            <Text style={styles.cancelTxt(fontSize)}>Confirm</Text>
                    <CheckIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{ marginLeft: 4 }}
                    />
                          </View>
                        </Pressable>
                    )}
                </View>
              </View>
          </View>
      </Modal>
    </View>
  );
};
 
export default RequiredStepsExistModal;
 
const styles = StyleSheet.create({
  confirmNoBlur: {
    height: 30,
    width: WINDOWWIDTH * 0.3,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: 'center'
  },
  confirmIconStyles: { left: 5, marginTop: 2 },
  cancelTxt: fontSize => ({
    textAlign: alignProps.ITEMSCENTER,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.INBLACK,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  remainStepsSub: {
    height: 30,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderBottomColor: Colors.gray4,
    marginBottom: 8,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    alignSelf: alignProps.ITEMSCENTER,
    paddingHorizontal: 10
  },
  remainSteps: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  titleOfModal: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.5,
    paddingHorizontal:5,
    color: Colors.black3,

  }),
  stepTable: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 10,
    gap: 20
  },
  headerText: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 5,
    borderTopRightRadius: 8,
    borderTopLeftRadius: 8
  }
});
 