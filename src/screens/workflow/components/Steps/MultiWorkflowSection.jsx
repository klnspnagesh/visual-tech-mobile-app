import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import React, { useCallback, useMemo, useState } from 'react';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { generateUuidGlobal } from '../../../../services/Uuid';
import { insertWorkflowData, workflowApiCall } from '../../../../services/WorkFlowService';
import { processStepInstructionAttachments } from '../../../../services/AttachmentServices';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
import { useRolePermission } from '../../../../utils/rolePermissions';
import { workflowPermission, workflowReferenceTypes } from '../../WorkflowParent';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import { theme } from '../../../../theme';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';

// The step attribute may hold these as JSON strings or already parsed.
const parseList = value => {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const isMultiFlag = value => String(value) === '1' || value === true;

// multi_workflow / associated_workflow sit on the step itself or on one of its
// master_form entries ([{ master_form_id, name, multi_workflow, associated_workflow }]).
const getMultiWorkflowSource = item => {
  if (isMultiFlag(item?.multi_workflow)) return item;
  return parseList(item?.master_form).find(form => isMultiFlag(form?.multi_workflow)) ?? null;
};

export const isMultiWorkflowStep = item => !!getMultiWorkflowSource(item);

/**
 * Complete Form step with multi_workflow "1": a "Multi Workflow" button left of
 * View Form. Tapping it lists the step's associated_workflow between the buttons
 * and the step body; picking one adds that workflow to the work order, linked to
 * this step (multi_workflow + linked_wo_step_id on the add-workflow payload).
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

  // Opens the dropdown already expanded; a second tap hides it.
  const toggleDropdown = () => {
    setActiveDropdownId(open ? null : dropdownKey);
    setOpen(!open);
  };

  const multiWorkflowSource = useMemo(
    () => getMultiWorkflowSource(item),
    [item],
  );
  const associatedWorkflows = useMemo(
    () => parseList(multiWorkflowSource?.associated_workflow),
    [multiWorkflowSource],
  );
  // TODO: gate on canAddMultiWorkflow once the API sends
  // workOrders.details.tabs.workflows.multiWorkflow.create in role permissions.
  const showButton = !!multiWorkflowSource;
  console.log('Multi workflow check:', JSON.stringify({
    workorder_step_id: item?.workorder_step_id,
    multi_workflow: item?.multi_workflow,
    associated_workflow: item?.associated_workflow,
    master_form: item?.master_form,
    canAddMultiWorkflow,
  }));

  const addLinkedWorkflow = useCallback(async workflow => {
    setOpen(false);
    setActiveDropdownId(null);
    if (!isConnected) {
      setMessage('Adding a workflow needs an internet connection. Please try again when online.');
      return;
    }
    setAdding(true);
    try {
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
      console.log('Multi workflow add response:', JSON.stringify(response));

      const workflowData = response?.workflow?.workflowData ?? [];
      if (!response?.success || workflowData.length === 0) {
        const reason = response?.workflow?.workflowErrors?.[0]?.message || response?.reason;
        setMessage(reason || 'Unable to add the workflow. Please try again.');
        return;
      }

      await insertWorkflowData(workflowData, workflowData);
      const newStepIds = workflowData
        .flatMap(wf => wf?.Steps ?? [])
        .filter(step => step?.workflow_step_id)
        .map(step => ({ workflow_step_id: step.workflow_step_id }));
      if (newStepIds.length > 0) {
        await processStepInstructionAttachments(newStepIds).catch(() => {});
      }

      await batchUpdateWorkflows({
        sono,
        newWorkflowIds: workflowData.map(wf => wf?.WoWorkflow?.work_order_workflow_id),
        assignmentId,
      });
      useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(sono), { workflow: true });
    } catch (error) {
      console.error('Error adding multi workflow:', error);
      setMessage('Unable to add the workflow. Please try again.');
    } finally {
      setAdding(false);
    }
  }, [isConnected, sono, item?.workorder_step_id, assignmentId, batchUpdateWorkflows]);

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
              dropdownContainerStyle={styles.dropdownList}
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
  dropdownList: {
    maxHeight: 220,
  },
  emptyTxt: {
    alignSelf: 'center',
    color: Colors.gray2,
    fontSize: theme.fontSize.sm,
    marginBottom: theme.spacing.sm,
  },
});
