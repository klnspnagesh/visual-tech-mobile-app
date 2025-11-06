import { MathTruncHandler } from '../../../components/MathTruncHandler';
import {saveUserInLocalStorageAsync} from '../../../services/LocalStorage';
import {getAttachmentDetailsByFilename} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {woFlowResponse} from '../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { notesTagsTypes } from '../../../utils/constants';
import { deleteWorkflowEquipFun } from '../../equipment/workflows/workflowEquipUtils';

export async function processSocketWorkOrderData({
  fetchFlag,
  workOrderData,
  sono,
  workflows,
  setworkflows,
  resetFlagForSocketRender,
  expandedSteps,
  setExpandedSteps,
  setWorkOrderList,
  setServiceOrderNotes,
  setworkodrDetailsTags
}) {
  if (
    fetchFlag &&
    Array.isArray(workOrderData) &&
    workOrderData[0]?.tableName !== 'work_order_equipment'
  ) {
    const workOrderId = workOrderData?.[0]?.[0]?.work_order_id || workOrderData?.[0]?.work_order_id ;
    if (parseInt(workOrderId) !== parseInt(sono) && workOrderData[0]?.tableName !== 'equipment') return;

    if (workOrderData.length > 0) {
      const firstItem = workOrderData[0][0];
      if (
        Array.isArray(workOrderData[0]) &&
        firstItem?.tableName === 'work_order_workflow' && firstItem?.operation === 'INSERT'
      ) {
        const workflowStepRecords = [];
        const workflowOnlyRecords = [];

        workOrderData.forEach(batch => {
          const hasWorkflow = batch.some(
            record => record.tableName === 'work_order_workflow',
          );
          const hasWorkflowStep = batch.some(
            record => record.tableName === 'work_order_workflow_step',
          );

          if (hasWorkflow && hasWorkflowStep) {
            workflowStepRecords.push(batch);
          } else if (hasWorkflow) {
            workflowOnlyRecords.push(...batch);
          }
        });

        if (workflowStepRecords.length > 0 || workflowOnlyRecords.length > 0) {
          await handleWorkflowSocket(
            workflowStepRecords,
            workflowOnlyRecords,
            sono,
            workflows,
            setworkflows,
            expandedSteps,
            setExpandedSteps,
          );
        }
      } else if (workOrderId !== '') {
        await handleWorkOrderOperation(
          workOrderData,
          sono,
          setworkflows,
          setServiceOrderNotes,
          setWorkOrderList,
          setworkodrDetailsTags
        );
      }

      resetFlagForSocketRender();
    }
  } else if (typeof workOrderData === 'object' &&
  workOrderData !== null &&
  !Array.isArray(workOrderData)) {
    const workOrderId = Number(workOrderData?.work_order_id);
    if (workOrderId !== Number(sono)) return;

    await handleSingleWorkOrderObject(workOrderData, setworkflows, setServiceOrderNotes, setWorkOrderList, sono, setworkodrDetailsTags);

    resetFlagForSocketRender();
  } else if( Array.isArray(workOrderData) && workOrderData[0]?.tableName === 'work_order_equipment' && workOrderData[0]?.operation === 'INSERT'){
const workOrderId = workOrderData[0].work_order_id
    if (workOrderId !== Number(sono)) return;
      const newEquipment = workOrderData[1]?.objects?.[0];
 
      if (newEquipment && typeof newEquipment === 'object') {
        setWorkOrderList(existingEquipmentList => {
          const alreadyExists = existingEquipmentList.some(
            item => item.equipment_id === newEquipment.equipment_id
          );
 
          if (alreadyExists) {
            return existingEquipmentList;
          }
 
          return [...existingEquipmentList, newEquipment];
        });
      }
  } else{
  }
}

const handleWorkflowSocket = async (
  workflowData,
  workflowOnlyRecords,
  sono,
  workflows,
  setworkflows,
  expandedSteps,
  setExpandedSteps,
) => {
  try {
    let updatedWorkflows = [...workflows]; // Preserve existing workflows
    const seenWorkflowIds = new Set(
      updatedWorkflows.map(wf => wf.work_order_workflow_id),
    );

    // ✅ Extract unique workflow IDs from workflowData
    const uniqueWorkflowIds = new Set();
    workflowData.forEach(workflowBatch => {
      workflowBatch.forEach(record => {
        if (record.tableName === 'work_order_workflow') {
          record.objects.forEach(obj => {
            const workflowId = obj.work_order_workflow_id;
            if (workflowId && !seenWorkflowIds.has(workflowId)) {
              uniqueWorkflowIds.add(workflowId);
            }
          });
        }
      });
    });

    // ✅ Fetch workflows asynchronously
    const fetchedWorkflows = await Promise.all(
      Array.from(uniqueWorkflowIds).map(async workflowId => {
        const addedWorkflow = await woFlowResponse(sono, workflowId);
        return addedWorkflow?.[0] || null;
      }),
    );

    // ✅ Push only unique fetched workflows
    const workflowIdSet = new Set(
      updatedWorkflows.map(wf => wf.work_order_workflow_id),
    );

    fetchedWorkflows.forEach(wf => {
      if (wf && !workflowIdSet.has(wf.work_order_workflow_id)) {
        updatedWorkflows.push(wf);
        workflowIdSet.add(wf.work_order_workflow_id);
      }
    });

    // ✅ Merge line number updates from `workflowOnlyRecords`
    const flattenedRecords = workflowOnlyRecords.flat();
    const latestWorkflowMap = new Map();

    flattenedRecords.forEach(record => {
      if (record.tableName !== 'work_order_workflow') return;

      record.objects.forEach(obj => {
        const id = parseInt(obj.work_order_workflow_id);
        latestWorkflowMap.set(id, obj); // Overwrites with latest
      });
    });

    updatedWorkflows = updatedWorkflows.map(workflow => {
      const id = parseInt(workflow.work_order_workflow_id);
      const matchingObj = latestWorkflowMap.get(id);

      if (matchingObj) {
        return {
          ...workflow,
          line_number: matchingObj.line_number ?? workflow.line_number,
          workflow_note: matchingObj.note || '',
          workflow_complete: Number(matchingObj.workflow_complete ?? 0) || 0,
        };
      }

      return workflow;
    });
    let initialExpandedSteps = {...expandedSteps};
    updatedWorkflows?.forEach(workflow => {
      workflow?.Workflows_steps?.forEach(step => {
        if (step?.children?.length > 0) {
          initialExpandedSteps[step.workorder_step_id] = true;
        }
      });
    });
    await saveUserInLocalStorageAsync(initialExpandedSteps, 'expandedSteps');
    setExpandedSteps(initialExpandedSteps);
    // ✅ Final single state update
    setworkflows(await sortWorkflowsAsync(updatedWorkflows));
  } catch (error) {
    console.error('Error processing workflow data:', error);
  }
};

const sortWorkflowsAsync = async workflows => {
  return workflows.sort((a, b) => a.line_number - b.line_number);
};

async function handleWorkOrderOperation(
  data,
  sono,
  setworkflows,
  setServiceOrderNotes,
  setWorkOrderList,
  setworkodrDetailsTags
) {
  const [record1, record2, record3] = data;
  if (
    (record1?.operation === 'INSERT' || record1?.operation === 'UPDATE') &&
    record1?.tableName === 'note' 
  ) {
    if( record1?.objects[0]?.reference_type ===
      notesTagsTypes.work_order_workflow_step){

    // Note logic
    const stepId = record1?.objects[0]?.reference_id;
    const newNote = record1?.objects[0];

    setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Workflows_steps: workflow.Workflows_steps.map(step => {
          const updateStep = s => {
            if (parseInt(s.workorder_step_id) === parseInt(stepId)) {
              const updatedNotes =
                record1.operation === 'INSERT'
                  ? [...(s.notes?.workorder_workflow_step_notes || []), newNote]
                  : [newNote];

              return {
                ...s,
                notes: {
                  ...s.notes,
                  workorder_workflow_step_notes: updatedNotes,
                },
              };
            }
            return s;
          };

          return {
            ...updateStep(step),
            children: step.children?.map(updateStep) || step.children,
          };
        }),
      })),
    );
  } else if (record1?.objects[0]?.reference_type === notesTagsTypes.work_order) {
    const operation = record1?.operation;
    setServiceOrderNotes(existingNotes => {
      const noteOperation = record1;
      const newNote = noteOperation?.objects?.[0];
      const newNoteId = newNote?.note_id;

      if (operation === 'INSERT') {
        return Array.isArray(existingNotes)
          ? [...existingNotes, newNote]
          : [newNote];
      }

      if (operation === 'UPDATE') {
        return Array.isArray(existingNotes)
          ? existingNotes.map(note =>
              String(note.note_id) === String(newNoteId)
                ? {...note, ...newNote}
                : note,
            )
          : [newNote];
      }

      return existingNotes;
    });
  }
  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'work_order_workflow_step'
  ) {
    const stepId = record1?.objects[0]?.work_order_workflow_step_id;
    const obj = record1?.objects[0];
    
setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Workflows_steps: workflow.Workflows_steps.map(updateStep),
      })),
    );
 
    function updateStep(step) {
      const updatedStep = {...step};
 
      if (Number(step.workorder_step_id) === Number(stepId)) {
        let choiceResdata = {};
        try {
          choiceResdata =
            typeof obj?.choice_result === 'string'
              ? JSON.parse(obj.choice_result)
              : obj?.choice_result || {};
        } catch (e) {
          console.error('Failed to parse choice_result:', e);
        }
 
        Object.assign(updatedStep, {
          content_note: obj.content_note,
          choice_result: choiceResdata?.choice_result,
          automation_work_flow_ids: choiceResdata?.work_order_workflow_ids || [],
          automation_workflows_name: choiceResdata?.workflows_name,
          step_complete: Number(obj.step_complete),
        });
      }
 
      if (step.children?.length) {
        updatedStep.children = step.children.map(updateStep);
      }
 
      return updatedStep;
    }
  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'work_order_workflow'
  ) {
    const workflowId = record1?.objects?.[0]?.work_order_workflow_id;
    const equipmentId = record1?.objects?.[0]?.equipment_id;
    const woequip = [{...record2?.objects?.[0], ...record3?.objects?.[0]}];
    setworkflows(prev =>
      prev.map(workflow => {
        if (
          Number(workflow.work_order_workflow_id) !== Number(workflowId)
        ) {
          return workflow;
        }

        // 🧹 Sanitize Equipments: remove null/undefined/empty objects
        const validEquipments = Array.isArray(workflow.Equipments)
          ? workflow.Equipments.filter(
              e => e && typeof e === 'object' && e.equipment_id != null,
            )
          : [];

        const existingIds = new Set(
          validEquipments.map(e => Number(e.equipment_id)),
        );

        const newEquipments = woequip.filter(
          e =>
            e &&
            e.equipment_id != null &&
            !existingIds.has(Number(e.equipment_id)),
        );
        return {
          ...workflow,
          Equipments: equipmentId == null ? [] : [...validEquipments, ...newEquipments],
          workflow_note: record1?.objects?.[0]?.note || '',
          line_number:
            record1?.objects?.[0]?.line_number ?? workflow.line_number,
          workflow_complete:
            Number(record1?.objects?.[0]?.workflow_complete) || 0,
        };
      }),
    );
  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'equipment'
  ){
    const updatedEquipment = record1?.objects?.[0];
    const incomingEquipmentId = updatedEquipment?.equipment_id;

    setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Equipments: workflow.Equipments.map(equip => {
          if (Number(equip.equipment_id) === Number(incomingEquipmentId)) {
            return {
              ...equip,
              ...updatedEquipment,
            };
          }
          return equip;
        }),
      })),
    );
              setWorkOrderList(existingEquipmentList =>
                existingEquipmentList.map(existingEquipment =>
                  Number(existingEquipment.equipment_id) === Number(incomingEquipmentId)
                    ? { ...existingEquipment, ...updatedEquipment }
                    : existingEquipment,
                ),
              );
  } else if (
    record1?.operation === 'INSERT' &&
    record1?.tableName === 'attachment'
  ) {
    const refId = record1?.objects[0]?.reference_id;
    const newAttachment = record1?.objects[0];

    const attachSocket = await getAttachmentDetailsByFilename(
      sono,
      '',
      newAttachment.reference_id,
      newAttachment.filename,
    );

    setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Workflows_steps: workflow.Workflows_steps.map(step => {
          const updateStep = s => {
            if (parseInt(s.workorder_step_id) === parseInt(refId)) {
              return {
                ...s,
                attachment_list: [
                  ...(s.attachment_list || []),
                  ...attachSocket,
                ],
              };
            }
            return s;
          };

          return {
            ...updateStep(step),
            children: step.children?.map(updateStep) || step.children,
          };
        }),
      })),
    );
  } else if (record1?.operation === 'INSERT' && record1?.tableName === 'tag') {
    const refId = record1?.objects[0]?.reference_id;
    const newTagData = record1?.objects[0];
    const refType = record1?.objects[0]?.reference_type;
    if(refType === notesTagsTypes.work_order){
    setworkodrDetailsTags(prevTags => [...prevTags, newTagData]);
    } else{
    setworkflows(prev =>
      prev.map(workflow => {
        if (parseInt(workflow.work_order_workflow_id) === refId) {
          // ✅ Match workflow by reference ID
          return {
            ...workflow,
            tags: [...(workflow.tags || []), newTagData], // ✅ Add new attachment to tags
          };
        } else {
        }
        return workflow;
      }),
    );
  }
  }
}

async function handleSingleWorkOrderObject(record, setworkflows, setServiceOrderNotes, setWorkOrderList, sono, setworkodrDetailsTags) {
  const {tableName, operation, objects = []} = record;
  const obj = objects[0];
  if (operation === 'DELETE' && tableName === 'work_order_workflow') {
    setworkflows(prev =>
      prev.filter(
        w =>
          parseInt(w.work_order_workflow_id) !==
          parseInt(obj?.work_order_workflow_id),
      ),
    );
  } else if (operation === 'DELETE' && tableName === 'note') {
    const noteId = obj?.note_id;
    const refType = obj?.reference_type;
    const refId = obj?.reference_id;
    if (refType === notesTagsTypes.work_order_workflow_step) {
      setworkflows(prev =>
        prev.map(workflow => ({
          ...workflow,
          Workflows_steps: workflow.Workflows_steps.map(step => {
            const filterNotes = notes =>
              notes?.filter(note => Number(note.note_id) !== Number(noteId)) || [];

            const stepMatches = Number(step.workorder_step_id) === Number(refId);

            const updatedStep = stepMatches
          ? {
              ...step,
              notes: {
                ...step.notes,
                workorder_workflow_step_notes: filterNotes(
                  step.notes?.workorder_workflow_step_notes
                ),
              },
                }
              : step;

            const updatedChildren = step.children?.map(child => {
              const childMatches = Number(child.workorder_step_id) === Number(refId);
              return childMatches
              ? {
                  ...child,
                  notes: {
                    ...child.notes,
                    workorder_workflow_step_notes: filterNotes(
                      child.notes?.workorder_workflow_step_notes
                    ),
                  },
                  }
                : child;
            });

            return {
              ...updatedStep,
              children: updatedChildren ?? step.children,
            };
          }),
        }))
      );
    } else if (refType === notesTagsTypes.work_order) {
      setServiceOrderNotes(prevNotes => {
        const updatedNotes = prevNotes.filter(
          note => Number(note.note_id) !== Number(noteId),
        );
        return updatedNotes;
      });
    }
  } else if (operation === 'DELETE' && tableName === 'attachment') {
    const normalizedId = String(obj?.file_name);
    const refId = parseInt(obj?.reference_id);
    setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Workflows_steps: workflow.Workflows_steps.map(step => {
          const updateStep = s => {
            if (parseInt(s.workorder_step_id) === refId) {
              return {
                ...s,
                attachment_list:
                  s.attachment_list?.filter(
                    att =>
                      !(
                        String(att?.attachment_name) === normalizedId ||
                        String(att?.filename) === normalizedId
                      ),
                  ) ?? [],
              };
            }
            return s;
          };

          return {
            ...updateStep(step),
            children: step.children?.map(updateStep) || step.children,
          };
        }),
      })),
    );
  } else if (operation === 'DELETE' && tableName === 'work_order_equipment') {
    const equipId = obj?.equipment_id;

        setworkflows(prev =>
      prev.map(workflow => ({
        ...workflow,
        Equipments:
          workflow.Equipments?.filter(
            equip => Number(equip.equipment_id) !== Number(equipId),
          ) || [], // ✅ Ensure Equipments updates correctly
      })),
    );
    await deleteWorkflowEquipFun(
      equipId,
      0,
      setworkflows,
      setWorkOrderList,
      sono,
    );
  } else if (operation === 'DELETE' && tableName === 'tag') {
    const tagId = obj?.tag_id;
    const refId = obj?.reference_id;
    const refType = obj?.reference_type;
    const removeTagFromWorkflows = (workflows, tagId, refId) => {
      return workflows.map(workflow => {
        if (parseInt(workflow.work_order_workflow_id) === parseInt(refId)) {
          return {
            ...workflow,
            tags:
              workflow.tags?.filter(
                tag => parseInt(tag.id) !== parseInt(tagId),
              ) || [],
          };
        }
        return workflow;
      });
    };
  if (
    Number(refId) === Number(sono) &&
    refType === notesTagsTypes.work_order
  ) {
    setworkodrDetailsTags(prev =>
      prev?.filter(({id}) => Number(id) !== Number(tagId)),
    );
  } else {
    setworkflows(prev => removeTagFromWorkflows(prev, tagId, refId));
    }
  }
}
