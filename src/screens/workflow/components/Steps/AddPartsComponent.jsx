import { View, StyleSheet } from 'react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { getRegistryDataAync } from '../../../../services/PartsService';
import { getCompanyLogoSource } from '../../../../services/LocalDeviceStorage';
import usePartsStore from '../../../../store/PartsStore';
import DynamicButton from '../../../../components/DynamicButton';
import { ContentTypes, notesTagsTypes, PARTSSCREEN, PARTSDETAILS, partsCostMethod } from '../../../../utils/constants';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import PartsIcon from '../../../../assets/Images/parts_add.svg';
import StepInstruction from './StepInstruction';
import RenderNoteComponent from './RenderNoteComponent';
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments';
import { itemValidation } from '../utils/workflowStepUtils';
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal';
import RequiredStepsExistModal from '../../WorkFlowModals/RequiredStepsExistModal';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion, evaluateAutoStepCompletion, getAutoStepOutstandingItems } from '../utils/CompletionUtils/wfCompleteEvaluation';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import StepNameIconsHeader from './StepNameIconsHeader';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import NestedWorkflowSection from './NestedWorkflowSection';
import RecursiveStep from '../WorkFlowSection/SectionStepRenderItems';
import { getRolePermission } from '../../../../utils/rolePermissions';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import { getRegistryCartSnapshot, getRegistryCartItems, applyRegistryPayloadToItems } from '../../../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { getUnsyncedRegistryCartEdits } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import PartsCatalogCard from '../../../Parts/PartsCatalogCard';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { workflowReferenceTypes } from '../../WorkflowParent';

const EMPTY_CHILDREN = Object.freeze([]);

// visibleChildrenIds (when present) is a snapshot taken when "view remaining"
// fetched this data — same idea as visibleWostepsids. Reading it instead of
// live step_complete here means checking a step off doesn't yank it out of
// the list you're actively working through.
const buildWostepNode = (stepId, stepsById, visited) => {
  const nextVisited = new Set(visited);
  nextVisited.add(String(stepId));

  const s = stepsById[stepId] ?? stepsById[Number(stepId)];
  const childrenIds = (s?.visibleChildrenIds ?? s?.childrenIds ?? EMPTY_CHILDREN)
    .filter(cid => !visited.has(String(cid)));

  return {
    id: stepId,
    children: childrenIds.map(cid => buildWostepNode(cid, stepsById, nextVisited)),
  };
};

const AddPartsComponent = ({ item, sono, route, navigation, assignmentId }) => {
  const [errorModal, setErrorModal] = useState({ visible: false, message: [] });
  const [autoModal, setAutoModal] = useState(false);
  const [autoTableData, setAutoTableData] = useState([]);
  const [autoRequiredCount, setAutoRequiredCount] = useState(0);
  const [autoStepRef, setAutoStepRef] = useState(null);

  const [visibleWostepIdsSnapshot, setVisibleWostepIdsSnapshot] = useState(null);
  const [visibleWfIdsSnapshot, setVisibleWfIdsSnapshot] = useState(null);
  const [partsInStep, setPartsInStep] = useState([]);
  const [partslogo, setPartslogo] = useState('');

  useEffect(() => {
    getCompanyLogoSource().then(setPartslogo);
  }, []);

  const navigateToPartsDetails = useCallback((partObj) => {
    SubNavigation({
      to: PARTSDETAILS,
      navigation,
      params: { ...partObj, partslogo, sono },
    });
  }, [navigation, partslogo, sono]);

  const updateStep = useWorkflowDataStore(state => state.updateStep);
  const loadIncompleteWorkflowSteps = useWorkflowAsyncStore(state => state.loadIncompleteWorkflowSteps);
  const expanded = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);

  const openAttachNoteModal = useWorkflowUIStore(s => s.openAttachNoteModal);

  const canAddParts = getRolePermission('parts.list.view');

  const handleAddParts = useCallback(() => {
    SubNavigation({
      to: PARTSSCREEN,
      navigation,
      params: {
        ...route?.params,
        sono,
        assignmentId,
        completeStepOnPartsSave: item.workorder_step_id,
      },
    });
  }, [navigation, route?.params, sono, assignmentId, item.workorder_step_id]);

  const resetAutoModal = useCallback(() => {
    setAutoModal(false);
    setAutoStepRef(null);
    setAutoTableData([]);
    setAutoRequiredCount(0);
  }, []);

  const forciblyCompletes = useCallback(async (stepItem) => {
    if (!stepItem) return;
    try {
      updateStep(stepItem.workorder_step_id, { step_complete: 1 });
      await updateStepComplete(stepItem.workorder_step_id, false);
      const specificStep = { ...stepItem, step_complete: 1 };
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    } catch (e) {
      console.error('forciblyCompletes error', e);
    } finally {
      resetAutoModal();
    }
  }, [sono, assignmentId, updateStep, resetAutoModal]);

  const forciblyIncomplete = useCallback(async (stepItem) => {
    if (!stepItem) return;
    try {
      updateStep(stepItem.workorder_step_id, { step_complete: 0 });
      await updateStepComplete(stepItem.workorder_step_id, true);
      const specificStep = { ...stepItem, step_complete: 0 };
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    } catch (e) {
      console.error('forciblyIncomplete error', e);
    }
  }, [sono, assignmentId, updateStep]);

  // Keep the step's complete state in sync with whether the work order
  // actually has parts on it.
  const interfaceNumber = route?.params?.interfacenumber ?? route?.params?.woObject?.interface_number;

  const checkPartsAndSyncStep = useCallback(async () => {
    if (!interfaceNumber) return;
    try {
      let list;
      const network = await InternetConnectionCheck();
      if (network) {
        const data = await getRegistryDataAync(interfaceNumber);
        const rawList = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        // A part added (or edited) just before this ran may still be sitting
        // in the unsynced queue — see Registry.jsx's handleCartResponse for
        // why a GET that lands before that queue drains can't be trusted on
        // its own; reconcile the same way so this step still auto-checks.
        const pendingEdits = await getUnsyncedRegistryCartEdits(sono);
        list = pendingEdits.length > 0 ? applyRegistryPayloadToItems(rawList, pendingEdits) : rawList;
      } else {
        // Offline: mirror Registry.jsx's getPartsinCartList merge — the last
        // synced snapshot layered with any parts added locally while offline
        // that haven't synced yet — so a part added offline checks this step
        // off immediately instead of waiting for connectivity to return.
        const [snapshot, pendingItems] = await Promise.all([
          getRegistryCartSnapshot(sono),
          getRegistryCartItems(sono),
        ]);
        const byKey = new Map(snapshot.map(p => [String(p.line_item_id), p]));
        pendingItems.forEach(p => {
          const key = String(p.line_item_id);
          if (!byKey.has(key)) byKey.set(key, p);
        });
        list = Array.from(byKey.values());
      }
      const addedParts = list.filter(p => {
        const isSerialTracked = partsCostMethod.includes(String(p?.cost_method ?? ''));
        return isSerialTracked || Number(p?.line_item_count ?? p?.quantity ?? 0) > 0;
      });
      setPartsInStep(prev => (
        prev.length === addedParts.length &&
        prev.every((p, i) => String(p.line_item_id) === String(addedParts[i].line_item_id) && p.line_item_count === addedParts[i].line_item_count)
          ? prev
          : addedParts
      ));
      const hasParts = addedParts.length > 0;
      const requirementErrors = itemValidation(item, true, true);
      const stepValid = hasParts && requirementErrors.length === 0;

      if (stepValid && item.step_complete != 1) {
        await forciblyCompletes(item);
      } else if (!hasParts && item.step_complete == 1) {
        await forciblyIncomplete(item);
      }
    } catch (e) {
      console.error('AddPartsComponent parts check error', e);
    }
  }, [item, interfaceNumber, sono, forciblyCompletes, forciblyIncomplete]);

  // Re-runs on focus so it catches parts added/deleted before this step ever
  // loaded (a prior session, or via this step's own "Add Part(s)" button).
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.resolve().then(() => { if (!cancelled) checkPartsAndSyncStep(); });
      return () => { cancelled = true; };
    }, [checkPartsAndSyncStep])
  );

  // Registry lives in a sibling TabView scene under the same screen, not a
  // separate navigator route — switching to/from it never fires useFocusEffect
  // above, so adds/deletes made there would otherwise go unnoticed until the
  // whole WO details screen loses and regains focus. This store signal
  // (bumped by Registry/Parts add+delete handlers) catches it immediately.
  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  useEffect(() => {
    if (!partsChangeSignal?.nonce) return;
    if (String(partsChangeSignal.sono) !== String(sono)) return;
    checkPartsAndSyncStep();
  }, [partsChangeSignal, sono, checkPartsAndSyncStep]);

  const showAutoStepModal = useCallback(async (stepItem) => {
    const { requiredIncomplete, nonRequiredIncomplete } = getAutoStepOutstandingItems(stepItem);

    if (requiredIncomplete.length > 0) {
      setAutoTableData(requiredIncomplete.map(i => ({ step_name: i.name, step_type: i.type, line_number: 0 })));
      setAutoRequiredCount(requiredIncomplete.length);
      setAutoStepRef(stepItem);
      setAutoModal(true);
      return;
    }

    if (nonRequiredIncomplete.length === 0) {
      await forciblyCompletes(stepItem);
      return;
    }

    setAutoTableData(nonRequiredIncomplete.map(i => ({ step_name: i.name, step_type: i.type, line_number: 0 })));
    setAutoRequiredCount(0);
    setAutoStepRef(stepItem);
    setAutoModal(true);
  }, [forciblyCompletes]);

  const viewAutoRemainingSteps = useCallback(async (val, stepItem) => {
    if (!stepItem) return;
    const requiredOnly = !val;
    const { requiredIncomplete, nonRequiredIncomplete } = getAutoStepOutstandingItems(stepItem);
    const targetItems = requiredOnly ? requiredIncomplete : nonRequiredIncomplete;

    setVisibleWostepIdsSnapshot(targetItems.filter(i => i.kind === 'step').map(i => i.id));
    const wfIds = targetItems.filter(i => i.kind === 'workflow').map(i => i.id);
    setVisibleWfIdsSnapshot(wfIds);

    await Promise.all(
      wfIds.map(wfId => loadIncompleteWorkflowSteps(sono, wfId, false, requiredOnly, assignmentId))
    );
  }, [sono, assignmentId, loadIncompleteWorkflowSteps]);

  const visibleWostepIds = useMemo(
    () => visibleWostepIdsSnapshot ?? (item.visibleWostepsids ?? item.wostepsids ?? EMPTY_CHILDREN),
    [visibleWostepIdsSnapshot, item.visibleWostepsids, item.wostepsids]
  );
  const visibleAutomationWfIds = visibleWfIdsSnapshot ?? (item.visibleAutomationWorkFlowIds ?? item.automation_work_flow_ids ?? []);

  const stepsById = useWorkflowDataStore(state => state.stepsById);
  const wostepNodes = useMemo(
    () => visibleWostepIds.map(id => buildWostepNode(id, stepsById, new Set())),
    [visibleWostepIds, stepsById]
  );

  const handleCheckbox = useCallback(async (item) => {
    const AttachContentRules = [];
    let valid_email = true;
    let valid_phoneNumber = true;

    const validationErrors = itemValidation(item, valid_email, valid_phoneNumber);
    AttachContentRules.push(...validationErrors);

    if (validationErrors.length > 0) {
      setErrorModal({ visible: true, message: AttachContentRules });
      return;
    }

    const hasAutomation = item.wostepsids?.length > 0 || item.automation_work_flow_ids?.length > 0;

    if (hasAutomation) {
      if (item.step_complete === 1) {
        updateStep(item.workorder_step_id, { step_complete: 0 });
        await updateStepComplete(item.workorder_step_id, true);
        const specificStep = { ...item, step_complete: 0 };
        await processWorkflowCompletion({ specificStep, sono, assignmentId });
        return;
      }
      await showAutoStepModal(item);
      return;
    }

    const newStatus = item.step_complete == 1 ? 0 : 1;
    updateStep(item.workorder_step_id, { step_complete: newStatus });
    await updateStepComplete(item.workorder_step_id, !newStatus);

    const specificStep = { ...item, step_complete: newStatus };
    await processWorkflowCompletion({ specificStep, sono, assignmentId });
  }, [sono, assignmentId, updateStep, showAutoStepModal]);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      // Always refresh from store so wostepsids/automation_work_flow_ids reflect
      // the latest choice selection before we decide whether to auto-complete.
      const freshStep = useWorkflowDataStore.getState().stepsById[specificStep.workorder_step_id];
      const merged = freshStep ? { ...freshStep, ...specificStep } : specificStep;

      const hasAutomation = merged.wostepsids?.length > 0 || merged.automation_work_flow_ids?.length > 0;

      if (hasAutomation) {
        const incompleteStep = { ...merged, step_complete: 0 };
        updateStep(merged.workorder_step_id, incompleteStep);
        await updateStepComplete(merged.workorder_step_id, true);
        await processWorkflowCompletion({ specificStep: incompleteStep, sono, assignmentId });
        await evaluateAutoStepCompletion(merged, sono, assignmentId);
      } else {
        updateStep(specificStep.workorder_step_id, specificStep);
        await processWorkflowCompletion({ specificStep, sono, assignmentId });
      }
    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);

  // ── Reads registered callbacks from store — no duplicate processing ──────
  const handleOpenAttachPicker = useCallback(() => {
    const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
    if (!callbacks) return;

    openAttachNoteModal('attachment', item.workorder_step_id, {
      item,
      route,
      sono,
      reference_id: MathTruncHandler(item?.workorder_step_id),
      reference_type: workflowReferenceTypes().step,
      handleimgChange: callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
      <StepNameIconsHeader
        item={item}
        sono={sono}
        assignmentId={assignmentId}
        IconComponent={PartsIcon}
        iconSize={28}
        handleCheckbox={handleCheckbox}
        onOpenAttachPicker={handleOpenAttachPicker}
      />
      {expanded && <>
        <StepInstruction item={item} />

        {wostepNodes.length > 0 && (
          <View style={styles.nestedContainer}>
            {wostepNodes.map(node => (
              <View key={node.id} style={styles.nestedStep}>
                <RecursiveStep
                  node={node}
                  navigation={navigation}
                  route={route}
                  sono={sono}
                  assignmentId={assignmentId}
                />
              </View>
            ))}
          </View>
        )}

        {visibleAutomationWfIds.length > 0 && (
          <View style={styles.nestedContainer}>
            {visibleAutomationWfIds.map(autoWfId => (
              <NestedWorkflowSection
                key={autoWfId}
                wfId={autoWfId}
                navigation={navigation}
                route={route}
                sono={sono}
                assignmentId={assignmentId}
              />
            ))}
          </View>
        )}

        {canAddParts && (
          <>
            <View style={styles.addPartsButtonRow}>
              <DynamicButton
                testID={workflows_test_ids.workflow_step_add_parts(item.workorder_step_id)}
                title="Add Part(s)"
                Icon={PartsIcon}
                onPress={handleAddParts}
                // DynamicButton applies `style` straight to the button; the
                // { container } wrapper was ignored, so the 60% never took effect
                // and "Add Part(s)" wrapped inside the default 45%.
                style={styles.addPartsButton}
              />
            </View>

            {/* {partsInStep.length > 0 && (
              <View
                style={styles.partsListContainer}
                testID={workflows_test_ids.workflow_step_added_parts_list(item.workorder_step_id)}
              >
                {partsInStep.map(part => (
                  <PartsCatalogCard
                    key={part.line_item_id ?? part.part_number}
                    testID={workflows_test_ids.workflow_step_added_parts_item(item.workorder_step_id, part.part_number)}
                    product={part}
                    value={part.line_item_count}
                    readOnly
                    showDeleteWhenReadOnly={false}
                    screenName="Registry"
                    partslogo={partslogo}
                    navigateToPartsDetails={navigateToPartsDetails}
                    onToggleSerialParts={() => {}}
                    disbleToggleSerialParts
                    isSerialOpen={false}
                    serialData={[]}
                    handleAddPress={() => {}}
                    handleIncrement={() => {}}
                    handleDecrement={() => {}}
                    handleManualChange={() => {}}
                    handleBarcodeScan={() => {}}
                  />
                ))}
              </View>
            )} */}
          </>
        )}
      </>}

      <RenderNoteComponent
        completeStepLevel={completeStepLevel}
        item={item}
        route={route}
        sono={sono}
      />

      <RenderWorkFlowAttachments
        navigation={navigation}
        route={route}
        sono={sono}
        assignmentId={assignmentId}
        completeStepLevel={completeStepLevel}
        item={item}
      />

      {errorModal.visible && (
        <ErrorMsgModal
          props={() => setErrorModal({ visible: false, message: [] })}
          props3={errorModal.visible}
          message={errorModal.message}
          woId={sono}
        />
      )}

      {autoModal && autoTableData.length > 0 && (
        <RequiredStepsExistModal
          onClose={resetAutoModal}
          onVisible={autoModal}
          workflowStepType={autoTableData}
          requiredCountWorkflow={autoRequiredCount}
          isAllRequiredStepsAreDone={autoRequiredCount === 0}
          isAllNonRequiredStepsAreDone={false}
          getIsReqWWID={autoStepRef}
          forciblyCompletes={forciblyCompletes}
          viewRemaingOpenStepsFun={viewAutoRemainingSteps}
          allStepsChecked={false}
        />
      )}
    </View>
  );
};

export default React.memo(AddPartsComponent);

const styles = StyleSheet.create({
  nestedContainer: {
    marginTop: 8,
    paddingLeft: 8,
    paddingTop: 4,
  },
  nestedStep: {
    marginBottom: 4,
  },
  addPartsButtonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 10,
    marginHorizontal: 4,
  },
  addPartsButton: {
    width: '60%',
  },
  partsListContainer: {
    marginHorizontal: 4,
    marginBottom: 10,
  },
});
