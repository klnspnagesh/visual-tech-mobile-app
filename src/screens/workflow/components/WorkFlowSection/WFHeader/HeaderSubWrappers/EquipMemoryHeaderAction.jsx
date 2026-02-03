import React, { useCallback, useEffect, useState } from 'react';
import { View, Image, Pressable, Text, ActivityIndicator, Alert } from 'react-native';

// Icons
import EquipmentAddIcon from '../../../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../../../assets/Images/EquipAddRed.svg';
import BlueMemoryBoardIcon from '../../../../../../assets/Images/BlueMemoryBoard.svg';
import MemoryBoardIcon from '../../../../../../assets/Images/MemoryBoard.svg';
import ViewFormIconButton from '../../../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import { WorkFlowStyles } from '../../../../WorkFlowStyles';
import { ADDEQUIPMENT, CREATEEQUIPMENT, notesTagsTypes, Status } from '../../../../../../utils/constants';
import { getUserFromStorageAsync } from '../../../../../../services/LocalStorage';
import { SubNavigation } from '../../../../../../navigation/SubNavigation';
import { getCustomerEquipmentCount } from '../../../../../../services/EquipmentServices';
import { increaseIconSize } from '../../../../../../utils/Values';
import ViewFormIcon from '../../../../../../assets/Images/View_Form_Icon.svg';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../../../utils/Colors';
import { fetchAssignmentStatusFromdb, getStartedWorkflowByReferenceId, getStartedWorkflowsByWorkOrderId, setActiveWorkflow, statusChangeApi } from '../../../../../../services/StatusChangeService';
import WorkFlowTimer from '../../../../WorkFlowUtils/WorkFlowTimerUtils/WorkFlowTimer';
import useWorkflowDataStore from '../../../../WorkflowStore/stores/WorkflowDataStore';
import useWorkflowUIStore from '../../../../WorkflowStore/stores/WorkflowUIStore';
import { generateUUID } from '../../../../../../services/uuidOperations';
import {upsertTimeSheet } from '../../../../../../sqlDatabase/LocalDbComponents/localdbTimeSheet';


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
}) => {
    const workflows = useWorkflowDataStore(state => state.workflows);

    const isCompleted = workflowHeaderRouteParams?.jobStatus === Status.COMPLETED;
    const [createEqpenable, setCreateEqpenable] = useState(false);
    const iconSizeValue = increaseIconSize(22, iconSize);
    const [showLoader, setShowLoader] = useState(false);
    const workFlowTimers = useWorkflowUIStore(state => state.workFlowTimers);
    const assignmentStatus = useWorkflowUIStore(state => state.assignmentStatus);
    const setassignmentStatus = useWorkflowUIStore(state => state.setAssignmentStatus);
    const setworkFlowTimers = useWorkflowUIStore(state => state.setWorkFlowTimers);
    const [activeWorkflowId, setActiveWorkflowId] = useState(null);// running timer
    const [loadingWorkflowId, setLoadingWorkflowId] = useState(null);
    const [spinnerWorkflowId, setSpinnerWorkflowId] = useState(null); // workflow showing spinner
     const [selectedTimerObj, setselectedTimerObj] = useState({}); 

  const now = new Date();
    const getRoundedHHMM = (date) => {
        let hours = date.getHours();
        let minutes = date.getMinutes();

        // Round minutes to nearest 5 (rounded up)
        let rounded = Math.ceil(minutes / 5) * 5;

        // If rounded hits 60 → reset to 0 and increase hour
        if (rounded === 60) {
            rounded = 0;
            hours = (hours + 1) % 24;
        }

        const hh = String(hours).padStart(2, "0");
        const mm = String(rounded).padStart(2, "0");

        return `${hh}${mm}`;
    };
  const  roundTime= getRoundedHHMM(now);


    const getAssignmentStatus = useCallback(async () => {
        try {
            const dbStatus = await fetchAssignmentStatusFromdb(sono);
            setassignmentStatus(dbStatus);
        } catch (error) {
            console.error("Error fetching assignment status:", error);
        }
    }, [sono, fetchAssignmentStatusFromdb]);


    
    const createWorkflowTimer = async (workflows) => {
        const workflowTimer = {};
        const startedWorkflowId = await getStartedWorkflowsByWorkOrderId(sono)
        workflows?.forEach(item => {
            const id = item?.work_order_workflow_id;
            workflowTimer[id] = {
                state: startedWorkflowId == id ? "running" : "start",
                id: id,
                startTime: null,
                endTime: null
            };
        });
        setworkFlowTimers(workflowTimer)
    };



    const handleClick = useCallback(async (woWorkflowId) => {
        const updated = {};
        const prevRunningKey = Object.keys(workFlowTimers).find(
            key => workFlowTimers[key]?.state === "running"
        );
        for (const key in workFlowTimers) {
            const item = workFlowTimers[key];

            if (item.id === woWorkflowId) {
                updated[key] = {
                    ...item,
                    state: "running",
                    startTime: roundTime,
                    endTime: null,
                };
            }
            else if (key === prevRunningKey) {
                updated[key] = {
                    ...item,
                    state: "start",
                    endTime: roundTime,
                };
            }
            else {
                updated[key] = item;
            }
        }
        setworkFlowTimers(updated);
        //need to call statusChangeApi with link

        const apiBody = {
            workorder_id: sono,
            laborstatus: 'LINK',
            starttime: roundTime,
            stoptime: '0000',
            reference_id: woWorkflowId,
            reference_type: notesTagsTypes.work_order_work_flow,
            uuid: await generateUUID(),
        };
        const changeFun = await statusChangeApi(apiBody);
        const res = await upsertTimeSheet(changeFun?.timesheet);
    }, [roundTime, workFlowTimers,]);




    useEffect(() => {
        let mounted = true;
        getUserFromStorageAsync('create_equipment').then(val => {
            if (mounted) setCreateEqpenable(!!val);
        });
        getAssignmentStatus()
        createWorkflowTimer(workflows)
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



    // const getAssignmentStatus = useCallback(async () => {
    //     try {
    //         const dbStatus = await fetchAssignmentStatusFromdb(sono);
    //         console.log(dbStatus, "uiStatusuiStatusuiStatus");
    //         setassignmentStatus(dbStatus);
    //     } catch (error) {
    //         console.log("Error fetching assignment status:", error);
    //     }
    // }, [sono]);

    // //Timer code
    // useEffect(() => {
    //     getAssignmentStatus()
    //     createWorkflowTimer(workflows)
    // }, [workflows?.length]);

    // const createWorkflowTimer = (workflows) => {
    //     console.log(workflows, 'workflowList')
    //     const workflowTimer = {};

    //     workflows?.forEach(item => {
    //         const id = item?.work_order_workflow_id;
    //         console.log(id, 'allIds')
    //         workflowTimer[id] = {
    //             state: "start",
    //             id: id,
    //             startTime: null,
    //             endTime: null
    //         };
    //     });
    //     console.log(workflowTimer, 'workflowTimerworkflowTimer')
    //     setworkFlowTimers(workflowTimer)
    // };



// const handleClick = (woWorkflowId) => {

//     // 🔵 1. LOG BEFORE UPDATE
//     console.log("📌 BEFORE CLICK:", JSON.stringify(workFlowTimers, null, 2));

//     setworkFlowTimers(prev => {
//         const updated = {};

//         const prevRunningKey = Object.keys(prev).find(
//             key => prev[key]?.state === "running"
//         );

//         for (const key in prev) {
//             const item = prev[key];

//             if (item.id === woWorkflowId) {
//                 updated[key] = {
//                     ...item,
//                     state: "running",
//                     startTime: roundTime,
//                     endTime: null,
//                 };
//             } 
//             else if (key === prevRunningKey) {
//                 updated[key] = {
//                     ...item,
//                     state: "pause",
//                     endTime: roundTime,
//                 };
//             } 
//             else {
//                 updated[key] = item;
//             }
//         }

//         // 🔴 2. LOG AFTER UPDATE
//         console.log("📌 AFTER CLICK:", JSON.stringify(updated, null, 2));

//         return updated;
//     });
// };












    // play and pause functions

const handlePlay = async (workflowId) => {
    try {
        // Start spinner on clicked workflow
        setSpinnerWorkflowId(workflowId);

        // If another workflow is running → pause it first
        if (activeWorkflowId && activeWorkflowId !== workflowId) {
            await statusChangeApi({
                workorder_id: sono,
                laborstatus: "PAUSE",
                starttime: roundTime,
                reference_id: activeWorkflowId,
                reference_type: "101",
                uuid: "b7a1c9e2-4f3ea9e44",
            });
        }

        // Start this workflow
        await statusChangeApi({
            workorder_id: sono,
            laborstatus: "RUNNING",
            starttime: roundTime,
            reference_id: workflowId,
            reference_type: "101",
            uuid: "b7a1c9e2-4f3ea9e44",
        });

        // Set new active workflow
        setActiveWorkflowId(workflowId);

        // IMPORTANT: Spinner stays on (DO NOT remove here)

    } catch (err) {
        setSpinnerWorkflowId(null);
    }
};


const handlePause = async (workflowId) => {
    try {
        setSpinnerWorkflowId(workflowId);

        await statusChangeApi({
            workorder_id: sono,
            laborstatus: "PAUSE",
            starttime: roundTime,
            reference_id: workflowId,
            reference_type: "101",
            uuid: "b7a1c9e2-4f3ea9e44",
        });

        // Stop active workflow
        setActiveWorkflowId(null);

        // Stop spinner now
        setSpinnerWorkflowId(null);

    } catch (err) {
    }
};






    return (
        <View
            pointerEvents={isCompleted ? Status.NONE : Status.AUTO}
            style={styles.headerSideActionsView}
        >
     {/* Timer BUTTON */}
            {assignmentStatus == 'STARTED' && <WorkFlowTimer
                woWorkflowId={section.work_order_workflow_id}
                TimerObj={workFlowTimers[section.work_order_workflow_id]?.state}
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
                                style={WorkFlowStyles.usericon(iconSize)}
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
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            ) : (
                                <EquipAddRed
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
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
                        style={WorkFlowStyles.usericon(iconSize)}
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
    },
     hitSlopEqptbtnStyle: {top: 10, bottom: 10, left: 5, right: 5}
};
