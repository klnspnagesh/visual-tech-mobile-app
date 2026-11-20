import { use } from 'react';
import {getAttachmentDetailsByFilename} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { notesTagsTypes } from '../../../utils/constants';
import { deleteWorkflowEquipFun } from '../../equipment/workflows/workflowEquipUtils';
import { fetchSingleNormalizedWorkflow } from '../WorkflowStore/Services/workflowDbService';
import useWorkflowDataStore from '../WorkflowStore/stores/WorkflowDataStore';
import { normalizeChoiceResult } from '../WorkflowStore/stores/StoreHelpers';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import useWorkflowUIStore from '../WorkflowStore/stores/WorkflowUIStore';
import { getEquipmentById } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { isEstimateParent } from '../WorkflowParent';

const resolveSocketWorkflowEquipments = async obj => {
  if (obj?.equipment_id == null) return [];
  const equipId = String(MathTruncStringHandler(obj.equipment_id));
  const existing = useWorkflowDataStore.getState().workflowsById?.[String(MathTruncStringHandler(obj.work_order_workflow_id))]?.Equipments;
  const match = Array.isArray(existing)
    ? existing.find(e => e && String(MathTruncStringHandler(e.equipment_id)) === equipId && e.equipment_type !== undefined)
    : null;
  if (match) return [match];
  try {
    const row = await getEquipmentById(obj.equipment_id, true);
    if (row) return [row];
  } catch (error) {
    console.error('resolveSocketWorkflowEquipments error', error);
  }
  return [{ equipment_id: obj.equipment_id }];
};



export async function processSocketWorkOrderData({
  fetchFlag,
  workOrderData,
  sono,
  resetFlagForSocketRender,
  workorderAttachments,
  setWorkorderAttachments,
  assignmentId
}) {
  // Socket events carry work order workflow rows: while an estimate's workflows
  // are on screen the store holds estimate rows, so leave it alone.
  if (isEstimateParent()) {
    return;
  }
const workflows = useWorkflowDataStore.getState().workflows;
const addOrUpdateWorkflows = useWorkflowDataStore.getState().addOrUpdateWorkflows;
  if (
    fetchFlag &&
    Array.isArray(workOrderData) &&
    workOrderData[0]?.tableName !== 'work_order_equipment' &&
    workOrderData[0]?.tableName !== 'contact'
  ) {
    // Flat attachment/attachment_link events are a single record `{tableName, operation, objects}`
    // with no work_order_id of its own — it only lives inside objects[0]. The first two forms below
    // are for the nested work_order_workflow batch shapes handled further down this function.
    const workOrderId = workOrderData?.[0]?.[0]?.work_order_id
      || workOrderData?.[0]?.work_order_id
      || workOrderData?.[0]?.objects?.[0]?.work_order_id;
    if (parseInt(workOrderId) !== parseInt(sono) && workOrderData[0]?.tableName !== 'equipment') return;

    if (workOrderData.length > 0) {
      const firstItem = workOrderData[0][0];
      const hasAnyWorkflowInsert = workOrderData.some(batch =>
        Array.isArray(batch) && batch.some(record =>
          record.tableName === 'work_order_workflow' && record.operation === 'INSERT'
        )
      );
      if (hasAnyWorkflowInsert) {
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
            assignmentId
          );
        }
      } else if (
        Array.isArray(workOrderData[0]) &&
        firstItem?.tableName === 'work_order_workflow' &&
        firstItem?.operation === 'UPDATE' && workOrderData[0]?.length <= 1
      ) {

        const workflowUpdates = [];
        // An UPDATE can arrive for a workflow whose INSERT never reached this
        // screen (the AI assistant adds one, then sets its equipment, while its
        // modal is open). Load those in full instead of merging a partial row.
        const unknownWorkflowRecords = [];
        const knownIds = new Set(
          Object.keys(useWorkflowDataStore.getState().workflowsById || {}).map(id => String(MathTruncStringHandler(id))),
        );
        for (const eventArray of workOrderData) {
          const record1 = eventArray[0];
          if (!record1) continue;

          const obj = record1.objects?.[0];
          if (!obj) continue;

          if (!knownIds.has(String(MathTruncStringHandler(obj.work_order_workflow_id)))) {
            unknownWorkflowRecords.push(record1);
            continue;
          }

          workflowUpdates.push({
            work_order_workflow_id: obj.work_order_workflow_id,
            workflow_note: obj.note || '',
            line_number: obj.line_number ?? null,
            workflow_complete: Number(obj.workflow_complete) || 0,
            Equipments : await resolveSocketWorkflowEquipments(obj),
            // equipment_id: obj.equipment_id,
            // attribute: obj.attribute,
            // Add any fields you want merged
          });
        }
        // FINAL: SINGLE ZUSTAND UPDATE
        if (workflowUpdates.length > 0) addOrUpdateWorkflows(workflowUpdates);
        if (unknownWorkflowRecords.length > 0) {
          await handleWorkflowSocket([], unknownWorkflowRecords, sono, workflows, assignmentId);
        }
      } else if (workOrderId !== '') {
        await handleWorkOrderOperation(
          workOrderData,
          sono,
          workorderAttachments,
          setWorkorderAttachments,
          assignmentId,
        );
      }

      resetFlagForSocketRender();
    }
  } else if (typeof workOrderData === 'object' &&
  workOrderData !== null &&
  !Array.isArray(workOrderData)) {
    const workOrderId = Number(workOrderData?.work_order_id);
    if (workOrderId !== Number(sono)) return;

    await handleSingleWorkOrderObject(workOrderData, sono, workorderAttachments, setWorkorderAttachments);

    resetFlagForSocketRender();
  }
//    else if( Array.isArray(workOrderData) && workOrderData[0]?.tableName === 'work_order_equipment' && workOrderData[0]?.operation === 'INSERT'){
// const workOrderId = workOrderData[0].work_order_id
//     if (workOrderId !== Number(sono)) return;
//       const newEquipment = workOrderData[1]?.objects?.[0];
 
//       if (newEquipment && typeof newEquipment === 'object') {
//         setWorkOrderList(existingEquipmentList => {
//           const alreadyExists = existingEquipmentList.some(
//             item => item.equipment_id === newEquipment.equipment_id
//           );
 
//           if (alreadyExists) {
//             return existingEquipmentList;
//           }
 
//           return [...existingEquipmentList, newEquipment];
//         });
//       }
//   } 
  // else if (workOrderData[0]?.tableName === 'contact' &&
  //   workOrderData[0]?.operation === 'UPDATE'
  // ) {
  //   const updatedContact = workOrderData[0]?.objects[0];
  //   const contactId = updatedContact?.contact_id;
  //   if (additionalContacts?.some(c => c.customer_id == customerId)) {
  //     setAdditionalContacts(
  //       Array.isArray(additionalContacts)
  //         ? additionalContacts.map(c => (c.contact_id === contactId ? updatedContact : c))
  //         : additionalContacts
  //     );
  //   }
  // }
   else{
  }
}

const handleWorkflowSocket = async (
  workflowData,
  workflowOnlyRecords,
  sono,
  workflows,
  assignmentId,
) => {
  const { setInitialLoading } = useWorkflowUIStore.getState();
  const setNewWorkflow = useWorkflowDataStore.getState().setNewWorkflow;
    const {  getWoStatsBasedOnId } =
      useWorkOrderListStore.getState();
  if (workflows?.length <= 0) {
    setInitialLoading(true);
  }
  try {
    const normalizeId = (v) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };

    // 1) Clone existing workflows
    let updatedWorkflows = Array.isArray(workflows) ? [...workflows] : [];
    const existingIds = new Set(
      updatedWorkflows
        .map(w => normalizeId(w?.work_order_workflow_id))
        .filter(id => id !== null)
    );

    // 2) Extract NEW workflowIds from workflowData
    const newWorkflowIds = new Set();
    const collectNewIds = (records) => {
      records?.forEach(record => {
        if (record.tableName !== 'work_order_workflow') return;
        record.objects?.forEach(obj => {
          const id = normalizeId(obj?.work_order_workflow_id);
          if (id !== null && !existingIds.has(id)) newWorkflowIds.add(id);
        });
      });
    };
    workflowData?.forEach(batch => collectNewIds(batch));
    collectNewIds(workflowOnlyRecords);

    // 3) Fetch new workflows (direct passthrough, no merging needed)
    const fetchedList = await Promise.all(
      [...newWorkflowIds].map(async (workflowId) => {
        try {
          return await fetchSingleNormalizedWorkflow(sono, workflowId, assignmentId);
        } catch (err) {
          console.error("Fetch failed for", workflowId, err);
          return null;
        }
      })
    );

    // Filter empty
    const validFetched = fetchedList.filter(Boolean);

    // 4) Append ONLY workflow objects (workflows[0])
    validFetched.forEach(res => {
      const wf = res?.workflows?.[0];
      if (!wf) return;
      const id = normalizeId(wf.work_order_workflow_id);
      if (!existingIds.has(id)) {
        updatedWorkflows.push(wf);
        existingIds.add(id);
      }
    });

    // 5) Apply workflowOnlyRecords updates
    const latestMap = new Map();
    workflowOnlyRecords?.flat()?.forEach(record => {
      if (record.tableName !== "work_order_workflow") return;
      record.objects?.forEach(obj => {
        const id = normalizeId(obj.work_order_workflow_id);
        if (id !== null) latestMap.set(id, obj);
      });
    });

    const existingUpdates = [];
    updatedWorkflows = updatedWorkflows.map(wf => {
      const id = normalizeId(wf.work_order_workflow_id);
      const upd = latestMap.get(id);
      if (!upd) return wf;

      const fields = {
        line_number: upd?.line_number != null ? Number(upd.line_number) : wf.line_number,
        workflow_note: upd?.note ?? wf.workflow_note,
        workflow_complete: upd?.workflow_complete != null ? Number(upd.workflow_complete) || 0 : wf.workflow_complete,
      };
      if (workflows?.some(w => normalizeId(w?.work_order_workflow_id) === id)) {
        existingUpdates.push({ work_order_workflow_id: wf.work_order_workflow_id, ...fields });
      }
      return { ...wf, ...fields };
    });



    // 8) FINAL Zustand set (direct passthrough)
    //     stepsById + stepsByWorkflowId come directly from fetchSingleNormalizedWorkflow result
    setNewWorkflow({
      workflows: updatedWorkflows,
      stepsById: validFetched.reduce(
        (acc, r) => r?.stepsById ? { ...acc, ...r.stepsById } : acc,
        {}
      ),
      stepsByWorkflowId: validFetched.reduce(
        (acc, r) => r?.stepsByWorkflowId ? { ...acc, ...r.stepsByWorkflowId } : acc,
        {}
      ),
    });
    if (existingUpdates.length > 0) {
      useWorkflowDataStore.getState().addOrUpdateWorkflows(existingUpdates);
    }
    getWoStatsBasedOnId(Number(sono), { workflow: true });
  } catch (err) {
    console.error("Error processing workflow socket:", err);
  }
};


async function handleWorkOrderOperation(
  data,
  sono,
  workorderAttachments,
  setWorkorderAttachments,
  assignmentId,
) {
  const updateStep = useWorkflowDataStore.getState().updateStep;
  const updateWorkflow = useWorkflowDataStore.getState().updateWorkflow;
  const updateWorkflowArray = useWorkflowDataStore.getState().updateWorkflowArray; 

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

    updateStep(stepId, step => {
      const operation = record1?.operation;
      const newNoteId = newNote?.note_id;

      if (operation === 'INSERT') {
        return {
          ...step,
          notes: {
            ...step.notes,
            workorder_workflow_step_notes: Array.isArray(
              step.notes?.workorder_workflow_step_notes,
            )
              ? [...step.notes.workorder_workflow_step_notes, newNote]
              : [newNote],
          },
        };
      }

      if (operation === 'UPDATE') {
        return {
          ...step,
          notes: {
            ...step.notes,
            workorder_workflow_step_notes: Array.isArray(
              step.notes?.workorder_workflow_step_notes,
            )
              ? step.notes.workorder_workflow_step_notes.map(note =>
                  String(note.note_id) === String(newNoteId)
                    ? {...note, ...newNote}
                    : note,
                )
              : [newNote],
          },
        };
      }

      return step;
    });
  } 
  
//   else if (record1?.objects[0]?.reference_type === notesTagsTypes.work_order) {
//     const operation = record1?.operation;
// setServiceOrderNotes(existingNotes => {
//   const noteOperation = record1;
//   const newNote = noteOperation?.objects?.[0];
//   const newNoteId = newNote?.note_id;

//   if (!newNoteId) return existingNotes;

//   const safeNotes = Array.isArray(existingNotes) ? existingNotes : [];

//   if (operation === 'INSERT') {
//     const alreadyExists = safeNotes.some(
//       note => String(note.note_id) === String(newNoteId),
//     );

//     if (alreadyExists) {
//       return safeNotes;
//     }
//     return [...safeNotes, newNote];
//   }

//   if (operation === 'UPDATE') {
//     return safeNotes.map(note =>
//       String(note.note_id) === String(newNoteId)
//         ? { ...note, ...newNote }
//         : note,
//     );
//   }

//   return safeNotes;
// });

//   }
  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'work_order_workflow_step'
  ) {
    const stepId = record1?.objects[0]?.work_order_workflow_step_id;

    const obj = record1?.objects?.[0];
    const parsed = normalizeChoiceResult(obj?.choice_result);
    const nestedStepIds = parsed?.wostepsids ?? [];

    const { stepsById: currentStepsById } = useWorkflowDataStore.getState();
    const hasUnknownNestedStep = nestedStepIds.some(
      id => !currentStepsById[id] && !currentStepsById[Number(id)],
    );
    const workflowId = obj?.work_order_workflow_id;

    if (hasUnknownNestedStep && workflowId) {
      try {
        const refreshed = await fetchSingleNormalizedWorkflow(sono, workflowId, assignmentId);
        if (refreshed?.stepsById && Object.keys(refreshed.stepsById).length > 0) {
          useWorkflowDataStore.getState().mergeWorkflowSteps(workflowId, refreshed);
        }
      } catch (err) {
        console.error('Error refreshing workflow steps for socket update:', err);
      }
    }

    updateStep(stepId, step => {
      step.content_note = obj?.content_note ?? "";
      step.choice_result = parsed?.choice_result ?? null;
      step.automation_work_flow_ids = parsed?.work_order_workflow_ids ?? [];
      step.automation_workflows_name = parsed?.workflows_name ?? [];
      step.wostepsids = nestedStepIds;
      // The server writes an explicit '0'/'1' whenever a step is completed or
      // uncompleted; null means it has no value yet. A null echo (e.g. of a step's
      // contact update, arriving before this device's own upDateStep reaches the
      // server) must not reset a step just completed here.
      if (obj?.step_complete !== null && obj?.step_complete !== undefined) {
        step.step_complete = Number(obj.step_complete);
      }
    });



  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'work_order_workflow'
  ) {
    const workflowId = record1?.objects?.[0]?.work_order_workflow_id;
    const equipmentId = record1?.objects?.[0]?.equipment_id;
    const woequip = [{ ...record2?.objects?.[0], ...record3?.objects?.[0] }];
    updateWorkflow(workflowId, workflow => {
      const validEquipments = Array.isArray(workflow.Equipments)
        ? workflow.Equipments.filter(
          e => e && typeof e === 'object' && e.equipment_id != null
        )
        : [];

      const existingIds = new Set(
        validEquipments.map(e => Number(e.equipment_id))
      );

      const newEquipments = woequip.filter(
        e =>
          e &&
          e.equipment_id != null &&
          !existingIds.has(Number(e.equipment_id))
      );
      return {
        ...workflow,
        Equipments:
          equipmentId == null ? [] : [...validEquipments, ...newEquipments],
        workflow_note: record1?.objects?.[0]?.note || '',
        line_number:
          record1?.objects?.[0]?.line_number ?? workflow.line_number,
        workflow_complete:
          Number(record1?.objects?.[0]?.workflow_complete) || 0,
      };
    });

  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'equipment'
  ) {
    const updatedEquipment = record1?.objects?.[0];
    const incomingEquipmentId = updatedEquipment?.equipment_id;

    updateWorkflowArray(updatedEquipment?.work_order_workflow_id, 'Equipments', (currentEquipments) => {
      return currentEquipments.map(existingEquipment =>
        Number(existingEquipment.equipment_id) === Number(incomingEquipmentId)
          ? { ...existingEquipment, ...updatedEquipment }
          : existingEquipment,
      );
    });
    // setWorkOrderList(existingEquipmentList =>
    //   existingEquipmentList.map(existingEquipment =>
    //     Number(existingEquipment.equipment_id) === Number(incomingEquipmentId)
    //       ? { ...existingEquipment, ...updatedEquipment }
    //       : existingEquipment,
    //   ),
    // );
  } else if (
    record1?.operation === 'INSERT' &&
    record1?.tableName === 'attachment'
  ) {
    const refId = record1?.objects[0]?.reference_id;
    const refType = record1?.objects[0]?.reference_type;
    const newAttachment = record1?.objects[0];
    // Payload now sends file_name (no more filename) — keep both for safety
    const newAttachmentFileName = newAttachment?.filename || newAttachment?.file_name;

    const attachSocket = await getAttachmentDetailsByFilename(
      sono,
      '',
      newAttachment.reference_id,
      newAttachmentFileName,
      refType,
    );

    if (attachSocket?.[0]) {
      // record1 is the wrapping {tableName, operation, objects} record and never carries
      // work_order_id itself — it only lives on the attachment object inside objects[0].
      if(newAttachment?.work_order_id == sono) {
        // Read the CURRENT workorderAttachments at dispatch time (not the stale
        // closure captured when this async handler started), and only ADD if
        // this id isn't already present. Library.js reacts to the same socket
        // event independently (via the Zustand store) with its own DB+store
        // merge that has the complete row (incl. created_date) — this
        // getAttachmentDetailsByFilename fetch is missing created_date, so if
        // it ran second and unconditionally overwrote, the row would render
        // with no timestamp, or duplicate if it ran with a stale snapshot.
        setWorkorderAttachments(prev => {
          const list = prev || [];
          // SQLite returns integer ids as floats in some queries (e.g. "46392.0"
          // from getAttachmentDetailsByFilename here, vs a plain number/string
          // elsewhere) — comparing raw String() values missed this as "not
          // present" and appended a visual duplicate alongside the entry Library.js
          // already added via its own DB+store merge for the same socket event.
          // Strip the suffix before comparing, same normalization mergeAttachmentsById
          // uses in AttachmentUtils.js.
          const normalizeId = id => (id == null ? null : String(id).replace(/\.0+$/, ''));
          const newId = normalizeId(attachSocket[0]?.id ?? attachSocket[0]?.attachment_id);
          const alreadyPresent = list.some(
            item => normalizeId(item?.id ?? item?.attachment_id) === newId
          );
          return alreadyPresent ? list : [...list, attachSocket[0]];
        });
      }

      updateStep(refId, step => {
        const existing = Array.isArray(step.attachment_list)
          ? step.attachment_list
          : [];

        const newOnes = attachSocket.filter(att =>
          !existing.some(e => (e.filename || e.attachment_name) === (att.filename || att.attachment_name))
        );

        // nothing new → return same reference (prevents re-render)
        if (newOnes.length === 0) return step;

        return {
          ...step,
          attachment_list: [...existing, ...newOnes],
        };
      });
    }
  } else if (record1?.operation === 'INSERT' && record1?.tableName === 'tag') {
    const refId = record1?.objects[0]?.reference_id;
    const newTagData = record1?.objects[0];
    const refType = record1?.objects[0]?.reference_type;
    // if (refType === notesTagsTypes.work_order) {
    //   setworkodrDetailsTags(prevTags => [...prevTags, newTagData]);
    // }
     if(refType === notesTagsTypes.work_order_work_flow) {
      updateWorkflowArray(refId, 'tags', currentTags => {
        const newTagId = newTagData?.id || newTagData?.tag_id;
        if (currentTags.some(tag =>
          Number(tag.id) == Number(newTagId) ||
          Number(tag.tag_id) == Number(newTagId)
        )) {
          return currentTags;
        }
        return [...currentTags, newTagData];
      })
    };
  } else if (record1?.operation === 'INSERT' && record1?.tableName === 'recent_view') {
    const obj = record1?.objects[0];
    const reference_type = obj?.reference_type;
    const workflowIdToUpdate = obj?.reference_id;
    if (reference_type === notesTagsTypes.work_order_work_flow) {
      updateWorkflowArray(workflowIdToUpdate, "isInMemoryBoard", () =>
        true
      )
    }
  } else if (
    record1?.operation === 'UPDATE' &&
    record1?.tableName === 'attachment'
  ) {
    const refId = record1?.objects[0]?.reference_id;
    const newAttachment = record1?.objects[0];
    if (newAttachment?.file_type === 'Signature') {
      const attachSocket = await getAttachmentDetailsByFilename(
        sono,
        '',
        newAttachment.reference_id,
        newAttachment?.filename || newAttachment?.file_name,
        notesTagsTypes.work_order_step,
      );
      if (!attachSocket?.[0]) return;
      updateStep(refId, step => {
        const existing = Array.isArray(step.attachment_list)
          ? step.attachment_list
          : [];

        const newAttachmentList = existing?.map(item =>
          item?.file_type === 'Signature'
            ? attachSocket[0]
            : item
        );
        return {
          ...step,
          attachment_list: newAttachmentList,
        };
      });
    }
  }
}

async function handleSingleWorkOrderObject(record, sono, workorderAttachments, setWorkorderAttachments) {
  const deleteWorkflow = useWorkflowDataStore.getState().deleteWorkflow;
  const updateStepArray = useWorkflowDataStore.getState().updateStepArray;
  const updateWorkflowArray = useWorkflowDataStore.getState().updateWorkflowArray;
  const {tableName, operation, objects = []} = record;
  const obj = objects[0];
  if (operation === 'DELETE' && tableName === 'work_order_workflow') {
    deleteWorkflow(obj?.work_order_workflow_id);
  } else if (operation === 'DELETE' && tableName === 'note') {
    const noteId = obj?.note_id;
    const refType = obj?.reference_type;
    const refId = obj?.reference_id;
    if (refType === notesTagsTypes.work_order_workflow_step) {
      const updateStep = useWorkflowDataStore.getState().updateStep;
      updateStep(refId, step => ({
        ...step,
        notes: {
          ...step.notes,
          workorder_workflow_step_notes: Array.isArray(step.notes?.workorder_workflow_step_notes)
            ? step.notes.workorder_workflow_step_notes.filter(
              note => {
                const id = note.id ? note.id.toString() : note.note_id?.toString();
                return id !== noteId?.toString();
              },
            )
            : [],
        },
      }));
    } 
    // else if (refType === notesTagsTypes.work_order) {
    //   setServiceOrderNotes(prevNotes => {
    //     const updatedNotes = prevNotes.filter(
    //       note => Number(note.note_id) !== Number(noteId),
    //     );
    //     return updatedNotes;
    //   });
    // }
  } else if (operation === 'DELETE' && tableName === 'attachment') {
    const normalizedId = String(obj?.file_name);
    const refId = parseInt(obj?.reference_id);
    updateStepArray(refId, 'attachment_list', currentAttachments => {
      return currentAttachments.filter(
        att =>
          !(
            String(att?.attachment_name) === normalizedId ||
            String(att?.filename) === normalizedId
          ),
      );
    });
    if (typeof setWorkorderAttachments === 'function') {
      setWorkorderAttachments(prev =>
        (prev || []).filter(
          att =>
            !(
              String(att?.attachment_name) === normalizedId ||
              String(att?.filename) === normalizedId ||
              (obj?.id != null && String(att?.id) === String(obj.id))
            ),
        ),
      );
    }
  } else if (operation === 'DELETE' && tableName === 'work_order_equipment') {
    const equipId = obj?.equipment_id;

    await deleteWorkflowEquipFun(
      equipId,
      obj?.work_order_workflow_id,
      sono
    );
  } else if (operation === 'DELETE' && tableName === 'tag') {
    const tagId = obj?.tag_id ?? obj?.id;
    const refId = obj?.reference_id;
    const refType = obj?.reference_type;
  // if (
  //   Number(refId) === Number(sono) &&
  //   refType === notesTagsTypes.work_order
  // ) {
  //   setworkodrDetailsTags(prev =>
  //     prev?.filter(({id}) => Number(id) !== Number(tagId)),
  //   );
  // } 
   if (refType === notesTagsTypes.work_order_work_flow) {
    updateWorkflowArray(refId, 'tags', currentTags => {
      return currentTags.filter(
        tag => Number(tag.id || tag.tag_id) !== Number(tagId),
      );
    }); 
  }
  } else if (operation === 'DELETE' && tableName === 'recent_view') {
    if (obj?.reference_type === notesTagsTypes.work_order_work_flow) {
      const { updateWorkflowArray } = useWorkflowDataStore.getState();
      updateWorkflowArray(obj?.reference_id, "isInMemoryBoard", () =>
        false
      );
    }
  }
};
