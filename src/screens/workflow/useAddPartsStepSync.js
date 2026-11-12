import {useCallback, useEffect, useRef} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {getRegistryDataAync} from '../../services/PartsService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {
  getRegistryCartSnapshot,
  getRegistryCartItems,
  applyRegistryPayloadToItems,
} from '../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import {getUnsyncedRegistryCartEdits} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {processWorkflowCompletion} from './components/utils/CompletionUtils/wfCompleteEvaluation';
import {itemValidation} from './components/utils/workflowStepUtils';
import useWorkflowDataStore from './WorkflowStore/stores/WorkflowDataStore';
import usePartsStore from '../../store/PartsStore';
import {ContentTypes, partsCostMethod} from '../../utils/constants';

// Parts on the work order cart, online or offline.
export const getWorkOrderAddedParts = async (interfaceNumber, sono) => {
  let list;
  const network = await InternetConnectionCheck();
  if (network) {
    const data = await getRegistryDataAync(interfaceNumber);
    const rawList = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
    // A part added (or edited) just before this ran may still be sitting
    // in the unsynced queue — see Registry.jsx's handleCartResponse for
    // why a GET that lands before that queue drains can't be trusted on
    // its own; reconcile the same way so the step still auto-checks.
    const pendingEdits = await getUnsyncedRegistryCartEdits(sono);
    list = pendingEdits.length > 0 ? applyRegistryPayloadToItems(rawList, pendingEdits) : rawList;
  } else {
    // Offline: mirror Registry.jsx's getPartsinCartList merge — the last
    // synced snapshot layered with any parts added locally while offline
    // that haven't synced yet.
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
  return list.filter(p => {
    const isSerialTracked = partsCostMethod.includes(String(p?.cost_method ?? ''));
    return isSerialTracked || Number(p?.line_item_count ?? p?.quantity ?? 0) > 0;
  });
};

const selectAddPartsStepIds = state =>
  Object.values(state.stepsById)
    .filter(s => s?.type === ContentTypes.ADDPARTS)
    .map(s => s.workorder_step_id)
    .join(',');

/**
 * Keeps every "Add Parts" step's complete state in sync with whether the work
 * order has parts on it. Runs at the Workflows screen level rather than inside
 * AddPartsComponent: a collapsed workflow doesn't render its steps, so a check
 * living in the step only ran once the workflow was expanded (offline nothing
 * else re-evaluates it).
 */
const useAddPartsStepSync = ({sono, interfaceNumber, assignmentId, enabled = true}) => {
  const addPartsStepIds = useWorkflowDataStore(selectAddPartsStepIds);
  const runningRef = useRef(false);
  const rerunRef = useRef(false);

  const syncSteps = useCallback(async () => {
    if (!enabled || !interfaceNumber || !addPartsStepIds) return;
    // One run at a time; a trigger that lands mid-run queues one more pass so
    // two runs can't both see the step open and complete it twice.
    if (runningRef.current) {
      rerunRef.current = true;
      return;
    }
    runningRef.current = true;
    try {
      do {
        rerunRef.current = false;
        const hasParts = (await getWorkOrderAddedParts(interfaceNumber, sono)).length > 0;
        for (const stepId of addPartsStepIds.split(',')) {
          const {stepsById, updateStep} = useWorkflowDataStore.getState();
          const step = stepsById[stepId] ?? stepsById[Number(stepId)];
          if (!step) continue;
          const stepValid = hasParts && itemValidation(step, true, true).length === 0;
          let nextComplete = null;
          if (stepValid && step.step_complete != 1) {
            nextComplete = 1;
          } else if (!hasParts && step.step_complete == 1) {
            nextComplete = 0;
          }
          if (nextComplete === null) continue;
          updateStep(step.workorder_step_id, {step_complete: nextComplete});
          await updateStepComplete(step.workorder_step_id, nextComplete === 0);
          await processWorkflowCompletion({
            specificStep: {...step, step_complete: nextComplete},
            sono,
            assignmentId,
          });
        }
      } while (rerunRef.current);
    } catch (e) {
      console.error('useAddPartsStepSync error', e);
    } finally {
      runningRef.current = false;
    }
  }, [enabled, interfaceNumber, addPartsStepIds, sono, assignmentId]);

  // Coming back from the Parts screen, and whenever the set of Add Parts steps
  // changes (workflows loaded, a nested workflow fetched).
  useFocusEffect(
    useCallback(() => {
      syncSteps();
    }, [syncSteps]),
  );

  // Registry is a sibling TabView scene, so adds/deletes there never fire a
  // focus event — PartsStore's signal covers them.
  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  useEffect(() => {
    if (!partsChangeSignal?.nonce) return;
    if (String(partsChangeSignal.sono) !== String(sono)) return;
    syncSteps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partsChangeSignal]);
};

export default useAddPartsStepSync;
