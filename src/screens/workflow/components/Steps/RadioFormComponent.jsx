import { View, Text, Pressable, Keyboard, StyleSheet, InteractionManager } from 'react-native'
import React, { useEffect, useState } from 'react'
import RadioForm, { RadioButton, RadioButtonInput, RadioButtonLabel } from 'react-native-simple-radio-button';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import Colors from '../../../../utils/Colors';
import { Varaitions } from '../../../../utils/constants';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import {  deleteWorkFlowAsync, insertWorkflowData, updateLocalDbWorkOrderStep, UpdateWorkorderstep } from '../../../../services/WorkFlowService';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { bulkUpdateUsers, deleteWorkorderWorkflowBasedOnId } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { addWorkflowSummaryFromUuid } from '../../../../services/WorkFlowServicesDemo';
import { getResponseWorkflow } from '../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import { NonRequiredStepRules } from '../../NonRequiredStepRules';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useWorkflowAsyncStore from '../../WorkflowStore/stores/WorkflowAsyncStore';
import { fetchSingleNormalizedWorkflow } from '../../WorkflowStore/Services/workflowDbService';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';

const RadioFormComponent = ({ item, sono, completeStepLevel, assignmentId, isMultiForm }) => {
  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = useState(null);
  //  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = useState(item?.choice_result != null ? Number(item.choice_result) : null);
  const orientation = HandleModeChange()
  const { fontSize } = useFontSize()
  const isConnected = useIsConnected();
  const {
    handleRemovedWorkflowData,
    handleYesOrNoModalData,
    setExpandedSteps,
    expandedSteps,
  } = useTabData();
  const statusData = useLabourStore(state => state.statusData);
  const batchUpdateWorkflows = useWorkflowAsyncStore((state) => state.batchUpdateWorkflows);
  useEffect(() => {
    if(item?.step_choice?.length > 0) {
      const result = item.step_choice.find((obj)=> obj.choice_id === item?.choice_result)
      if (result?.choice_id) {
        setSelectedYesNoChoiceId(result?.choice_id);
      } else {
        setSelectedYesNoChoiceId(null);
      }
    }
  }, [
    item?.choice_result
  ]);

    const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO, isSyncApi) => {
      try {
        const isDropdown = inputFrom === 'dropdown';
        const contentNote = isDropdown ? '' : addInput;
        const choiceResult = isDropdown ? addInput : null;
  
        // if (isDropdown) {
        //   inputitem.choice_result = addInput;
        // }
        let stepUpdate = {
          ...inputitem,
          ...(isDropdown && {choice_result: addInput}),
          content_note: contentNote,
        };
        let stepComplete;
  
        if (
          stepUpdate?.numeric_type === 'General Fields' &&
          stepUpdate?.numeric_unit === 'Max/Min input'
        ) {
          const parts = (stepUpdate?.content_note || '').split('-');
          const hasBothParts =
            parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0;
          stepComplete = hasBothParts
            ? NonRequiredStepRules(stepUpdate)
              ? 1
              : 0
            : 0;
        } else if (
          stepUpdate?.numeric_unit === 'Phone number input' ||
          stepUpdate?.numeric_unit === 'Email input'
        ) {
          let isValid = false;
          const contentNote = stepUpdate?.content_note?.trim() || '';
  
          if (stepUpdate?.numeric_unit === 'Phone number input') {
            isValid = await mobileNumberValidation(stepUpdate?.content_note);
          } else if (stepUpdate?.numeric_unit === 'Email input') {
            isValid = emailValidation(stepUpdate?.content_note);
          }
  
          const isChecked = NonRequiredStepRules(stepUpdate);
  
          stepComplete =
            contentNote.length > 0 && isValid ? (isChecked ? 1 : 0) : 0;
        }
        else if (
          item?.numeric_unit === 'Date Range' ||
          (item?.numeric_type === 'Date/Time' && item?.numeric_unit === 'Time') ||
          item?.numeric_unit === 'Timeframe'
        ) {
          const parts = (item?.content_note).split(',');
          const hasEmptyValue = parts?.some(p => p?.trim() === '');
          stepComplete = hasEmptyValue
            ? 0
            : NonRequiredStepRules(stepUpdate)
            ? 1
            : 0;
        } else {
          stepComplete = NonRequiredStepRules(stepUpdate) ? 1 : 0;
        }
        await updateStepComplete(stepUpdate?.workorder_step_id, !stepComplete);
        // item.step_complete = stepComplete;
        if (isDropdown && !isSyncApi) {
          stepUpdate = {...stepUpdate, step_complete: stepComplete};
        } else {
          const resultWfs = await completeStepLevel({
            ...stepUpdate,
            step_complete: stepComplete,
          });
        }
  
        if (
          isSyncApi &&
          (stepUpdate?.automation_work_flow_ids == null ||
            stepUpdate.automation_work_flow_ids.length === 0)
        ) {
          const choiceObj = await UpdateWorkorderstep({
            workorder_step_id: stepUpdate.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: stepUpdate.work_order_workflow_id,
            content_note: contentNote,
            choice_result: choiceResult,
            uuid_id: uuidNO,
          });
          await updateLocalDbWorkOrderStep(
            stepUpdate?.workorder_step_id,
            '',
            choiceObj?.data?.choice_result ? choiceObj?.data?.choice_result : choiceResult,
          );
        }
        const trimmedContent = stepUpdate?.content_note?.trim() ?? '';
        return stepUpdate;
      } catch (error) {}
    };


  const handleChangeRadioEventsInAutomation = async(obj, item) => {
            Keyboard.dismiss();
            const currentChoiceId = obj.choice_id;
            

            
    const getResponseWorkflowData = await getResponseWorkflow(currentChoiceId);
    // If response workflows exist
        if (getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0) {
      handleYesOrNoModalData({
        isAddOrRemoveText: currentChoiceId === item.choice_result,
        workFlowAdding: '',
      });
    }

    // If no response workflows but item has automation workflows
    if (
      getResponseWorkflowData?.[0]?.response_workflow_id?.length === 0 &&
      item.automation_work_flow_ids?.length > 0
    ) {
      handleYesOrNoModalData({ isAddOrRemoveText: true, workFlowAdding: '' });
    }

    // If automation workflows exist → open modal
    if (item.automation_work_flow_ids?.length > 0) {
      handleRemovedWorkflowData({
        isOpen: true,
        selectedResponse: item.step_choice.find(
          step => step.choice_id === currentChoiceId
        )?.response,
        removedWorkflows: item.automation_workflows_name.join(','),
        proceedButtonCallbackHandler: async () => {
          setSelectedYesNoChoiceId(currentChoiceId);
           handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData);
        },
        cancelButtonCallbackHandler: () => {
          setSelectedYesNoChoiceId(null);
          // ✅ Do NOT change selection on cancel
          // Optionally show toast or restore previous choice visually
        },
      });
    } else {
      setSelectedYesNoChoiceId(currentChoiceId);
       requestAnimationFrame(() => {
    InteractionManager.runAfterInteractions(() => {
        handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData);
    });
  });
    }
    
  };

  const handleRadioEventsOnModalConfirmation = async (obj, item, getResponseWorkflowData) => {

    try {
      const uuidNo = await generateUuiduuidv4();
      if (isConnected &&
        ((item.automation_work_flow_ids &&
          item.automation_work_flow_ids.length > 0) ||
        getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0)
      ) {
        const choiceId = obj.choice_id
        await handleYesOrNoModalData({ isOpen: true, isLoadingOrCheck: true, workFlowAdding: '', isAddOrRemoveText: item.automation_work_flow_ids?.length > 0 ? true : false });
        const choiceStepItem = await handleRadioYesNoButtonPress(
          choiceId,
          uuidNo,
          false,
        );
        const updateReqStatus = await updateReqStatusForYesOrNo(
          choiceId,
          choiceStepItem,
        );
        if (updateReqStatus?.workflow_response.length > 0) {
         await handleYesOrNoModalData({ isOpen: true, isLoadingOrCheck: true, workFlowAdding: '', isAddOrRemoveText: false });
        }
        if (updateReqStatus?.success === true) {
          const choiceAttributes = updateReqStatus?.data.choice_attribute || [];
          const matchedChoice = choiceAttributes.find(
            choiceObj => choiceObj.workflow_step_choice_id === choiceId,
          );
          const stepToUpdate = {
            ...choiceStepItem,
            image_required:
              matchedChoice?.image_required ?? item?.image_required,
            note_required: matchedChoice?.note_required ?? item?.note_required,
            automation_work_flow_ids:
              updateReqStatus?.data?.choice_result?.work_order_workflow_ids,
            automation_workflows_name:
              updateReqStatus?.data?.choice_result?.workflows_name,
          };
            await completeStepLevel(stepToUpdate);
            handleYesOrNoModalData({ workFlowAdding: updateReqStatus?.data?.choice_result?.workflows_name});
          // item.image_required = matchedChoice?.image_required ?? item?.image_required;
          // item.note_required = matchedChoice?.note_required ?? item?.note_required;
        }
        if (
          item.automation_work_flow_ids &&
          item.automation_work_flow_ids.length > 0
        ) {
          for (const id of item.automation_work_flow_ids) {
            // const {workflow_id} = await getWorkflowIdByWorkOrderWorkFlowId(id);
            await deleteWorkorderWorkflowBasedOnId(id, 0, false, sono);
            const resdel =  deleteWorkFlowAsync(
              0,
              id,
              sono,
              uuidNo,
              isConnected,
            );
          }
        }

        const insertWorkFlowForYesData = await insertWorkFlowForYes(
          updateReqStatus,
          item,
        );
        
        const newWorkflowIds = insertWorkFlowForYesData?.newWFData?.map(wf => wf.newWorkflowId) || [];
        const removeIds = item.automation_work_flow_ids || [];
        
        if (newWorkflowIds.length > 0 || removeIds.length > 0) {
          const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
          getWoStatsBasedOnId(Number(sono), {
            workflow: true,
            ...(removeIds.length > 0 && { attachment: true }),
          });
        }

        await batchUpdateWorkflows({
          sono,
          newWorkflowIds,
          preNotesEdit: {},
          combinedLineData: [],
          removeIds,
          assignmentId
        });

        // handleYesOrNoModalData({ isOpen: false });
        // return finalWorkflows;
      } else {

         handleRadioYesNoButtonPress(obj.choice_id, uuidNo, true);
      }
    } catch (error) {
      handleYesOrNoModalData({ isOpen: false });
      // Optionally notify user here
    }
  };

  const handleRadioYesNoButtonPress =  (choiceId, uuidNo, isSyncApi) => {
    const isAlreadySelected = selectedYesNoChoiceId === choiceId  ? '' : choiceId;
    return  addinputFunction(
      item,
      isAlreadySelected,
      'dropdown',
      uuidNo,
      isSyncApi
    );
  };
  const updateReqStatusForYesOrNo = async (choiceId, item) => {
    try {
      let request_body = {
        workorder_step_id: MathTruncHandler(item?.workorder_step_id),
        workorder_id: MathTruncHandler(sono),
        workorder_workflow_id: MathTruncHandler(item?.work_order_workflow_id),
        content_note: item?.content_note || '',
        choice_result: item?.choice_result || null,
      };
      if (!isConnected) return;
      const response = await UpdateWorkorderstep(request_body);

      return response;
    } catch (err) {
      throw err;
    }
  };

  const insertWorkFlowForYes = async (response, stepToUpdate) => {
    try {
      if (response !== null) {
        if (response?.success === true) {
          handleYesOrNoModalData({ isLoadingOrCheck: false });

          await updateLocalDbWorkOrderStep(
            stepToUpdate?.workorder_step_id,
            '',
            response?.data?.choice_result,
          );
          await bulkUpdateUsers(response?.updated_workflows);
          // item.automation_work_flow_ids =
          //   response?.data?.choice_result?.work_order_workflow_ids;
          // item.automation_workflows_name =
          //   response?.data?.choice_result?.workflows_name;
          const result = await insertWorkflowData(
            response?.workflow_response,
            response?.workflow_response[0]?.Steps,
          );
          return { updatedWorkflows: response?.updated_workflows , newWFData: result?.results};
        }
      } else {
        const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        const result = await addWorkflowSummaryFromUuid(
          request_body,
          {
            id: techCode
            // techcode
            , sponsor: loggedInSponsor
          },
          sono,
          selOptions, // these are not sure what data we need to send, currently i'm putting fallback, becuase there is no proper reference in the oiriginal code
        );

        await Promise.all(
          result?.workflowData.map(async workflowData => {
            try {
              const addedWorkflow = await fetchSingleNormalizedWorkflow(
                sono,
                workflowData?.work_order_workflow_id,
                assignmentId
              );
            } catch (err) {
              console.error('Offline workflow error:', err);
            }
          }),
        );
        return result;
      }
    } catch (err) {
      throw err;
    }
  };
  if(isMultiForm){
    return (<RadioForm
      formHorizontal={false}
      animation={true}
      style={WorkFlowStyles.topview}>
      {item?.step_choice.map((obj, i) => (
        <Pressable
          key={obj.choice_id ? String(obj.choice_id) : `null-${i}`}
          disabled= {statusData?.complete_status == 1}
          onPress={() => {
                  handleChangeRadioEventsInAutomation(obj, item);
          }}>
          <View pointerEvents='none'>
            <RadioButton labelVertical={true}>
              <RadioButtonInput
                obj={obj}
                index={i}
                isSelected={
                  obj.choice_id == selectedYesNoChoiceId
                }
                borderWidth={1}
                buttonInnerColor={Colors.black3}
                buttonOuterColor={
                  obj.choice_id == selectedYesNoChoiceId
                    ? Colors.black3
                    : Colors.black3
                }
                buttonSize={20}
                buttonOuterSize={25}
                buttonStyle={WorkFlowStyles.btnstyle2}
                buttonWrapStyle={WorkFlowStyles.btnWrap}
              />
              <RadioButtonLabel
                obj={obj}
                index={i}
                labelStyle={WorkFlowStyles.labelview}
                labelWrapStyle={{}}
              />
              <Text style={WorkFlowStyles.res(fontSize)}>
                {obj.response}
              </Text>
            </RadioButton>
          </View>
        </Pressable>
      ))}
    </RadioForm>)
  } else {
  return (
    <RadioForm
      formHorizontal={true}
      animation={true}
      style={WorkFlowStyles.topradio}>
      {[...(item?.step_choice || [])].sort((a, b) => {
  const order = { Yes: 1, No: 2, Other: 3 };
  return (order[a.response] || 99) - (order[b.response] || 99);
})
        .map((obj, i) => (
          <Pressable
            key={obj.choice_id ? String(obj.choice_id) : `null-${i}`}
            onPress={() => handleChangeRadioEventsInAutomation(obj, item)}
            disabled= {statusData?.complete_status == 1}
          >
            <View pointerEvents='none' style={WorkFlowStyles.yesRadiobtn(orientation)}>
              <RadioButton labelVertical={true} >
                <RadioButtonInput
                  obj={obj}
                  index={i}
                  isSelected={
                    obj.choice_id == selectedYesNoChoiceId
                  }
                  borderWidth={1}
                  buttonInnerColor={Colors.black3}
                  buttonOuterColor={
                    obj.choice_id == selectedYesNoChoiceId
                      ? Colors.black3
                      : Colors.black3
                  }
                  buttonSize={20}
                  buttonOuterSize={23}
                  buttonStyle={WorkFlowStyles.btnstyle}
                  buttonWrapStyle={WorkFlowStyles.btnWrapStyle}
                />

                <RadioButtonLabel
                  obj={obj}
                  index={i}
                  labelStyle={WorkFlowStyles.yesnobtn}
                  labelWrapStyle={{}}
                  label="testing"
                />
              </RadioButton>
              <View style={styles.ml5}>
                {orientation === Varaitions.LANDSCAPE ? (
                  <Text style={WorkFlowStyles.onelineText(fontSize)}>
                    {obj.response}
                  </Text>
                ) : (
                  <View style={WorkFlowStyles.selectedView}>
                    <Text
                      style={WorkFlowStyles.yesSelected(fontSize)}>
                      {obj.response}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        ))}
    </RadioForm>
  )
}
}
export default React.memo(RadioFormComponent);

const styles = StyleSheet.create({
  ml5: { marginLeft: 5 },
})