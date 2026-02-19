import React, { useCallback, useEffect, useState } from 'react';
import { View, Image, Pressable, Text, ActivityIndicator, Alert } from 'react-native';

// Icons
import EquipmentAddIcon from '../../../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../../../assets/Images/EquipAddRed.svg';
import BlueMemoryBoardIcon from '../../../../../../assets/Images/BlueMemoryBoard.svg';
import MemoryBoardIcon from '../../../../../../assets/Images/MemoryBoard.svg';
import ViewFormIconButton from '../../../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import { WorkFlowStyles } from '../../../../WorkFlowStyles';
import { ADDEQUIPMENT, CREATEEQUIPMENT, getRoundedHHMM, notesTagsTypes, Status } from '../../../../../../utils/constants';
import { getUserFromStorageAsync } from '../../../../../../services/LocalStorage';
import { SubNavigation } from '../../../../../../navigation/SubNavigation';
import { getCustomerEquipmentCount } from '../../../../../../services/EquipmentServices';
import { increaseIconSize } from '../../../../../../utils/Values';
import ViewFormIcon from '../../../../../../assets/Images/View_Form_Icon.svg';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../../../utils/Colors';
import { fetchAssignmentStatusFromdb, getStartedWorkflowByReferenceId, getStartedWorkflowsByWorkOrderId, setActiveWorkflow, statusChangeApi, updateStatusForWorkOrderAndAssignment } from '../../../../../../services/StatusChangeService';
import WorkFlowTimer from '../../../../WorkFlowUtils/WorkFlowTimerUtils/WorkFlowTimer';
import useWorkflowDataStore from '../../../../WorkflowStore/stores/WorkflowDataStore';
import useWorkflowUIStore from '../../../../WorkflowStore/stores/WorkflowUIStore';
import { generateUUID } from '../../../../../../services/uuidOperations';
import {upsertTimeSheet } from '../../../../../../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { UseAppContext } from '../../../../../AppContextLogin/LoginAppContext';
import useLabourStore from '../../../../../../components/TopDetailLabour/LabourStore';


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
    assignmentId
}) => {
    const isCompleted = workflowHeaderRouteParams?.jobStatus === Status.COMPLETED;
    const [createEqpenable, setCreateEqpenable] = useState(false);
    const { subscribedPackages } = UseAppContext();
    const iconSizeValue = increaseIconSize(22, iconSize);
    const assignmentStatus = useLabourStore(state => state.assignmentStatus);
    const setassignmentStatus = useLabourStore(state => state.setAssignmentStatus);


    const getAssignmentStatus = useCallback(async () => {
        try {
            const dbStatus = await fetchAssignmentStatusFromdb(sono);
            setassignmentStatus(dbStatus);
        } catch (error) {
            console.error("Error fetching assignment status:", error);
        }
    }, [sono, fetchAssignmentStatusFromdb]);


    

    const handleClick = useCallback(async (woWorkflowId) => {
      const  roundTime= getRoundedHHMM();
        
        const { workflowsById, updateWorkflow } = useWorkflowDataStore.getState();
        const setLabourStatus = useLabourStore.getState().setLabourStatus;
        const target = String(woWorkflowId);

        Object.keys(workflowsById).forEach((id) => {
            updateWorkflow(id, (wf) => ({
                ...wf,
                is_started_workflow: String(id) === target ? 1 : 0,
            }));
        });
        //need to call statusChangeApi with link

        const apiBody = {
            workorder_id: sono,
            laborstatus: assignmentStatus === 'STARTED' ? 'link' : 'STARTED',
            starttime: roundTime,
            stoptime: null,
            reference_id: woWorkflowId,
            reference_type: notesTagsTypes.work_order_work_flow,
            uuid: await generateUUID(),
            assignmentid: assignmentId || '',
        };
        const changeFun = await statusChangeApi(apiBody);
        if (changeFun?.timesheet) {
            setLabourStatus({ currentLabourStatus: 'Started' || '' });
            const res = await upsertTimeSheet(changeFun?.timesheet);
        }
         await updateStatusForWorkOrderAndAssignment(
            sono,
            changeFun?.workorderstatus,
            changeFun?.assignment_status,
            assignmentId
        );
    }, []);




    useEffect(() => {
        let mounted = true;
        getUserFromStorageAsync('create_equipment').then(val => {
            if (mounted) setCreateEqpenable(!!val);
        });
        getAssignmentStatus()
        getStartedWorkflowsByWorkOrderId(sono)
        return () => { mounted = false; };
    }, []);

    /* <=== EQUIP SECTION START ===================================>*/
    const workflowEquipCreateHandler = useCallback(async (item) => {
        const custEquipCount = await getCustomerEquipmentCount(workflowHeaderRouteParams?.custNo) ?? 0

        if (custEquipCount <= 0) {
            SubNavigation({
                to: CREATEEQUIPMENT,
                navigation: navigation,
                params: {
                    equipment_id: 0,
                    sono: workflowHeaderRouteParams?.sono,
                    jobStatus: workflowHeaderRouteParams?.jobStatus,
                    custNo: workflowHeaderRouteParams?.custNo,
                    customerName: workflowHeaderRouteParams?.customerName,
                    interfacenumber: workflowHeaderRouteParams?.interfacenumber,
                    customerDesc: workflowHeaderRouteParams?.customerDesc,
                    work_order_workflow_id:
                        item?.work_order_workflow_id,
                    workorder_step_id: 0,
                    type: 'Add',
                    pageName: 'workflows',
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
                sono: workflowHeaderRouteParams?.sono,
                jobStatus: workflowHeaderRouteParams?.jobStatus,
                custNo: workflowHeaderRouteParams?.custNo,
                customerName: workflowHeaderRouteParams?.customerName,
                work_order_workflow_id:
                    item?.work_order_workflow_id,
                workorder_step_id: 0,
                pageName: 'workflows',
                interfacenumber: workflowHeaderRouteParams?.interfacenumber,
                customerDesc: workflowHeaderRouteParams?.customerDesc,
                type: 'Add',
            },
        });
    }, [navigation, workflowHeaderRouteParams])


    /* <-------- EQUIP SECTION END -------------------------->*/
    const showTimer =
        subscribedPackages?.hasVisualTechLabor &&
        assignmentStatus !== 'SUSPENDED' &&
        section?.workflow_complete !== 1;



    return (
        <View
            pointerEvents={isCompleted ? Status.NONE : Status.AUTO}
            style={styles.headerSideActionsView}
        >
     {/* Timer BUTTON */}
           {showTimer && 
             <WorkFlowTimer
                woWorkflowId={section.work_order_workflow_id}
                TimerObj={!!section?.is_started_workflow ? "running" : "start"}
                handleClick={handleClick}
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
            />

            {/* EQUIPMENT ICONS */}
            {createEqpenable === true && (
                <View style={{ paddingRight: 10 }}>
                    {section?.Equipments?.length > 0 ? (
                        <Pressable
                            testID="WorkFlowEqptEdit"
                            onPressIn={() => addWorkflowEquipment(section)}
                            hitSlop={styles.hitSlopEqptbtnStyle}
                        >
                            <Image
                                source={require('../../../../../../assets/Images/EditEqptimg.png')}
                                style={{
                                    height: increaseIconSize(20, iconSize),
                                    width: increaseIconSize(20, iconSize),
                                    resizeMode: 'contain',
                                }}
                            />
                        </Pressable>
                    ) : (
                        <Pressable
                            testID="wflEqptCreation"
                            onPressIn={() => workflowEquipCreateHandler(section)}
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
                <Pressable
                    testID="mBoardBlue"
                    onPressIn={() => blueMemoryBoardHandler(section)}
                    hitSlop={styles.hitSlopEqptbtnStyle}
                >
                    <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                    />
                </Pressable>
            ) : (
                <Pressable
                    testID="mBoard"
                    onPressIn={() => memoryBoardHandler(section)}
                    hitSlop={styles.hitSlopEqptbtnStyle}
                >
                    <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                    />
                </Pressable>
            )}
        </View>
    );
};

export default EquipMemoryHeaderAction;

const styles = {
    headerSideActionsView: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent:'center'
    },
     hitSlopEqptbtnStyle: {top: 10, bottom: 10, left: 5, right: 5}
};
