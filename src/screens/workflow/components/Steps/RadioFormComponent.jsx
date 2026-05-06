import { View, Text, Pressable, Keyboard, StyleSheet, InteractionManager } from 'react-native'
import React, { useEffect, useState } from 'react'
import RadioForm, { RadioButton, RadioButtonInput, RadioButtonLabel } from 'react-native-simple-radio-button';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import Colors from '../../../../utils/Colors';
import { Varaitions, action, referenceType, tableName, transactionType } from '../../../../utils/constants';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { DeleteOfflineCreatedWorkflow, deleteWorkFlowAsync, insertWorkflowData, updateLocalDbWorkOrderStep, UpdateWorkorderstep } from '../../../../services/WorkFlowService';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { bulkUpdateUsers, deleteWorkorderWorkflowBasedOnId } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { insertTransactionFromObject, priorityValc } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import Environment from '../../../../config/Environment';
import { addWorkflowSummaryFromUuid } from '../../../../services/WorkFlowServicesDemo';
import { getResponseWorkflow, getworkflows } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import { NonRequiredStepRules } from '../../NonRequiredStepRules';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import { fetchSingleNormalizedWorkflow } from '../../WorkflowStore/Services/workflowDbService';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';

const RadioFormComponent = ({ item, sono, completeStepLevel, assignmentId, isMultiForm }) => {
  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = useState(null);
  const orientation = HandleModeChange();
  const { fontSize } = useFontSize();
  const isConnected = useIsConnected();
  const { handleRemovedWorkflowData, handleYesOrNoModalData } = useTabData();
  const statusData = useLabourStore(state => state.statusData);
  const batchUpdateWorkflows = useWorkflowAsyncStore((state) => state.batchUpdateWorkflows);

  useEffect(() => {
    if (item?.step_choice?.length > 0) {
      const result = item.step_choice.find((obj) => obj.choice_id === item?.choice_result);
      setSelectedYesNoChoiceId(result?.choice_id ?? null);
    }
  }, [item?.choice_result]);

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const computeStepComplete = async (step) => {
    const { numeric_type, numeric_unit, content_note } = step;

    if (numeric_type === 'General Fields' && numeric_unit === 'Max/Min input') {
      const [a, b] = (content_note || '').split('-');
      return a?.trim() && b?.trim() ? (NonRequiredStepRules(step) ? 1 : 0) : 0;
    }

    if (numeric_unit === 'Phone number input' || numeric_unit === 'Email input') {
      const trimmed = content_note?.trim() || '';
      const isValid = numeric_unit === 'Phone number input'
        ? await mobileNumberValidation(content_note)
        : emailValidation(content_note);
      return trimmed && isValid ? (NonRequiredStepRules(step) ? 1 : 0) : 0;
    }

    if (
      numeric_unit === 'Date Range' ||
      (numeric_type === 'Date/Time' && numeric_unit === 'Time') ||
      numeric_unit === 'Timeframe'
    ) {
      const hasEmpty = (content_note || '').split(',').some(p => !p.trim());
      return hasEmpty ? 0 : (NonRequiredStepRules(step) ? 1 : 0);
    }

    return NonRequiredStepRules(step) ? 1 : 0;
  };

  const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO, isSyncApi) => {
    try {
      const isDropdown = inputFrom === 'dropdown';
      const contentNote = isDropdown ? '' : addInput;
      const choiceResult = isDropdown ? addInput : null;

      let stepUpdate = {
        ...inputitem,
        ...(isDropdown && { choice_result: addInput }),
        content_note: contentNote,
      };

      const stepComplete = await computeStepComplete(stepUpdate);
      await updateStepComplete(stepUpdate.workorder_step_id, !stepComplete);

      if (isDropdown && !isSyncApi) {
        stepUpdate = { ...stepUpdate, step_complete: stepComplete };
      } else {
        await completeStepLevel({ ...stepUpdate, step_complete: stepComplete });
      }
      if (isSyncApi && !stepUpdate.automation_work_flow_ids?.length) {
        const choiceObj = await UpdateWorkorderstep({
          workorder_step_id: stepUpdate.workorder_step_id,
          workorder_id: sono,
          workorder_workflow_id: stepUpdate.work_order_workflow_id,
          content_note: contentNote,
          choice_result: choiceResult,
          uuid_id: uuidNO,
        });
        await updateLocalDbWorkOrderStep(
          stepUpdate.workorder_step_id,
          '',
          choiceObj?.data?.choice_result ?? choiceResult,
        );
      }

      return stepUpdate;
    } catch {}
  };

  const handleRadioYesNoButtonPress = (choiceId, uuidNo, isSyncApi) => {
    const choiceValue = selectedYesNoChoiceId === choiceId ? '' : choiceId;
    return addinputFunction(item, choiceValue, 'dropdown', uuidNo, isSyncApi);
  };

  const deleteOldWorkflows = async (ids, uuidNo) => {
    for (const id of ids) {
      await deleteWorkorderWorkflowBasedOnId(id, 0, false, sono);
      deleteWorkFlowAsync(0, id, sono, uuidNo, isConnected);
      DeleteOfflineCreatedWorkflow(
        0,
        sono,
        id,
      );
      
    }
  };

  const updateReqStatusForYesOrNo = (stepItem) => {
    if (!isConnected) return;
    return UpdateWorkorderstep({
      workorder_step_id: MathTruncHandler(stepItem?.workorder_step_id),
      workorder_id: MathTruncHandler(sono),
      workorder_workflow_id: MathTruncHandler(stepItem?.work_order_workflow_id),
      content_note: stepItem?.content_note || '',
      choice_result: stepItem?.choice_result || null,
    });
  };

  const insertWorkFlowForYes = async (response, stepToUpdate) => {
    try {
      if (response?.success === true) {
        handleYesOrNoModalData({ isLoadingOrCheck: false });
        await updateLocalDbWorkOrderStep(stepToUpdate?.workorder_step_id, '', response?.data?.choice_result);
        await bulkUpdateUsers(response?.updated_workflows);
        const result = await insertWorkflowData(response?.workflow_response, response?.workflow_response[0]?.Steps);
        return { updatedWorkflows: response?.updated_workflows, newWFData: result?.results };
      }
    } catch (err) {
      throw err;
    }
  };

  // ─── Online path (connected + automation or response workflows) ──────────────

  const handleOnlineConfirmation = async (obj, item, uuidNo) => {
    const choiceId = obj.choice_id;

    await handleYesOrNoModalData({
      isOpen: true, isLoadingOrCheck: true, workFlowAdding: '',
      isAddOrRemoveText: item.automation_work_flow_ids?.length > 0,
    });

    const choiceStepItem = await handleRadioYesNoButtonPress(choiceId, uuidNo, false);
    const updateReqStatus = await updateReqStatusForYesOrNo(choiceStepItem);

    if (updateReqStatus?.workflow_response?.length > 0) {
      await handleYesOrNoModalData({ isOpen: true, isLoadingOrCheck: true, workFlowAdding: '', isAddOrRemoveText: false });
    }

    if (updateReqStatus?.success === true) {
      const matchedChoice = (updateReqStatus?.data?.choice_attribute || [])
        .find(c => c.workflow_step_choice_id === choiceId);
      await completeStepLevel({
        ...choiceStepItem,
        image_required: matchedChoice?.image_required ?? item?.image_required,
        note_required: matchedChoice?.note_required ?? item?.note_required,
        automation_work_flow_ids: updateReqStatus?.data?.choice_result?.work_order_workflow_ids,
        automation_workflows_name: updateReqStatus?.data?.choice_result?.workflows_name,
      });
      handleYesOrNoModalData({ workFlowAdding: updateReqStatus?.data?.choice_result?.workflows_name });
    }

    await deleteOldWorkflows(item.automation_work_flow_ids || [], uuidNo);

    const insertResult = await insertWorkFlowForYes(updateReqStatus, item);
    const newWorkflowIds = insertResult?.newWFData?.map(wf => wf.newWorkflowId) || [];
    const removeIds = item.automation_work_flow_ids || [];

    if (newWorkflowIds.length > 0 || removeIds.length > 0) {
      useWorkOrderListStore.getState().getWoStatsBasedOnId(Number(sono), {
        workflow: true,
        ...(removeIds.length > 0 && { attachment: true }),
      });
    }

    await batchUpdateWorkflows({ sono, newWorkflowIds, preNotesEdit: {}, combinedLineData: [], removeIds, assignmentId });
  };

  // ─── Offline path (or online with no automation) ─────────────────────────────

  const handleOfflineConfirmation = async (obj, item, getResponseWorkflowData, uuidNo) => {
    const hasAutomation = item.automation_work_flow_ids?.length > 0;
    const hasResponseWf = getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0;

    const choiceStepItem = await handleRadioYesNoButtonPress(obj.choice_id, uuidNo, true);

    // No automation to process — addinputFunction already handled the step update
    if (!(hasAutomation || hasResponseWf) || !choiceStepItem) return;

    await handleYesOrNoModalData({
      isOpen: true, isLoadingOrCheck: true, workFlowAdding: '',
      isAddOrRemoveText: hasAutomation,
    });

    await UpdateWorkorderstep({
      workorder_step_id: choiceStepItem.workorder_step_id,
      workorder_id: sono,
      workorder_workflow_id: choiceStepItem.work_order_workflow_id,
      content_note: choiceStepItem.content_note || '',
      choice_result: choiceStepItem.choice_result || null,
      uuid_id: uuidNo,
    });
    const removeIds = item.automation_work_flow_ids || [];
    await deleteOldWorkflows(removeIds, uuidNo);

    const responseWorkflowIds = getResponseWorkflowData?.[0]?.response_workflow_id?.[0]?.reference_ids || [];
    const newWorkflowIds = [];
    let selOptions = [];

    if (responseWorkflowIds.length > 0) {
      selOptions = await Promise.all(
        responseWorkflowIds.map(async (wf_id) => {
          const wf = (await getworkflows(wf_id))?.[0];
          return {
            workflow_id: wf_id,
            sponsor_id: wf?.sponsor_id,
            workflow_name: wf?.name || wf?.workflow_name || '',
            note: wf?.note || '',
            uuid_id: await generateUuiduuidv4(),
            line_number: wf?.line_number || 0,
          };
        })
      );
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const requestUrl = Environment.ninePackUrl + '/workorder_workflow/addWorkflowSumamryUuid';

      // Insert workflows into local DB first so fetchSingleNormalizedWorkflow has data to read
      await addWorkflowSummaryFromUuid(
        { uuid: uuidNo },
        { id: techCode, sponsor: loggedInSponsor },
        sono,
        selOptions,
      );

      for (const data of selOptions) {
        const request_body = {
          device_local_db_id: 2,
          device_id: referenceType?.device_id,
          action: action?.POST,
          uuid: data?.uuid_id,
          reference_type: referenceType?.WORK_FLOW,
          data: {
            workorder_id: sono,
            workflows: [{
              workflow: data?.workflow_id,
              label: data?.workflow_name,
              note: data?.note,
              line_number: data?.line_number,
            }],
            line_numbers: [],
          },
        };
        const transaction_object = {
          table_name: tableName?.work_order_workflow,
          transaction_type: transactionType.TYPE_ADD,
          index_id: 0,
          server_sync: false,
          client_id: data?.uuid_id,
          request_uri: requestUrl,
          transaction_data: JSON.stringify(request_body),
          priority: priorityValc(transactionType.TYPE_ADD),
        };
        await insertTransactionFromObject(transaction_object, null);
        try {
          await fetchSingleNormalizedWorkflow(sono, data.uuid_id, assignmentId);
          newWorkflowIds.push(data.uuid_id);
        } catch {}
      }
    }

    useWorkOrderListStore.getState().getWoStatsBasedOnId(Number(sono), { workflow: true, attachment: true });
    await batchUpdateWorkflows({ sono, newWorkflowIds, preNotesEdit: {}, combinedLineData: [], removeIds, assignmentId });

    const workflowNames = selOptions.map(o => o.workflow_name);
    await updateLocalDbWorkOrderStep(choiceStepItem.workorder_step_id, '', {
      choice_result: obj.choice_id,
      work_order_workflow_ids: newWorkflowIds,
      workflows_name: workflowNames,
    });
    await completeStepLevel({
      ...choiceStepItem,
      automation_work_flow_ids: newWorkflowIds,
      automation_workflows_name: workflowNames,
    });
    handleYesOrNoModalData({ isOpen: false, workFlowAdding: workflowNames });
  };

  // ─── Entry point ─────────────────────────────────────────────────────────────

  const handleRadioEventsOnModalConfirmation = async (obj, item, getResponseWorkflowData) => {
    try {
      const uuidNo = await generateUuiduuidv4();
      const hasAutomation = item.automation_work_flow_ids?.length > 0;
      const hasResponseWf = getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0;

      if (isConnected && (hasAutomation || hasResponseWf)) {
        await handleOnlineConfirmation(obj, item, uuidNo);
      } else {
        await handleOfflineConfirmation(obj, item, getResponseWorkflowData, uuidNo);
      }
    } catch {
      handleYesOrNoModalData({ isOpen: false });
    }
  };
  
  const handleChangeRadioEventsInAutomation = async (obj, item) => {
    Keyboard.dismiss();
    const currentChoiceId = obj.choice_id;
    const getResponseWorkflowData = await getResponseWorkflow(currentChoiceId);
    const hasResponseWf = getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0;
    const hasAutomation = item.automation_work_flow_ids?.length > 0;

    if (hasResponseWf) {
      handleYesOrNoModalData({ isAddOrRemoveText: currentChoiceId === item.choice_result, workFlowAdding: '' });
    } else if (hasAutomation) {
      handleYesOrNoModalData({ isAddOrRemoveText: true, workFlowAdding: '' });
    }

    if (hasAutomation) {
      handleRemovedWorkflowData({
        isOpen: true,
        selectedResponse: item.step_choice.find(s => s.choice_id === currentChoiceId)?.response,
        removedWorkflows: item.automation_workflows_name.join(','),
        proceedButtonCallbackHandler: () => {
          setSelectedYesNoChoiceId(currentChoiceId);
          handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData);
        },
        cancelButtonCallbackHandler: () => setSelectedYesNoChoiceId(null),
      });
    } else {
      setSelectedYesNoChoiceId(currentChoiceId);
      requestAnimationFrame(() => {
        InteractionManager.runAfterInteractions(() =>
          handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData)
        );
      });
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────────

  if (isMultiForm) {
    return (
    <RadioForm formHorizontal={false} animation={true} style={WorkFlowStyles.topview}>
      {item?.step_choice.map((obj, i) => (
        <Pressable
          key={obj.choice_id ? String(obj.choice_id) : `null-${i}`}
          disabled={statusData?.complete_status == 1}
          onPress={() => handleChangeRadioEventsInAutomation(obj, item)}>
          <View pointerEvents='none'>
            <RadioButton labelVertical={true}>
              <RadioButtonInput
                obj={obj}
                index={i}
                isSelected={obj.choice_id == selectedYesNoChoiceId}
                borderWidth={1}
                buttonInnerColor={Colors.black3}
                buttonOuterColor={Colors.black3}
                buttonSize={20}
                buttonOuterSize={25}
                buttonStyle={WorkFlowStyles.btnstyle2}
                buttonWrapStyle={WorkFlowStyles.btnWrap}
              />
              <RadioButtonLabel obj={obj} index={i} labelStyle={WorkFlowStyles.labelview} labelWrapStyle={{}} />
              <Text style={WorkFlowStyles.res(fontSize)}>{obj.response}</Text>
            </RadioButton>
          </View>
        </Pressable>
      ))}
    </RadioForm>
  );
}

  return (
    <RadioForm formHorizontal={true} animation={true} style={WorkFlowStyles.topradio}>
      {[...(item?.step_choice || [])]
        .sort((a, b) => {
          const order = { Yes: 1, No: 2, Other: 3 };
          return (order[a.response] || 99) - (order[b.response] || 99);
        })
        .map((obj, i) => (
          <Pressable
            key={obj.choice_id ? String(obj.choice_id) : `null-${i}`}
            onPress={() => handleChangeRadioEventsInAutomation(obj, item)}
            disabled={statusData?.complete_status == 1}>
            <View pointerEvents='none' style={WorkFlowStyles.yesRadiobtn(orientation)}>
              <RadioButton labelVertical={true}>
                <RadioButtonInput
                  obj={obj}
                  index={i}
                  isSelected={obj.choice_id == selectedYesNoChoiceId}
                  borderWidth={1}
                  buttonInnerColor={Colors.black3}
                  buttonOuterColor={Colors.black3}
                  buttonSize={20}
                  buttonOuterSize={23}
                  buttonStyle={WorkFlowStyles.btnstyle}
                  buttonWrapStyle={WorkFlowStyles.btnWrapStyle}
                />
                <RadioButtonLabel obj={obj} index={i} labelStyle={WorkFlowStyles.yesnobtn} labelWrapStyle={{}} label="testing" />
              </RadioButton>
              <View style={styles.ml5}>
                {orientation === Varaitions.LANDSCAPE ? (
                  <Text style={WorkFlowStyles.onelineText(fontSize)}>{obj.response}</Text>
                ) : (
                  <View style={WorkFlowStyles.selectedView}>
                    <Text style={WorkFlowStyles.yesSelected(fontSize)}>{obj.response}</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        ))}
    </RadioForm>
  );
};

export default React.memo(RadioFormComponent);

const styles = StyleSheet.create({
  ml5: { marginLeft: 5 },
});
