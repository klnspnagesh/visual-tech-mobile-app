import { View, Text } from 'react-native'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { useIsFocused } from '@react-navigation/native';
import WorkflowNoteItem from '../../WorkflowNoteItem';
import { useFontSize } from '../../../../components/FontSizeContext';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { newFigmaScreens } from '../../../../utils/Values';
import { checkStepRules } from '../../CheckStepRules';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { ContentTypes } from '../../../../utils/constants';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { workflowPermission } from '../../WorkflowParent';
import { emitStepNotesUpdated } from '../../../notes/useWoStepNotes';


const RenderNoteComponent = ({ item, route, sono, completeStepLevel }) => {
  const [localdbnotes, setlocaldbnotes] = useState([]);
  const { fontSize } = useFontSize();
  const isFocused = useIsFocused();
  const isConnected = useIsConnected();

  // ── Stable refs — always point to latest values ──────────────────────────
  const itemRef             = useRef(item);
  const localdbnRef         = useRef(localdbnotes);
  const completeStepRef     = useRef(completeStepLevel);
  const routeRef            = useRef(route);
  const sonoRef             = useRef(sono);
  const isConnectedRef      = useRef(isConnected);

  useEffect(() => { itemRef.current         = item;              });
  useEffect(() => { localdbnRef.current     = localdbnotes;      });
  useEffect(() => { completeStepRef.current = completeStepLevel; });
  useEffect(() => { routeRef.current        = route;             });
  useEffect(() => { sonoRef.current         = sono;              });
  useEffect(() => { isConnectedRef.current  = isConnected;       });
  // ─────────────────────────────────────────────────────────────────────────

  const expanded                = useWorkflowUIStore(s => s.expandedSteps[item.workorder_step_id]);
  const registerNoteCallbacks   = useWorkflowUIStore(s => s.registerNoteCallbacks);
  const unregisterNoteCallbacks = useWorkflowUIStore(s => s.unregisterNoteCallbacks);
  const openAttachNoteModal     = useWorkflowUIStore(s => s.openAttachNoteModal);

  const noteDataSetHandler = useCallback((notes) => {
    setlocaldbnotes(notes);
  }, []);

  useEffect(() => {
    const notes = item?.notes?.workorder_workflow_step_notes ?? [];
    if (notes?.length > 0 || notes.length !== localdbnotes.length) {
      noteDataSetHandler(notes);
    }
  }, [item?.notes?.workorder_workflow_step_notes]);

  // ── Stable callbacks using refs ──────────────────────────────────────────
  const removeNoteForStep = useCallback(async (noteId, WorkOrderWorkflowId, workOrderStepId) => {
    if (!getRolePermission(workflowPermission('stepNotes.delete'))) return;
    const item             = itemRef.current;
    const localdbnotes     = localdbnRef.current;
    const completeStepLevel = completeStepRef.current;

    const afterDeleteNote = localdbnotes?.filter(note => {
      return !(
        (note.id ? note.id.toString() : note.note_id.toString()) === noteId.toString() &&
        note.workorder_workflow_id === WorkOrderWorkflowId &&
        note.workorder_step_id === workOrderStepId
      );
    });

    const updatedNotes = item?.notes?.workorder_workflow_step_notes.filter(
      note =>
        !(
          (note.id ? note.id.toString() : note.note_id.toString()) === noteId.toString() &&
          note.workorder_workflow_id === WorkOrderWorkflowId &&
          note.workorder_step_id === workOrderStepId
        ),
    );
    const stepUpdate = {
      ...item,
      notes: { ...item.notes, workorder_workflow_step_notes: updatedNotes },
    };
    const choiceId = stepUpdate?.choice_result;
    const matchedChoice = stepUpdate?.step_choice.find(
      choiceObj => choiceObj.choice_id === choiceId,
    );
    const resolvedNoteRequired = stepUpdate?.note_required || (matchedChoice?.note_required ?? stepUpdate?.note_required);

    const yesNoReqStatus =
      (stepUpdate?.type === ContentTypes.YESNO || stepUpdate?.type === ContentTypes.MULTIPLECHOICE)
        ? resolvedNoteRequired
        : stepUpdate.note_required === true;

    if (yesNoReqStatus) {
      const updatedItem = {
        ...stepUpdate,
        step_complete: 0,
        note_required: resolvedNoteRequired,
      };
      await updateStepComplete(updatedItem?.workorder_step_id, true);
      await completeStepLevel(updatedItem);
    } else {
      await completeStepLevel(stepUpdate);
    }
    noteDataSetHandler(afterDeleteNote);
    emitStepNotesUpdated(sonoRef.current);
  }, []);

  const addNoteForStepSoftReload = useCallback(async (res) => {
    const item             = itemRef.current;
    const completeStepLevel = completeStepRef.current;

    const stepUpdate = {
      ...item,
      notes: {
        ...item.notes,
        workorder_workflow_step_notes: [
          res,
          ...item.notes.workorder_workflow_step_notes.slice(1),
        ],
      },
    };
    noteDataSetHandler(stepUpdate?.notes?.workorder_workflow_step_notes);
    emitStepNotesUpdated(sonoRef.current);
    const checkFlag = await checkStepRules({
      item: stepUpdate,
      autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
    });
    if (checkFlag) {
      const { numeric_unit, content_note, workorder_step_id } = stepUpdate;
      const trimmedNote = content_note?.trim() || '';
      let isValid = false;
      if (numeric_unit === 'Phone number input') {
        isValid = await mobileNumberValidation(trimmedNote);
      } else if (numeric_unit === 'Email input') {
        isValid = emailValidation(trimmedNote);
      } else {
        isValid = true;
      }
      if (isValid) {
        const updatedItem = { ...stepUpdate, step_complete: 1 };
        await updateStepComplete(workorder_step_id, false);
        await completeStepLevel(updatedItem);
      }
    } else {
      await completeStepLevel(stepUpdate);
    }
  }, []);

  const editNoteForStepSoftReload = useCallback(async (target, reference_id, reference_type, newContent) => {
    const item             = itemRef.current;
    const completeStepLevel = completeStepRef.current;
    const isConnected      = isConnectedRef.current;

    const stepUpdate = {
      ...item,
      notes: {
        ...item.notes,
        workorder_workflow_step_notes: [
          isConnected ? newContent : target,
          ...item.notes.workorder_workflow_step_notes.slice(1),
        ],
      },
    };
    await completeStepLevel(stepUpdate);
    emitStepNotesUpdated(sonoRef.current);
  }, []);

  // ── openNoteModal — reads fresh refs at call time ─────────────────────────
  const openNoteModal = useCallback(() => {
    openAttachNoteModal('note', itemRef.current.workorder_step_id, {
      item:                     itemRef.current,
      localdbnotes:             localdbnRef.current,
      addNoteForStepSoftReload,
      editNoteForStepSoftReload,
      removeNoteForStep,
      route:                    routeRef.current,
      sono:                     sonoRef.current,
    });
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  // ── Register on mount once ────────────────────────────────────────────────
  useEffect(() => {
    registerNoteCallbacks(item.workorder_step_id, { openNoteModal });
    return () => unregisterNoteCallbacks(item.workorder_step_id);
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      {expanded && localdbnotes?.length > 0 && (
        <View>
          <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
            Notes :
          </Text>
          <WorkflowNoteItem
            item={localdbnotes[0]}
            params={route?.params}
            action={false}
            refresh={isFocused}
            id={undefined}
            when={() => {}}
            isDetailsNotes={true}
            handleDetailsSelectedNoteId={() => {}}
            numberOfLinesTwo={false}
            removeNoteForStep={removeNoteForStep}
            editNoteForStepSoftReload={editNoteForStepSoftReload}
            sono={sono}
            isEdited={true}
            onReCreateNote={openNoteModal}
            stepItem={itemRef}
          />
        </View>
      )}
    </>
  );
};

export default React.memo(RenderNoteComponent);
