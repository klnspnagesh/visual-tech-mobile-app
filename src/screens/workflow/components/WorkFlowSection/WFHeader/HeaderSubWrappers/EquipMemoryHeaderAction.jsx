import React, { useCallback, useEffect, useState } from 'react';
import { View, Image, Pressable, Text, ActivityIndicator, Alert } from 'react-native';

// Icons
import EquipmentAddIcon from '../../../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../../../assets/Images/EquipAddRed.svg';
// import BlueMemoryBoardIcon from '../../../../../../assets/Images/BlueMemoryBoard.svg';
// Themed: the SVG's blue vanished on a blue body.
import BlueMemoryBoardIcon from '../../../../../../components/atoms/BlueMemoryBoardIcon';
import MemoryBoardIcon from '../../../../../../assets/Images/MemoryBoard.svg';
import ViewFormIconButton from '../../../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import { WorkFlowStyles } from '../../../../WorkFlowStyles';
import { ADDEQUIPMENT, CREATEEQUIPMENT, Status } from '../../../../../../utils/constants';
import { SubNavigation } from '../../../../../../navigation/SubNavigation';
import { getCustomerEquipmentCount } from '../../../../../../services/EquipmentServices';
import { scaleIconBox } from '../../../../../../utils/Values';
import { fetchAssignmentStatusFromdb } from '../../../../../../services/StatusChangeService';
import WorkFlowTimer from '../../../../WorkFlowUtils/WorkFlowTimerUtils/WorkFlowTimer';
import useLabourStore from '../../../../../../components/TopDetailLabour/LabourStore';
import { getAssignmentStatus, handleTimerClickEvent } from '../../../../WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils';
import { useLoginDetailsStore, useSubscribedPackagesStore } from '../../../../../../store/globalStore';
import { moderateScale, scale } from '../../../../../../utils/Responsive';
import { workflows_test_ids } from '../../../../../../utils/AutomationTestId';
import { gateStepAction } from '../../../utils/CompletionUtils/wfCompleteEvaluation';
import { getRolePermission } from '../../../../../../utils/rolePermissions';
import useIsConnected from '../../../../../../components/atoms/useIsConnected';
import { workflowPermission, getActiveWorkflowParent, workflowFeature } from '../../../../WorkflowParent';
import { useWalkthroughTarget } from '../../../../../../components/organisms/walkthrough/walkthroughRegistry';
import { WORKFLOWS_TOUR_ID } from '../../../../WorkFlowWalkthrough';


const EquipMemoryHeaderAction = ({
    section,
    iconSize,
    navigation,
    analyzedData,
    pendingFormSteps,
    sono,
    completeStepLevel,
    workflowHeaderRouteParams,
    blueMemoryBoardHandler,
    memoryBoardHandler,
    assignmentId,
    isReadOnly,
    onReadOnlyPress,
}) => {
    const isCompleted = workflowHeaderRouteParams?.jobStatus === Status.COMPLETED;
    const [createEqpenable, setCreateEqpenable] = useState(false);
    const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
    const iconSizeValue = 24;
    const assignmentStatus = useLabourStore(state => state.assignmentStatus);
    const canUseWorkflowTimer = getRolePermission(workflowPermission('timer'));
    const canViewWorkflowMemoryBoard = getRolePermission(workflowPermission('memoryBoard.view'));
    const canCreateWorkflowMemoryBoard = getRolePermission(workflowPermission('memoryBoard.create'));
    const erpSearch = useLoginDetailsStore(state => state.erp_search);
    const isConnected = useIsConnected();
    // Page tour: the whole icon group (skipped when no icon applies).
    const shortcutsTourRef = useWalkthroughTarget(WORKFLOWS_TOUR_ID, 'shortcuts');

    

    const handleClick = useCallback(async (woWorkflowId) => {
         if (!canUseWorkflowTimer) return;
         handleTimerClickEvent({workflowId: woWorkflowId, sono, assignmentId});
    }, [sono, assignmentId, canUseWorkflowTimer]);


    useEffect(() => {
        let mounted = true;
        const val = useLoginDetailsStore.getState()?.create_equipment;
        if (mounted) {
            setCreateEqpenable(!!val)
        }
        
        getAssignmentStatus()
        return () => { mounted = false; };
    }, []);

    /* <=== EQUIP SECTION START ===================================>*/

    const workflowEquipCreateHandlerWithGate = useCallback(async (item) => {
        await gateStepAction({
            sono,
            assignmentId,
            workflowId: item?.work_order_workflow_id,
            onProceed: () => workflowEquipCreateHandler(item),
        });
    }, [sono, assignmentId]);

    const addWorkflowEquipmentWithGate = useCallback(async (item) => {
        await gateStepAction({
            sono,
            assignmentId,
            workflowId: item?.work_order_workflow_id,
            onProceed: () => addWorkflowEquipment(item),
        });
    }, [sono, assignmentId]);

    const workflowEquipCreateHandler = useCallback(async (item) => {
        const custEquipCount = await getCustomerEquipmentCount(workflowHeaderRouteParams?.custNo) ?? 0

        if (custEquipCount <= 0 && (!erpSearch && !isConnected)) {
            SubNavigation({
                to: CREATEEQUIPMENT,
                navigation: navigation,
                params: {
                    parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
                    equipment_id: 0,
                    sono: workflowHeaderRouteParams?.sono,
                    custNo: workflowHeaderRouteParams?.custNo,
                    customerName: workflowHeaderRouteParams?.customerName,
                    interfacenumber: workflowHeaderRouteParams?.interfacenumber,
                    customerDesc: workflowHeaderRouteParams?.customerDesc,
                    work_order_workflow_id:
                        item?.work_order_workflow_id,
                    workorder_step_id: 0,
                    type: 'Add',
                    pageName: 'workflows',
                    assignmentId: assignmentId,
                    // route: workflowHeaderRouteParams?.route,
                    // from_screen: workflowHeaderRouteParams?.from_screen ? workflowHeaderRouteParams?.from_screen : '',
                },
            });
        } else {

            addWorkflowEquipment(item);
        }
    }, [workflowHeaderRouteParams])

    const addWorkflowEquipment = useCallback((item) => {
        SubNavigation({
            to: ADDEQUIPMENT,
            navigation: navigation,
            params: {
                parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
                sono: workflowHeaderRouteParams?.sono,
                custNo: workflowHeaderRouteParams?.custNo,
                customerName: workflowHeaderRouteParams?.customerName,
                work_order_workflow_id:
                    item?.work_order_workflow_id,
                workorder_step_id: 0,
                pageName: 'workflows',
                interfacenumber: workflowHeaderRouteParams?.interfacenumber,
                customerDesc: workflowHeaderRouteParams?.customerDesc,
                type: 'Add',
                assignmentId: assignmentId,
            },
        });
    }, [navigation, workflowHeaderRouteParams])


    /* <-------- EQUIP SECTION END -------------------------->*/
    // The labor timer is a work order feature (WorkflowParent features.timer): not on estimates
    const showTimer =
        workflowFeature('timer') &&
        canUseWorkflowTimer &&
        subscribedPackages?.hasVisualTechLabor &&
        assignmentStatus !== 'SUSPENDED' &&
        section?.workflow_complete !== 1 &&
        !section?.is_child_workflow;

    return (
        <View
            ref={shortcutsTourRef}
            collapsable={false}
            pointerEvents={isCompleted ? Status.NONE : Status.AUTO}
            style={styles.headerSideActionsView}
        >
     {/* Timer BUTTON */}
           {showTimer &&
             <WorkFlowTimer
                woWorkflowId={section?.work_order_workflow_id}
                TimerObj={!!section?.is_started_workflow ? "running" : "start"}
                handleClick={(woWorkflowId) => isReadOnly ? onReadOnlyPress?.() : handleClick(woWorkflowId)}
            />
            }


            {/* VIEW FORM BUTTON */}
            <ViewFormIconButton
                formItem={pendingFormSteps}
                navigation={navigation}
                sono={sono}
                completeStepLevel={completeStepLevel}
                interfacenumber={workflowHeaderRouteParams?.interfacenumber}
                viewFormRequired={analyzedData?.viewFormRequired}
                assignmentId={assignmentId}
                isReadOnly={isReadOnly}
                onReadOnlyPress={onReadOnlyPress}
            />

            {/* EQUIPMENT ICONS */}
            {createEqpenable === true && (
                <View style={{borderRadius:moderateScale(4),paddingHorizontal: scale(4)}}>
                    {section?.Equipments?.length > 0 ? (
                        <Pressable
                           testID={workflows_test_ids.workflow_edit_equipment(section?.work_order_workflow_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_edit_equipment(section?.work_order_workflow_id)}
                            onPressIn={() => isReadOnly ? onReadOnlyPress?.() : addWorkflowEquipmentWithGate(section)}
                            hitSlop={styles.hitSlopEqptbtnStyle}
                        >
                            <Image
                                source={require('../../../../../../assets/Images/EditEqptimg.png')}
                                style={{
                                    height: scaleIconBox(24),
                                    width: scaleIconBox(24),
                                    resizeMode: 'contain',
                                }}
                            />
                        </Pressable>
                    ) : (
                        <Pressable
                            testID={workflows_test_ids.workflow_add_equipment(section?.work_order_workflow_id)}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_add_equipment(section?.work_order_workflow_id)}
                            onPressIn={() => isReadOnly ? onReadOnlyPress?.() : workflowEquipCreateHandlerWithGate(section)}
                             hitSlop={styles.hitSlopEqptbtnStyle}
                        >
                            {!analyzedData?.equipRequired ? (
                                <EquipmentAddIcon
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                    
                                />
                            ) : (
                                <EquipAddRed
                                    width={iconSizeValue} 
                                    height={iconSizeValue}
                             
                                />
                            )}
                        </Pressable>
                    )}
                </View>
            )}

            {/* MEMORY BOARD */}
            {section?.isInMemoryBoard ? (
                canViewWorkflowMemoryBoard && (
                <Pressable
                   testID={workflows_test_ids.workflow_memory_board_preview(section?.work_order_workflow_id)}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.workflow_memory_board_preview(section?.work_order_workflow_id)}
                    onPressIn={() => isReadOnly ? onReadOnlyPress?.() : blueMemoryBoardHandler(section)}
                    hitSlop={styles.hitSlopEqptbtnStyle}
                   >

                    <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                    />
                </Pressable>
                )
            ) : (
                canCreateWorkflowMemoryBoard && (
                <Pressable
                     testID={workflows_test_ids.workflow_memory_board_add(section?.work_order_workflow_id)}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.workflow_memory_board_add(section?.work_order_workflow_id)}
                    onPressIn={() => isReadOnly ? onReadOnlyPress?.() : memoryBoardHandler(section)}
                    hitSlop={styles.hitSlopEqptbtnStyle}
                >
                    <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                    />
                </Pressable>
                )
            )}
        </View>
    );
};

export default EquipMemoryHeaderAction;

const styles = {
    headerSideActionsView: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent:'center',
        // paddingHorizontal: scale(4),
    },
     hitSlopEqptbtnStyle: {top: 10, bottom: 10, left: 5, right: 5}
};
