import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import React, { useCallback, useMemo, useState } from 'react';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { generateUniqueUuid32, generateUuidGlobal } from '../../../../services/Uuid';
import { addWorkflowSummaryFromUuid } from '../../../../services/WorkFlowServicesDemo';
import {
  insertTransactionFromObject,
  priorityValc,
} from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import { action, referenceType, tableName, transactionType } from '../../../../utils/constants';
import Environment from '../../../../config/Environment';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import {
  getMultiWorkflowSource,
  insertWorkflowData,
  parseList,
  recordLinkedWorkflow,
  workflowApiCall,
} from '../../../../services/WorkFlowService';
import { processStepInstructionAttachments } from '../../../../services/AttachmentServices';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { useRolePermission } from '../../../../utils/rolePermissions';
import { isEstimateParent, workflowPermission, workflowReferenceTypes } from '../../WorkflowParent';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import { theme } from '../../../../theme';
import { combinedTextScale } from '../../../../theme/scaleConfig';
import { selectFontScale, selectOsTextScale, useAppScaleStore } from '../../../../theme/scaleStore';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';

export const isMultiWorkflowStep = item => !!getMultiWorkflowSource(item);

const ADD_FAILED_MESSAGE = 'Unable to add the workflow. Please try again.';
// One option row at the default text size: CustomSearchDropdown's item margin (4)
// + vertical padding (4 + 4) + a line of 14px text.
const DROPDOWN_ROW_HEIGHT = 30;
const DROPDOWN_LIST_PADDING = 8; // the list's bottom content padding
const DROPDOWN_MAX_HEIGHT = 220;

// Resolves { workflowId, woWorkflowId } of the added copy and the newWorkflowIds to load,
// or { reason } when it wasn't added.
const addLinkedWorkflowOnline = async (workflow, item, sono, isConnected) => {
  const request_body = {
    device_local_db_id: 0,
    device_id: 0,
    action: 'Post',
    uuid: await generateUuidGlobal(),
    reference_type: workflowReferenceTypes().workflow,
    data: {
      workorder_id: MathTruncHandler(sono),
      workflows: [
        {
          workflow: workflow?.workflow_id,
          label: workflow?.name,
          note: '',
          multi_workflow: true,
          linked_wo_step_id: MathTruncHandler(item?.workorder_step_id),
        },
      ],
    },
  };
  const response = await workflowApiCall(request_body, request_body.uuid, isConnected);

  const workflowData = response?.workflow?.workflowData ?? [];
  if (!response?.success || workflowData.length === 0) {
    return { reason: response?.workflow?.workflowErrors?.[0]?.message || response?.reason || ADD_FAILED_MESSAGE };
  }

  await insertWorkflowData(workflowData, workflowData);

  const newStepIds = workflowData
    .flatMap(wf => wf?.Steps ?? [])
    .filter(step => step?.workflow_step_id)
    .map(step => ({ workflow_step_id: step.workflow_step_id }));
  if (newStepIds.length > 0) {
    await processStepInstructionAttachments(newStepIds).catch(() => {});
  }

  const woWorkflow = workflowData[0]?.WoWorkflow;
  return {
    workflowId: woWorkflow?.workflow_id,
    woWorkflowId: woWorkflow?.work_order_workflow_id,
    // the copy plus any workflows the API linked to it
    newWorkflowIds: workflowData.map(wf => wf?.WoWorkflow?.work_order_workflow_id),
  };
};

// Same request as online, queued for upload; the copy is built on the device the way
// the Add Workflow list does offline (addWorkflowSummaryFromUuid). A step made offline
// sends its uuid as linked_wo_step_id; it is repointed when that step's workflow syncs.
const addLinkedWorkflowOffline = async (workflow, item, sono) => {
  const uuid_id = generateUniqueUuid32();
  const sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const techCode = useLoginDetailsStore.getState()?.[Strings.EMPID];
  const request_body = {
    device_local_db_id: 2,
    device_id: referenceType?.device_id,
    action: action?.POST,
    uuid: await generateUuidGlobal(),
    reference_type: referenceType?.WORK_FLOW,
    data: {
      workorder_id: MathTruncHandler(sono),
      workflows: [
        {
          workflow: workflow?.workflow_id,
          label: workflow?.name,
          note: '',
          multi_workflow: true,
          linked_wo_step_id: MathTruncHandler(item?.workorder_step_id),
        },
      ],
      line_numbers: [],
    },
  };

  const { workflowData } = await addWorkflowSummaryFromUuid(
    request_body,
    { id: techCode, sponsor },
    sono,
    [{
      workflow_id: workflow?.workflow_id,
      sponsor_id: sponsor,
      workflow_name: workflow?.name,
      note: '',
      uuid_id,
      multi_workflow: true,
    }],
  );
  if (!workflowData?.length) return { reason: ADD_FAILED_MESSAGE };

  await insertTransactionFromObject(
    {
      table_name: tableName?.work_order_workflow,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuid_id,
      request_uri: `${Environment.ninePackUrl}/workorder_workflow/addWorkflowSumamryUuid`,
      transaction_data: JSON.stringify(request_body),
      priority: priorityValc(transactionType.TYPE_ADD),
    },
    null,
  );
  return { workflowId: workflow?.workflow_id, woWorkflowId: uuid_id, newWorkflowIds: [uuid_id] };
};

/**
 * Complete Form step with multi_workflow "1": a "Multi Workflow" button left of
 * View Form. Tapping it lists the step's associated_workflow between the buttons
 * and the step body; picking one adds that workflow to the work order, linked to
 * this step (multi_workflow + linked_wo_step_id on the add-workflow payload).
 * Offline the copy is built on the device and the same payload is queued.
 */
const MultiWorkflowSection = ({ item, sono, assignmentId, children }) => {
  const isConnected = useIsConnected();
  const canAddMultiWorkflow = useRolePermission(workflowPermission('multiWorkflow.create'));
  const batchUpdateWorkflows = useWorkflowAsyncStore(state => state.batchUpdateWorkflows);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const dropdownKey = `multi_workflow_${item?.workorder_step_id}`;
  // Rows grow with the text size, so the list height has to as well.
  const textScale = combinedTextScale(
    useAppScaleStore(selectFontScale),
    useAppScaleStore(selectOsTextScale),
  );

  // Opens the dropdown already expanded; a second tap hides it.
  const toggleDropdown = () => {
    setActiveDropdownId(open ? null : dropdownKey);
    setOpen(!open);
  };

  const multiWorkflowSource = useMemo(
    () => getMultiWorkflowSource(item),
    [item],
  );
  // Entries with a work_order_workflow_id record workflows already added from this
  // step (recordLinkedWorkflow) — only the rest are options to pick from.
  const associatedWorkflows = useMemo(
    () => parseList(multiWorkflowSource?.associated_workflow).filter(wf => !wf?.work_order_workflow_id),
    [multiWorkflowSource],
  );
  // FlashList inside the scrolling workflow list needs an explicit height on iOS
  // (maxHeight alone renders it collapsed), sized to the options up to the cap.
  // A thin border instead of the shared list's shadow: iOS clips a scroll view's
  // own shadow, so it showed a flat edge-less list where Android drew one.
  const dropdownListStyle = useMemo(
    () => ({
      height: Math.min(
        associatedWorkflows.length * DROPDOWN_ROW_HEIGHT * textScale + DROPDOWN_LIST_PADDING,
        DROPDOWN_MAX_HEIGHT,
      ),
      maxHeight: DROPDOWN_MAX_HEIGHT,
      elevation: 0,
      shadowOpacity: 0,
      borderWidth: 1,
      borderColor: Colors.TXTINPT,
    }),
    [associatedWorkflows.length, textScale],
  );
  // TODO: gate on canAddMultiWorkflow once the API sends
  // workOrders.details.tabs.workflows.multiWorkflow.create in role permissions.
  const showButton = !!multiWorkflowSource;

  const addLinkedWorkflow = useCallback(async workflow => {
    setOpen(false);
    setActiveDropdownId(null);
    // Estimate changes are saved online only (the offline path queues work order uploads)
    if (!isConnected && isEstimateParent()) {
      setMessage('Adding a workflow needs an internet connection. Please try again when online.');
      return;
    }
    setAdding(true);
    try {
      const added = isConnected
        ? await addLinkedWorkflowOnline(workflow, item, sono, isConnected)
        : await addLinkedWorkflowOffline(workflow, item, sono);
      if (added.reason) {
        setMessage(added.reason);
        return;
      }

      const linked = await recordLinkedWorkflow(sono, item, added.workflowId, added.woWorkflowId)
        .catch(error => console.error('Error recording linked workflow:', error));
      if (linked) {
        useWorkflowDataStore.getState().updateStep(linked.rootStepId, step => ({
          ...step,
          associated_workflow: linked.attribute.associated_workflow,
        }));
      }

      await batchUpdateWorkflows({
        sono,
        newWorkflowIds: added.newWorkflowIds,
        assignmentId,
      });
      useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(sono), { workflow: true });
    } catch (error) {
      console.error('Error adding multi workflow:', error);
      setMessage(ADD_FAILED_MESSAGE);
    } finally {
      setAdding(false);
    }
  }, [isConnected, sono, item, assignmentId, batchUpdateWorkflows]);

  if (!showButton) return children;

  return (
    <View>
      <View style={styles.buttonRow}>
        <Pressable
          testID={workflows_test_ids.workflow_multi_workflow_button(item?.workorder_step_id)}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_multi_workflow_button(item?.workorder_step_id)}
          disabled={adding}
          onPress={toggleDropdown}
          style={styles.multiWorkflowBtn}>
          {adding ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <Text style={styles.btnTxt}>Multi Workflow</Text>
          )}
        </Pressable>
        {children}
      </View>

      {open && (
        associatedWorkflows.length === 0 ? (
          <Text style={styles.emptyTxt}>No workflows available</Text>
        ) : (
          <View style={styles.dropdown}>
            <CustomSearchDropdown
              data={associatedWorkflows}
              dropDownLabel={dropdownKey}
              placeholder="Select Multi Workflow"
              dropdownNameLabel="name"
              dropdownIdLabel="workflow_id"
              value=""
              onItemSelect={workflow => {
                // a cleared field reports {} on blur — only act on a real pick
                if (workflow?.workflow_id) addLinkedWorkflow(workflow);
              }}
              onDropDownActive={setActiveDropdownId}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              dropdownContainerStyle={dropdownListStyle}
              // One field height on both platforms: iOS had a 40 minimum, while
              // Android's input padding made the field taller.
              fieldStyle={styles.dropdownField}
              inputStyle={styles.dropdownInput}
            />
          </View>
        )
      )}

      {!!message && (
        <ShowMessageModal
          handleMessageModal={() => setMessage('')}
          messageModalVisible={!!message}
          showMessage={message}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />
      )}
    </View>
  );
};

export default React.memo(MultiWorkflowSection);

const styles = StyleSheet.create({
  buttonRow: {
    flexDirection: 'row',
    // At a large text size the two buttons don't fit side by side; View Form drops below.
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  multiWorkflowBtn: {
    minHeight: 30,
    minWidth: 120,
    paddingHorizontal: 7,
    marginRight: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
    backgroundColor: Colors.bgColor,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    borderColor: Colors.gray4,
    borderWidth: 1,
  },
  btnTxt: {
    color: Colors.black,
    letterSpacing: 0.5,
    fontSize: theme.fontSize.sm,
  },
  dropdown: {
    marginHorizontal: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  dropdownField: {
    minHeight: 40,
  },
  dropdownInput: {
    paddingVertical: 0,
  },
  emptyTxt: {
    alignSelf: 'center',
    color: Colors.gray2,
    fontSize: theme.fontSize.sm,
    marginBottom: theme.spacing.sm,
  },
});
