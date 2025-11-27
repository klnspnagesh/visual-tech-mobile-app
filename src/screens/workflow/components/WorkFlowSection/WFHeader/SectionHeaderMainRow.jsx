import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../../utils/Colors';
import { FlexProps, IconNames, IconSizes, increaseIconSize } from '../../../../../utils/Values';
import EquipmentAddIcon from '../../../../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../../../../assets/Images/EquipAddRed.svg';
import BlueMemoryBoardIcon from '../../../../../assets/Images/BlueMemoryBoard.svg';
import MemoryBoardIcon from '../../../../../assets/Images/MemoryBoard.svg';
import { ADDEQUIPMENT, CREATEEQUIPMENT, Status, Varaitions } from '../../../../../utils/constants';
import { WorkFlowStyles } from '../../../WorkFlowStyles';
import { useFontSize } from '../../../../../components/FontSizeContext';
import { HandleModeChange } from '../../../../../utils/OrientationChange';
import MemoryBoardModalPreview from '../../../../memoryBoard/MemoryBoardModalPreview';
import { getCustomerEquipmentCount } from '../../../../../services/EquipmentServices';
import { SubNavigation } from '../../../../../navigation/SubNavigation';
import AddMemoryBoardNote from '../../../../memoryBoard/AddMemoryBoardNote';
import useWorkflowStore from '../../../WorkflowStore/stores/workflowStore';
import ViewFormIconButton from '../../../WorkFlowUtils/ViewFormModals/ViewFormModal';
import RequiredStepsExistModal from '../../../WorkFlowModals/RequiredStepsExistModal';
import { checkWorkflowCompletion, getWoFlowStepAndType } from '../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { checkStepRules } from '../../../CheckStepRules';
import { workflowCompelteUpdate } from '../../../../../services/WorkFlowService';
import { countByServiceOrderId, workflowCmpltStatus } from '../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { EventRegister } from 'react-native-event-listeners';

const SectionHeaderMainRow = ({
    section,
    analyzedData,
    sectionData,
    workflowHeaderRouteParams,
    createEqpenable,

    // handlers
    headerExpandHandler,
    completeStepLevel,
    navigation,
    sono,
}) => {
    const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [wfId, setWfId] = useState(null);
    const [getIsReqWWID, setIsReqWWID] = React.useState(null);
    const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
    const { fontSize, iconSize } = useFontSize();
    const orientation = HandleModeChange();
    const iconSizeValue = increaseIconSize(22, iconSize);
    /* <=== REQUIRED STEPS MODAL SECTION START ===================================>*/
    const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] = useState(false);
    const [requiredCountWorkflow, setRequiredCountWorkflow] = useState(null);
    const [workflowStepType, setWorkflowStepType] = useState([]);
    const [isAllRequiredStepsAreDone, setIsAllRequiredStepsAreDone] = useState(false);
    const [isAllNonRequiredStepsAreDone, setIsAllNonRequiredStepsAreDone] = useState(false);
    const [allStepsChecked, setAllStepsChecked] = useState(false);
    const fetchIncompleteWorkflowsSteps = useWorkflowStore(state => state.fetchIncompleteWorkflowsSteps);
    const fetchNonCompletedWorkflows = useWorkflowStore(state => state.fetchNonCompletedWorkflows);
    const fetchWorkflows = useWorkflowStore(state => state.fetchWorkflows);

    const viewRemainingOpenSteps = useCallback(
        async (val, id, type, val2) => {
            type !== 'children';

            try {
                if (type === 'single') {
                    fetchIncompleteWorkflowsSteps(
                        sono,
                        id,
                        false,
                        val2 ?? true,
                    );
                } else if (type === 'all') {
                    workflows.map(workflow =>
                        fetchIncompleteWorkflowsSteps(
                            sono,
                            workflow.work_order_workflow_id,
                            false,
                            val,
                        ),
                    );
                } else if (type === 'header') {
                    if (val2 === 'all') {
                        await getWoResponse();
                    } else if (val2 === 'open') {
                        fetchNonCompletedWorkflows(sono, false, false);
                    } else if (val2 === 'required') {
                        fetchNonCompletedWorkflows(sono, false, true);
                    } else {
                        console.warn('Unknown val2 mode:', val2);
                    }
                } else {
                    console.warn('No matching workflow found for ID:', id);
                }
                //  if (updateWorkflows != null) {
                //    setworkflows(updateWorkflows || []);
                //  }
            } catch (error) {
                console.error('Error in viewRemainingOpenSteps:', error);
            } finally {
                setAllStepsChecked(false);
                setIsReqWWID(null);
                setRequiredStepExistModalVisible(false);
                setRequiredCountWorkflow(null);
                // setInitialLoading(false);
            }
        },
        [],
    );

  const getWoResponse = async () => {
    try {
      const ifExist = await countByServiceOrderId(sono);
      if (ifExist > 0) {
        await fetchWorkflows(sono);
      }
    } catch (error) {
        console.error('❌ getWoResponse error:', error);
    }
  };

    useEffect(() => {
        const showInst = EventRegister.addEventListener('SHOW_STEP_MODE', mode => {
            if (mode === 'open') {
                viewRemainingOpenSteps(false, 0, 'header', 'required');
            } else if (mode === 'all') {
                viewRemainingOpenSteps(true, 0, 'header', 'open');
            } else if (mode === 'required') {
                viewRemainingOpenSteps(true, 0, 'header', 'all');
            }
        });

        return () => {
            EventRegister.removeEventListener(showInst);
        };
    }, [viewRemainingOpenSteps]);

    const handleOpenRequiredStepsModal = useCallback(async (workflowItem) => {
        try {
            const stepsById = useWorkflowStore.getState().stepsById;
            const stepsByWorkflowId = useWorkflowStore.getState().stepsByWorkflowId;
            if (workflowHeaderRouteParams?.jobStatus === Status.COMPLETED) return;

            const { workflow_complete, work_order_workflow_id } = workflowItem;
            const isIncomplete = workflow_complete === 0 || workflow_complete === null;


            if (!isIncomplete) {
                return completeworkflowLevel(
                    work_order_workflow_id,
                    workflow_complete === 1 ? 0 : 1
                );
            }

            // const isIncomplete =  !(await getWoFlowResponseFlag(
            //                         it?.work_order_workflow_id,
            //                       ))
            setRequiredStepExistModalVisible(true);
            setWorkflowsCounts(work_order_workflow_id);
            setIsReqWWID(work_order_workflow_id);
            const allRequiredDone = areAllRequiredStepsCompleted(
                work_order_workflow_id,
                stepsById,
                stepsByWorkflowId,
            );

            const allNonRequiredDone = areAllNonRequiredStepsCompleted(
                work_order_workflow_id,
                stepsById,
                stepsByWorkflowId
            );

            setIsAllRequiredStepsAreDone(allRequiredDone);
            setIsAllNonRequiredStepsAreDone(allNonRequiredDone);


            const wfStepData = await getWoFlowStepAndType(sono, work_order_workflow_id);

            const requiredIncomplete = await setWorkflowsCounts(wfStepData);

            if (!requiredIncomplete?.length) {
                await completeworkflowLevel(
                    work_order_workflow_id,
                    workflow_complete === 1 ? 0 : 1
                );
            }
        } catch (error) {
            console.error('❌ handleOpenRequiredStepsModal error:', error);
        }
    }, []);

    async function setWorkflowsCounts(wfStepData) {
        if (!Array.isArray(wfStepData) || wfStepData.length === 0) {
            setRequiredCountWorkflow(0);
            setWorkflowStepType([]);
            return;
        }

        const requiredIncomplete = wfStepData.filter(
            item => item.step_required && (!item.step_complete || item.step_complete === 0)
        );

        const requiredCount = requiredIncomplete.length;
        setRequiredCountWorkflow(requiredCount);
        if (requiredCount === 0) {
            const nonRequiredSteps = wfStepData.filter(item => !item.step_required && (item.step_complete !== 1));
            setWorkflowStepType(nonRequiredSteps);
            return nonRequiredSteps
        } else {
            setWorkflowStepType(requiredIncomplete);
            return requiredIncomplete
        }
    }

    const completeworkflowLevel = async (WoWfId, type) => {
        const updateWorkflow = useWorkflowStore.getState().updateWorkflow;

        updateWorkflow(WoWfId, { workflow_complete: type });

        if (internetConnection) {
            workflowCompelteUpdate(WoWfId, type);
            await workflowCmpltStatus(WoWfId, type);
        } else {
            await workflowCmpltStatus(WoWfId, type);
        }
    };

    const areAllNonRequiredStepsCompleted = (
        workflowId,
        stepsById,
        stepsByWorkflowId
    ) => {
        if (!stepsByWorkflowId?.[workflowId]) return false;

        const checkStepRecursively = (stepId) => {
            const step = stepsById?.[stepId];
            if (!step) return true;

            const isStepValid =
                !step.step_required ? step.step_complete === 1 : true;

            const areChildrenValid =
                step.childrenIds?.length > 0
                    ? step.childrenIds.every(checkStepRecursively)
                    : true;

            return isStepValid && areChildrenValid;
        };

        return stepsByWorkflowId[workflowId].every(checkStepRecursively);
    };


    const areAllRequiredStepsCompleted = (
        workflowId,
        stepsById,
        stepsByWorkflowId
    ) => {
        if (!stepsByWorkflowId?.[workflowId]) return false;

        const checkStepRecursively = (stepId) => {
            const step = stepsById?.[stepId];
            if (!step) return true;

            const isStepValid =
                !step.step_required ||
                checkStepRules({ item: step });

            const areChildrenValid =
                step.childrenIds?.length > 0
                    ? step.childrenIds.every(checkStepRecursively)
                    : true;

            return isStepValid && areChildrenValid;
        };

        return stepsByWorkflowId[workflowId].every(checkStepRecursively);
    };

    const resetReqStepModal = () => {
        setRequiredStepExistModalVisible(false);
        setIsAllRequiredStepsAreDone(false);
        setIsAllNonRequiredStepsAreDone(false);
        setIsReqWWID(null);
        setRequiredCountWorkflow(null);
        setAllStepsChecked(false);
        setWorkflowStepType([]);
    };

    const updateForcedSteps = (stepIds, WoWfSpId, updateStep) => {
        for (const id of stepIds) {
            const step = useWorkflowStore.getState().stepsById[id];
            if (!step) continue;

            const isTargetStep = WoWfSpId
                ? MathTruncHandler(step.workorder_step_id) === MathTruncHandler(WoWfSpId)
                : true;

            if (!isTargetStep) continue;

            const newStepComplete = isForceStepValid(step) ? 1 : step.step_complete;

            if (newStepComplete !== step.step_complete) {
                completeNonRequiredwoStep(step, false);
                updateStep(id, { step_complete: newStepComplete });
            }
        }
    };

    const forciblyCompletes = useCallback(async (key) => {
        try {
            const stepsById = useWorkflowStore.getState().stepsById;
            const stepsByWorkflowId = useWorkflowStore.getState().stepsByWorkflowId;
            const updateWorkflow = useWorkflowStore.getState().updateWorkflow;
            const updateStep = useWorkflowStore.getState().updateStep;
            const WoWfId = typeof key === "object"
                ? key.work_order_workflow_id
                : key;

            const WoWfSpId = typeof key === "object"
                ? key.workorder_step_id
                : null;

            const stepIds = stepsByWorkflowId[WoWfId];
            if (!stepIds) return;

            // 1️⃣ Update required forced steps
            updateForcedSteps(stepIds, WoWfSpId, updateStep);

            // 2️⃣ Collect updated steps
            const updatedSteps = stepIds.map(id => stepsById[id]);

            // 3️⃣ Evaluate workflow status
            const forwardStatus = areAllStepsCompleted(updatedSteps);

            const rqrdIncmpUpdt = await checkWorkflowCompletion(
                sono,
                WoWfId,
                forwardStatus
            );

            const workflowCompleteValue = rqrdIncmpUpdt?.workflowComplete ?? 0;

            // 4️⃣ Persist workflow status
            updateWorkflow(WoWfId, {
                workflow_complete: workflowCompleteValue
            });

            await workflowCmpltStatus(WoWfId, workflowCompleteValue);

            // 5️⃣ Local UI flags (unchanged)
            setIsforciblyCompletesPrevious(prev => ({ ...prev, [key]: true }));
            setIsAllRequiredStepsAreDone(false);
            setIsAllNonRequiredStepsAreDone(false);
            setRequiredStepExistModalVisible(false);

        } catch (error) {
            console.error("Error in forciblyCompletes:", error);
        }
    }, []);


    /* <=== MEMORYBOARD SECTION START ===================================>*/
    const memoryBoardHandler = useCallback((section) => {
        setAddMemoryBoardModalVisible(true);
        setWfId(section?.work_order_workflow_id);
    }, []);
    const savePushInMemoryBoard = useCallback(workflowIdToUpdate => {
        const { updateWorkflowByIdArray } = useWorkflowStore.getState();
        updateWorkflowByIdArray(workflowIdToUpdate, "isInMemoryBoard", () =>
            true
        );
    }, [])

    const blueMemoryBoardHandler = useCallback((section) => {
        setMemoryBoardPreview(prev => !prev);
        setSelectedItem({ ...section, type: 'WORKFLOW' });
    }, []);

    const removeInMemoryBoard = useCallback((workflowIdToUpdate) => {
        const { updateWorkflowByIdArray } = useWorkflowStore.getState();

        updateWorkflowByIdArray(workflowIdToUpdate, "isInMemoryBoard", () =>
            false
        );
    }, [])

    /* <-------- MEMORYBOARD SECTION END -------------------------->*/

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

    return (
        <View>
            <TouchableOpacity
                testID="woFlow"
                onPress={() => headerExpandHandler(section?.work_order_workflow_id)}
            >
                <View style={WorkFlowStyles.wfnameStyle}>
                    <View style={{ flexDirection: 'row' }}>

                        {/* LEFT ► CHECKMARK */}
                        <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                            <TouchableOpacity
                                onPress={() => handleOpenRequiredStepsModal(section)}
                                activeOpacity={0.8}
                            >
                                <View style={WorkFlowStyles.checkmarkView}>
                                    {section?.workflow_complete ? (
                                        <Icon
                                            name={IconNames.CHECKMARK}
                                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                                            style={WorkFlowStyles.checkMark}
                                        />
                                    ) : (
                                        <Icon
                                            name={IconNames.STOP}
                                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                                            color={Colors.white}
                                            style={WorkFlowStyles.checkMark}
                                        />
                                    )}
                                </View>
                            </TouchableOpacity>
                        </View>

                        {/* MID ► WORKFLOW NAME + COUNTER */}
                        <View
                            style={[
                                {
                                    width:
                                        orientation === 'LANDSCAPE'
                                            ? '75%'
                                            : '80%',
                                    flexDirection: 'row',
                                    flexWrap: 'wrap',
                                    alignItems: 'flex-end',
                                }
                            ]}
                        >
                            <Text
                                style={[
                                    WorkFlowStyles.workflownameView(fontSize),
                                    { flexShrink: 1, marginRight: 4 },
                                ]}
                            >
                                {section?.workflow_name} :
                                <Text style={{ color: Colors.gray10, fontSize: 12 }}>
                                    {` (${analyzedData?.completedStepsCount || 0}/${sectionData?.length})`}
                                </Text>
                            </Text>
                        </View>
                    </View>

                    {/* RIGHT ACTIONS: VIEW FORM | EQUIPMENT BUTTON | MEMORY BOARD */}
                    <View
                        pointerEvents={
                            workflowHeaderRouteParams?.jobStatus === Status.COMPLETED
                                ? Status.NONE
                                : Status.AUTO
                        }
                        style={{ marginTop: 2, flexDirection: 'row', alignItems: 'center', right: 9 }}
                    >
                        <ViewFormIconButton
                            formItem={section}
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
                                    <TouchableOpacity
                                        testID="WorkFlowEqptEdit"
                                        onPress={() => addWorkflowEquipment(section)}
                                    >
                                        <Image
                                            source={require('../../../../../assets/Images/EditEqptimg.png')}
                                            style={WorkFlowStyles.usericon(iconSize)}
                                        />
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity
                                        testID="wflEqptCreation"
                                        onPress={() => workflowEquipCreateHandler(section)}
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
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}

                        {/* MEMORY BOARD ICONS */}
                        {section?.isInMemoryBoard ? (
                            <TouchableOpacity
                                testID="mBoardBlue"
                                onPress={() => blueMemoryBoardHandler(section)}
                            >
                                <BlueMemoryBoardIcon
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                testID="mBoard"
                                onPress={() => memoryBoardHandler(section)}
                            >
                                <MemoryBoardIcon
                                    width={iconSizeValue}
                                    height={iconSizeValue}
                                    style={WorkFlowStyles.usericon(iconSize)}
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </TouchableOpacity>

            {MemoryBoardPreview && (
                <MemoryBoardModalPreview
                    ModalVisible={() => setMemoryBoardPreview(false)}
                    handleModal={MemoryBoardPreview}
                    navigation={navigation}
                    preview={selectedItem}
                    workflowpreview={true}
                    removeInMemoryBoard={removeInMemoryBoard}
                    mBoardProps={{
                        sono: workflowHeaderRouteParams.sono,
                        custNo: workflowHeaderRouteParams?.custNo,
                        customerName: workflowHeaderRouteParams.customerName,
                    }}
                    setIsInMemoryBoardState={removeInMemoryBoard}
                />
            )}

            {AddMemoryBoardModalVisible && (
                <AddMemoryBoardNote
                    ModalVisible={() => setAddMemoryBoardModalVisible(false)}
                    handleModal={AddMemoryBoardModalVisible}
                    mBoardProps={{
                        sono: workflowHeaderRouteParams.sono,
                        workflowId: wfId,
                        custNo: workflowHeaderRouteParams?.custNo,
                        customerName: workflowHeaderRouteParams?.customerName,
                        customerDesc: workflowHeaderRouteParams?.woObject?.description,
                    }}
                    workflow={true}
                    savePushInMemoryBoard={savePushInMemoryBoard}
                />
            )}

      {RequiredStepExistModalVisible &&
        requiredCountWorkflow !== null &&
        Array.isArray(workflowStepType) &&
        workflowStepType.length > 0 && (
          <RequiredStepsExistModal
            onClose={resetReqStepModal}
            onVisible={RequiredStepExistModalVisible}
            viewRemaingOpenStepsFun={viewRemainingOpenSteps}
            forciblyCompletes={forciblyCompletes}
            isAllRequiredStepsAreDone={isAllRequiredStepsAreDone}
            isAllNonRequiredStepsAreDone={isAllNonRequiredStepsAreDone}
            getIsReqWWID={getIsReqWWID}
            requiredCountWorkflow={requiredCountWorkflow}
            allStepsChecked={allStepsChecked}
            workflowStepType={workflowStepType}
          />
      )}
        </View>
    )
};

export default React.memo(SectionHeaderMainRow);