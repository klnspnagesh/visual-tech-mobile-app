import { View, Text, StyleSheet } from 'react-native'
import React, { useCallback, useState } from 'react'
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles'
import { WorkFlowStyles } from '../../WorkFlowStyles'
import MenuIcon from '../../../../assets/Images/menu.svg';
import RenderStepNameView from './RenderStepNameView'
import RenderAttachmentIconButton from './RenderAttachmentIconButton'
import RenderNoteIconButton from './RenderNoteIconButton'
import CheckMarakIconComponent from './CheckMarakIconComponent'
import StepInstruction from './StepInstruction'
import RenderNoteComponent from './RenderNoteComponent'
import RenderWorkFlowAttachments from './RenderWorkFlowAttachments'
import { updateStepComplete, workflowCmpltStatus } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository'
import { checkWorkflowCompletion, getNonCompletedWorkflowStepLevelForCheck, getWoFlowStepAndType } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes'
import RequiredStepsExistModal from '../../WorkFlowModals/RequiredStepsExistModal'
import { processWorkflowCompletion } from '../utils/CompletionUtils/wfCompleteEvaluation'
import { areAllStepsCompleted, itemValidation } from '../utils/workflowStepUtils'
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore'
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore'
import ErrorMsgModal from '../../WorkFlowModals/ErrorMsgModal'
import StepNameIconsHeader from './StepNameIconsHeader'
import { MathTruncHandler } from '../../../../components/MathTruncHandler'
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore'

const CreateSeriesComponent = ({ item, route, sono, navigation, assignmentId }) => {
  const [workflowStepType, setWorkflowStepType] = useState([]);
  const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] =
    React.useState(false);
  const [allStepsChecked, setAllStepsChecked] = React.useState(false);
  const [getIsReqWWID, setIsReqWWID] = React.useState(null);
  const [requiredCountWorkflow, setRequiredCountWorkflow] =
    React.useState(null);
  const [isAllRequiredStepsAreDone, setIsAllRequiredStepsAreDone] = React.useState(false);
  const [isAllNonRequiredStepsAreDone, setIsAllNonRequiredStepsAreDone] =
    React.useState(false);
  const [errorModal, setErrorModal] = useState({
    visible: false,
    message: [],
  });

  const loadSeriesChildren = useWorkflowAsyncStore(state => state.loadSeriesChildren);
  const updateStep = useWorkflowDataStore.getState().updateStep;

  // ── New store selectors for attach picker ─────────────────────────────────
  const openAttachNoteModal  = useWorkflowUIStore(s => s.openAttachNoteModal);
  const openCameraModal      = useWorkflowUIStore(s => s.openCameraModal);
  const openVideoModal       = useWorkflowUIStore(s => s.openVideoModal);
  const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);
  // ─────────────────────────────────────────────────────────────────────────

  const checkIfAllChildCompleteDone = async (step) => {
    try {
      const seriesSteps = await getNonCompletedWorkflowStepLevelForCheck(step, false, sono);
      if (!Array.isArray(seriesSteps) || seriesSteps.length === 0) {
        setWorkflowStepType([]);
        return;
      }
      const requiredIncomplete = seriesSteps.filter(
        item => item.step_required && (!item.step_complete || item.step_complete === 0)
      );
      const requiredCount = requiredIncomplete.length;
      setRequiredCountWorkflow(requiredCount ?? 0);
      setIsAllRequiredStepsAreDone(requiredCount === 0);
      if (requiredCount === 0) {
        const nonRequiredSteps = seriesSteps.filter(item => !item.step_required && (item.step_complete !== 1));
        setWorkflowStepType(nonRequiredSteps);
      } else {
        setWorkflowStepType(requiredIncomplete);
      }
      const isAllChildStepsComplete = seriesSteps.every(step => step.step_complete === 1);
      return isAllChildStepsComplete;
    } catch (error) {
      console.error('Error checking child step completion:', error);
      return false;
    }
  };

  const viewRemainingOpenSteps = React.useCallback(
    async (val, id, type) => {
      if (type === 'children') {
        loadSeriesChildren(
          sono,
          id.workorder_step_id,
          id.work_order_workflow_id,
          id.series_number,
          !val,
        );
      }
    },
    [],
  );

  const forciblyCompletes = useCallback(async (key) => {
    try {
      const updateWorkflow = useWorkflowDataStore.getState().updateWorkflow;
      const updateStep     = useWorkflowDataStore.getState().updateStep;
      const WoWfId  = typeof key === "object" ? MathTruncHandler(key.work_order_workflow_id) : key;
      const WoWfSpId = typeof key === "object" ? key.workorder_step_id : null;

      updateStep(WoWfSpId, { step_complete: 1 });
      await updateStepComplete(WoWfSpId, false);

      const wfStepData = await getWoFlowStepAndType(sono, WoWfId);
      const allStepsCompleted = await areAllStepsCompleted(wfStepData);
      if (!allStepsCompleted) return;

      updateWorkflow(WoWfId, { workflow_complete: 1 });
      await workflowCmpltStatus(WoWfId, 1);
    } catch (error) {
      console.error("Error in forciblyCompletes:", error);
    } finally {
      setIsAllRequiredStepsAreDone(false);
      setIsAllNonRequiredStepsAreDone(false);
      setRequiredStepExistModalVisible(false);
    }
  }, []);

  const handleCheckbox = useCallback(async (item) => {
    const AttachContentRules = [];
    let valid_email       = true;
    let valid_phoneNumber = true;

    const isStepComplete = item.step_complete === 1;
    if (
      !isStepComplete
        ? item.childrenIds?.length > 0 &&
          !(await checkIfAllChildCompleteDone(item))
        : false
    ) {
      await checkForRemainingSteps(item);
    } else {
      const validationErrors = itemValidation(item, valid_email, valid_phoneNumber);
      AttachContentRules.push(...validationErrors);
      if (validationErrors.length > 0) {
        setErrorModal({ visible: true, message: AttachContentRules });
        return;
      }

      const newStatus = item.step_complete == 1 ? 0 : 1;
      updateStep(item.workorder_step_id, { step_complete: newStatus });
      await updateStepComplete(item.workorder_step_id, !newStatus);

      const specificStep = { ...item, step_complete: newStatus };
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    }
  }, []);

  const completeStepLevel = useCallback(async specificStep => {
    try {
      updateStep(specificStep.workorder_step_id, specificStep);
      await processWorkflowCompletion({ specificStep, sono, assignmentId });
    } catch (error) {
      console.error("Error in completeStepLevel:", error);
    }
  }, []);

  const checkForRemainingSteps = async (item) => {
    try {
      setRequiredStepExistModalVisible(true);
      const checkStep = {
        work_order_workflow_id: item?.work_order_workflow_id,
        workorder_step_id:      item?.workorder_step_id,
        series_number:          item?.series_number,
      };
      setAllStepsChecked(true);
      setIsReqWWID(checkStep);
    } catch (e) {}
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

  // ── Reads registered callbacks from store — no duplicate processing ──────
  const handleOpenAttachPicker = useCallback(() => {
    const callbacks = useWorkflowUIStore.getState().stepCallbacks[item.workorder_step_id];
    if (!callbacks) return;

    openAttachNoteModal('attachment', item.workorder_step_id, {
      item,
      route,
      sono,
      reference_id:     MathTruncHandler(item?.workorder_step_id),
      reference_type:   notesTagsTypes.work_order_step,
      handleimgChange:  callbacks.handleimgChange,
      handleTakeaPhoto: callbacks.handleTakeaPhoto,
      handleTakeaVideo: callbacks.handleTakeaVideo,
    });
  }, [item, route, sono, openAttachNoteModal]);
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View>
      <View style={item?.type === ContentTypes.CREATESERIES ? WorkflowLatestStyles.SubmainBorderView : WorkflowLatestStyles.mainBorderView}>
        <StepNameIconsHeader
          item={item}
          IconComponent={MenuIcon}
          iconSize={30}
          handleCheckbox={handleCheckbox}
          onOpenAttachPicker={handleOpenAttachPicker}
        />
        <View>
          <StepInstruction item={item} />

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
            completeStepLevel={completeStepLevel}
            item={item}
          />
        </View>
      </View>

      {errorModal.visible && (
        <ErrorMsgModal
          props={() => setErrorModal({ visible: false, message: [] })}
          props3={errorModal.visible}
          message={errorModal.message}
          woId={sono}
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
  );
};

export default React.memo(CreateSeriesComponent);

const styles = StyleSheet.create({
  ml3: { marginLeft: 3 },
});