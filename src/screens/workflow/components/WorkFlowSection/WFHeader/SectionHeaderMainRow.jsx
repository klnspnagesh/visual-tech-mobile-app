import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Platform, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../../utils/Colors';
import {theme, useThemeColors} from '../../../../../theme';
import { IconNames } from '../../../../../utils/Values';
import {  ContentTypes,Status, } from '../../../../../utils/constants';
import { WorkFlowStyles } from '../../../WorkFlowStyles';
import { useFontSize } from '../../../../../components/FontSizeContext';
import { HandleModeChange } from '../../../../../utils/OrientationChange';
import MemoryBoardModalPreview from '../../../../memoryBoard/MemoryBoardModalPreview';
import AddMemoryBoardNote from '../../../../memoryBoard/AddMemoryBoardNote';
import RequiredStepsExistModal from '../../../WorkFlowModals/RequiredStepsExistModal';
import GenericActionModal from '../../../WorkFlowModals/GenericActionModal';
import { checkStepRules } from '../../../CheckStepRules';
import { countByServiceOrderId } from '../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { getWoFlowStepAndType } from '../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { EventRegister } from 'react-native-event-listeners';
import { completeworkflowLevel, autoStartNextWorkflow } from '../../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../../WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from '../../../WorkflowStore/stores/WorkflowAsyncStore';
import EquipMemoryHeaderAction from './HeaderSubWrappers/EquipMemoryHeaderAction';
import useLabourStore from '../../../../../components/TopDetailLabour/LabourStore';
import { workflows_test_ids } from '../../../../../utils/AutomationTestId';
import MoleculeIcon from '../../../../../assets/Images/Molecule.svg';
import { aiWorkflowName } from '../../../../../components/AiTroubleshoot/AiWorkflowMark';

// The AI mark, sized to the small count text it follows.
const AI_BADGE_SIZE = 14;

// A workflow the AI assistant generated: its label starts "AI:". It borrows a
// template, so its own name is the label, shown after the AI mark. The same
// rule as Add Workflow's lists (AiWorkflowMark).
const aiSectionName = section => aiWorkflowName(section?.work_order_label);
import { handleTimerClickEvent } from '../../../WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils';
import { ModalActions } from '../../../WorkFlowModals/ModalStrings';
import { getFeatureFlags } from '../../../../login/pinStore';
import { MathTruncHandler } from '../../../../../components/MathTruncHandler';
import { getRolePermission } from '../../../../../utils/rolePermissions';
import { workflowPermission } from '../../../WorkflowParent';
import { useWalkthroughTarget } from '../../../../../components/organisms/walkthrough/walkthroughRegistry';
import { WORKFLOWS_TOUR_ID } from '../../../WorkFlowWalkthrough';

const SectionHeaderMainRow = ({
    section,
    workflowHeaderRouteParams,
    // handlers
    headerExpandHandler,
    completeStepLevel,
    navigation,
    sono,
    assignmentId,
    isScrollingRef,
    pressTimeoutRef,
    isReadOnly,
    onReadOnlyPress,
}) => {
    const aiName = aiSectionName(section);
    const isAiWorkflow = aiName != null;
    const displayWorkflowName = isAiWorkflow ? aiName : section?.workflow_name;
    const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [wfId, setWfId] = useState(null);
    const [getIsReqWWID, setIsReqWWID] = React.useState(null);
    const [restartModalVisible, setRestartModalVisible] = useState(false);
    const [workflowToRestart, setWorkflowToRestart] = useState(null);
    const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
    const { fontSize, iconSize } = useFontSize();
    const orientation = HandleModeChange();
    const canViewWorkflowAction = getRolePermission('workOrders.details.workflowActions.view');
    const canStartWorkflowAction = getRolePermission('workOrders.details.workflowActions.start');
    const canCompleteWorkflowAction = getRolePermission('workOrders.details.workflowActions.complete');
    const canReopenWorkflow = getRolePermission(workflowPermission('reopen'));
    const canViewRequiredSteps = getRolePermission(workflowPermission('requiredSteps.view'));
    const canConfirmRequiredSteps = getRolePermission(workflowPermission('requiredSteps.confirm'));
    const canViewWorkflowMemoryBoard = getRolePermission(workflowPermission('memoryBoard.view'));
    const canCreateWorkflowMemoryBoard = getRolePermission(workflowPermission('memoryBoard.create'));
    const completeTourRef = useWalkthroughTarget(WORKFLOWS_TOUR_ID, 'complete');
    /* <=== REQUIRED STEPS MODAL SECTION START ===================================>*/
    const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] = useState(false);
    const [requiredCountWorkflow, setRequiredCountWorkflow] = useState(null);
    const [workflowStepType, setWorkflowStepType] = useState([]);
    const [isAllRequiredStepsAreDone, setIsAllRequiredStepsAreDone] = useState(false);
    const [isAllNonRequiredStepsAreDone, setIsAllNonRequiredStepsAreDone] = useState(false);
    const [allStepsChecked, setAllStepsChecked] = useState(false);
    const themeColors = useThemeColors();
    const fetchIncompleteWorkflowsSteps = useWorkflowAsyncStore(state => state.fetchIncompleteWorkflowsSteps);
    const loadIncompleteWorkflowSteps = useWorkflowAsyncStore(state => state.loadIncompleteWorkflowSteps);
    const fetchNonCompletedWorkflows = useWorkflowAsyncStore(state => state.fetchNonCompletedWorkflows);
    const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);
    const stepsById = useWorkflowDataStore(state => state.stepsById);
    const stepsByWorkflowId = useWorkflowDataStore(state => state.stepsByWorkflowId);
    const statusData = useLabourStore(state => state.statusData);
    
    
    const { analyzedData, pendingFormSteps } = useMemo(() => {
        const tree = stepsByWorkflowId?.[section?.work_order_workflow_id] || [];
        if (!tree || tree.length === 0) {
            return {
                analyzedData: { completedStepsCount: 0, overallStepsCount: 0, viewFormRequired: false, equipRequired: false },
                pendingFormSteps: [],
            };
        }

        let completedCount = 0;
        let overallStepsCount = 0;
        let needsForm = false;
        let needsEquip = false;
        const pendingForms = [];

        const traverse = (node) => {
            const step = stepsById[node.id];
            if (!step) return;
            if (step.step_complete === 1) {
                completedCount++;
            }
            overallStepsCount++;
            const isForm = step.type === ContentTypes.COMPLETEFORM;
            const isEquip = step.type === ContentTypes.CREATEEQUIPMENT;
            if (isForm) {
            const isRequiredAndIncomplete = step.step_required && step?.step_complete != 1;
                if (isRequiredAndIncomplete) {
                    needsForm = true;
                }
                pendingForms.push({
                    id: String(step.workorder_step_id || node.id),
                    label: step.name || 'Untitled Form',
                    step,
                    step_required: true,
                });
            }

            if (isEquip ) {
            const isRequiredAndIncomplete = step.step_required && !checkStepRules({ item: step, autoCheck: true });
                if(isRequiredAndIncomplete){
                needsEquip = true;
                }
            }

            node.children?.forEach(traverse);
        };

        tree.forEach(traverse);

        return {
            analyzedData: {
                completedStepsCount: completedCount,
                overallStepsCount: overallStepsCount,
                viewFormRequired: needsForm,
                equipRequired: needsEquip,
            },
            pendingFormSteps: pendingForms,
        };
    }, [stepsById, checkStepRules, section?.Equipments]);

    const getWoResponse = useCallback(async () => {
        try {
            const ifExist = await countByServiceOrderId(sono);
            if (ifExist > 0) {
                await fetchWorkflows(sono, assignmentId);
            }
        } catch (error) {
            console.error('❌ getWoResponse error:', error);
        }
    }, [sono, assignmentId, fetchWorkflows]);

    const viewRemainingOpenSteps = useCallback(
        async (val, id, type, val2) => {
            type !== 'children';

            try {
                if (type === 'single') {
                    if (!canViewRequiredSteps) return;
                    // Scoped merge — does NOT wipe other workflows out of the store
                    // the way fetchIncompleteWorkflowsSteps's setWorkflows() replace did.
                    loadIncompleteWorkflowSteps(
                        sono,
                        id,
                        false,
                        val2 ?? true,
                        assignmentId
                    );
                } else if (type === 'all') {
                    workflows.map(workflow =>
                        fetchIncompleteWorkflowsSteps(
                            sono,
                            workflow.work_order_workflow_id,
                            false,
                            val,
                            assignmentId
                        ),
                    );
                } else if (type === 'header') {
                    if (val2 === 'all') {
                        await getWoResponse();
                    } else if (val2 === 'open') {
                        fetchNonCompletedWorkflows(sono, false, false, assignmentId);
                    } else if (val2 === 'required') {
                        fetchNonCompletedWorkflows(sono, false, true, assignmentId);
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
        [sono, assignmentId, loadIncompleteWorkflowSteps, fetchIncompleteWorkflowsSteps, fetchNonCompletedWorkflows, getWoResponse, canViewRequiredSteps],
    );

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
            const subscribedPackage = await getFeatureFlags();
            const stepsById = useWorkflowDataStore.getState().stepsById;
            const stepsByWorkflowId = useWorkflowDataStore.getState().stepsByWorkflowId;
            if (statusData?.complete_status == 1) return;

            const { workflow_complete, work_order_workflow_id, is_started_workflow, is_child_workflow } = workflowItem;
            const isIncomplete = workflow_complete === 0 || workflow_complete === null;

            if (!isIncomplete) {
            if (!canReopenWorkflow) return;
            if (subscribedPackage?.hasVisualTechLabor) {
                setWorkflowToRestart(workflowItem);
                setRestartModalVisible(true);
                return;

            } else {
                return completeworkflowLevel(
                    work_order_workflow_id,
                    0,
                    sono,
                    assignmentId
                );
            }

        } else if (isIncomplete && is_started_workflow !== 1) {
            if (canStartWorkflowAction && !is_child_workflow) {
            handleTimerClickEvent({
                workflowId: work_order_workflow_id,
                sono,
                assignmentId,
            });
            }
            }

            if (!canViewRequiredSteps) return;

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

            const visibleStepData = await getWoFlowStepAndType(sono, work_order_workflow_id);

            const requiredIncomplete = await setWorkflowsCounts(visibleStepData);

            if (!requiredIncomplete?.length && canCompleteWorkflowAction) {
                const newCompletionStatus = workflow_complete === 1 ? 0 : 1;
                await completeworkflowLevel(
                    work_order_workflow_id,
                    newCompletionStatus,
                    sono,
                    assignmentId
                );
                if (newCompletionStatus === 1) {
                await autoStartNextWorkflow(work_order_workflow_id, sono, assignmentId);
                }
            }
        } catch (error) {
            console.error('❌ handleOpenRequiredStepsModal error:', error);
        }
    }, [sono, assignmentId, canReopenWorkflow, canStartWorkflowAction, canViewRequiredSteps, canCompleteWorkflowAction]);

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

    const handleRestartWorkflow = useCallback(async () => {
        if (!canReopenWorkflow) return;
        if (!workflowToRestart) return;

        try {
            const { work_order_workflow_id, is_child_workflow } = workflowToRestart;

            if (!is_child_workflow) {
                await handleTimerClickEvent({
                    workflowId: MathTruncHandler(work_order_workflow_id),
                    sono,
                    assignmentId
                });
            }

            // Toggle the workflow completion status (uncheck)
            await completeworkflowLevel(
                MathTruncHandler(work_order_workflow_id),
                0,
                sono,
                assignmentId
            );
        } catch (error) {
            console.error('❌ Error restarting workflow:', error);
        } finally {
            setRestartModalVisible(false);
            setWorkflowToRestart(null);
        }
    }, [workflowToRestart, sono, assignmentId, canReopenWorkflow]);

    const forciblyCompletes = useCallback(async (key) => {
        if (!canConfirmRequiredSteps) return;
        try {
            const WoWfId = typeof key === "object"
                ? key.work_order_workflow_id
                : key;

            await completeworkflowLevel(MathTruncHandler(WoWfId), 1, sono, assignmentId);
            await autoStartNextWorkflow(MathTruncHandler(WoWfId), sono, assignmentId);

        } catch (error) {
            console.error("Error in forciblyCompletes:", error);
        } finally {
            resetReqStepModal();
        }
    }, [sono, assignmentId, canConfirmRequiredSteps]);

    /* <=== MEMORYBOARD SECTION START ===================================>*/
    const memoryBoardHandler = useCallback((section) => {
        if (!canCreateWorkflowMemoryBoard) return;
        setAddMemoryBoardModalVisible(true);
        setWfId(section?.work_order_workflow_id);
    }, [canCreateWorkflowMemoryBoard]);
    const savePushInMemoryBoard = useCallback(workflowIdToUpdate => {
        const { updateWorkflowArray } = useWorkflowDataStore.getState();
        updateWorkflowArray(MathTruncHandler(workflowIdToUpdate), "isInMemoryBoard", () =>
            true
        );
    }, [])

    const blueMemoryBoardHandler = useCallback((section) => {
        if (!canViewWorkflowMemoryBoard) return;
        setMemoryBoardPreview(prev => !prev);
        setSelectedItem({ ...section, type: 'WORKFLOW' });
    }, [MemoryBoardPreview, canViewWorkflowMemoryBoard]);

    const removeInMemoryBoard = useCallback((workflowIdToUpdate) => {
        const { updateWorkflowArray } = useWorkflowDataStore.getState();

        updateWorkflowArray(workflowIdToUpdate, "isInMemoryBoard", () =>
            false
        );
    }, [])

    /* <-------- MEMORYBOARD SECTION END -------------------------->*/
const safePressIn = useCallback((action) => {
  if (pressTimeoutRef.current) {
    clearTimeout(pressTimeoutRef.current);
  }

  pressTimeoutRef.current = setTimeout(() => {
    if (!isScrollingRef.current) {
      action();
    }
  }, 120);
}, [isScrollingRef, pressTimeoutRef]);

    return (
        <View>
            <Pressable
               testID={workflows_test_ids.workflow_form}
               accessible={true}
               accessibilityLabel={workflows_test_ids.workflow_form}
                onPressIn={() =>
    canViewWorkflowAction && safePressIn(() =>
      headerExpandHandler(section.work_order_workflow_id)
    )
  }
            >
                {/* Wraps: the name keeps at least 60% of the row, and when the action
                    icons (which grow with the device font size) no longer fit
                    beside it they drop to their own line, right-aligned. */}
                <View style={[WorkFlowStyles.wfnameStyle, { flexWrap: 'wrap', rowGap: 4 }]} pointerEvents={statusData?.complete_status == 1 ? Status.NONE : Status.AUTO}>
                    {/* Takes whatever the action icons leave, rather than a fixed
                        share that wrapped the name early at a large text size. */}
                    <View style={{ flexDirection: 'row', flex: 1, minWidth: '60%', marginRight: 4 }}>

                        {/* LEFT ► CHECKMARK */}
                        <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                            <Pressable
                            ref={completeTourRef}
                            testID={workflows_test_ids.workflow_status_checkbox}
                            accessible={true}
                            accessibilityLabel={workflows_test_ids.workflow_status_checkbox}
                                onPressIn={() =>
                                    safePressIn(() =>
                                        isReadOnly ? onReadOnlyPress?.() : handleOpenRequiredStepsModal(section)
                                    )
                                }
                                activeOpacity={0.8}
                                pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}

                            >
                                {/* Border, tick and the empty fill follow the body: the fixed black
                                    border and white STOP square showed as a white block on a dark body. */}
                                <View style={[WorkFlowStyles.checkmarkView, WorkFlowStyles.checkmarkBox(), { borderColor: themeColors.bodyText }]}>
                                    {section?.workflow_complete ? (
                                        <Icon
                                            name={IconNames.CHECKMARK}
                                            size={theme.iconSize.sm}
                                            color={themeColors.bodyText}
                                            style={WorkFlowStyles.checkMark}
                                        />
                                    ) : (
                                        <Icon
                                            name={IconNames.STOP}
                                            size={theme.iconSize.sm}
                                            // color={Colors.white}
                                            color={themeColors.body}
                                            style={WorkFlowStyles.checkMark}
                                        />
                                    )}
                                </View>
                            </Pressable>
                        </View>

                        {/* MID ► WORKFLOW NAME + COUNTER */}
                        <View
                           style={{ flexShrink: 1 }}
                           accessible={true}
                           accessibilityLabel={'WorkflowName'}
                            // style={[
                            //     {
                            //         width:
                            //             orientation === 'LANDSCAPE'
                            //                 ? '80%'
                            //                 : '73%',
                            //         flexDirection: 'row',
                            //         flexWrap: 'wrap',
                            //         alignItems: 'flex-end',
                            //     }
                            // ]}
                        >
                            <Text
                                style={[
                                    WorkFlowStyles.workflownameView(fontSize),
                                    { flexShrink: 1, marginRight: 4 },
                                ]}
                            >
                                {displayWorkflowName} {section?.workflow_required && <Text style={styles.requiredIconColor}>*</Text>} :
                                <Text style={{ color: Colors.gray10, fontSize: theme.fontSize.xs }}>
                                    {` (${analyzedData?.completedStepsCount || 0}/${analyzedData?.overallStepsCount || 0})`}
                                </Text>
                                {/* AI mark inline after the count, so the title keeps its height. */}
                                {isAiWorkflow ? (
                                    <View
                                        testID={workflows_test_ids.ai_badge(section?.work_order_workflow_id)}
                                        accessible={true}
                                        accessibilityLabel={workflows_test_ids.ai_badge(section?.work_order_workflow_id)}
                                        // An inline view sits on the text baseline; the nudge centres
                                        // it on the count text instead.
                                        style={{ paddingLeft: 6, transform: [{ translateY: 2 }] }}
                                    >
                                        <MoleculeIcon width={AI_BADGE_SIZE} height={AI_BADGE_SIZE} />
                                    </View>
                                ) : null}
                            </Text>
                        </View>
                    </View>

                    {/* RIGHT ACTIONS: VIEW FORM | EQUIPMENT BUTTON | MEMORY BOARD */}

                    <View style={{ marginLeft: 'auto' }}>
                        <EquipMemoryHeaderAction
                            section={section}
                            iconSize={iconSize}
                            analyzedData={analyzedData}
                            pendingFormSteps={pendingFormSteps}
                            navigation={navigation}
                            sono={sono}
                            completeStepLevel={completeStepLevel}
                            workflowHeaderRouteParams={workflowHeaderRouteParams}
                            blueMemoryBoardHandler={blueMemoryBoardHandler}
                            memoryBoardHandler={memoryBoardHandler}
                            assignmentId={assignmentId}
                            isReadOnly={isReadOnly}
                            onReadOnlyPress={onReadOnlyPress}
                        />
                    </View>

                </View>
            </Pressable>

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

      {restartModalVisible && (
        <GenericActionModal
          modalVisible={restartModalVisible}
          title="Reopen the Workflow"
          description={`This will re-open the ${workflowToRestart?.workflow_name}. Continue?`}
          actions={[
            ModalActions.CANCEL,
            ModalActions.REOPEN,
          ]}
          onSelectAction={(actionKey) => {
            if (actionKey === ModalActions.REOPEN.key) {
              handleRestartWorkflow();
            } else {
              setRestartModalVisible(false);
              setWorkflowToRestart(null);
            }
          }}
          onClose={() => {
            setRestartModalVisible(false);
            setWorkflowToRestart(null);
          }}
        />
      )}
        </View>
    )
};

export default React.memo(SectionHeaderMainRow);

const styles = StyleSheet.create({
    headerSideActionsView: {
        marginTop: 2, flexDirection: 'row', alignItems: 'center', right: Platform.OS === 'android' ? 10 : 30,
    },
    hitSlopCheckMarkStyle: {top: 10, bottom: 10, left: 10, right: 10},
    requiredIconColor: {
        color: Colors.red,
    },
});