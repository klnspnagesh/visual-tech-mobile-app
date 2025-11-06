import { View, Text, Alert } from 'react-native'
import React, { useState, useEffect } from 'react'
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { useIsFocused } from '@react-navigation/native';
import WorkflowNoteItem from '../../WorkflowNoteItem';
import { useFontSize } from '../../../../components/FontSizeContext';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import AddEditNoteNewModal from '../../../notes/AddEditNoteNewModal';
import { EventRegister } from 'react-native-event-listeners';
import { newFigmaScreens } from '../../../../utils/Values';
import { checkStepRules } from '../../CheckStepRules';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { ContentTypes } from '../../../../utils/constants';
import useIsConnected from '../../../../components/atoms/useIsConnected';


const RenderNoteComponent = ({ item, route, sono, completeStepLevel, it, replaceWorkflowStep }) => {
  const [localdbnotes, setlocaldbnotes] = useState([])
  const { fontSize } = useFontSize();
  const isFocused = useIsFocused()
  const isConnected = useIsConnected();
  const [noteModal, setNoteModal] = useState(false)
  // const { setnoteModal, noteModal } = useTabData();
  const noteDataSetHandler = (notes) => {
    setlocaldbnotes(notes);
  }

  useEffect(() => {
    const notes = item?.notes?.workorder_workflow_step_notes ?? [];
    if (notes?.length>0) {
      noteDataSetHandler(notes);
    }

  }, [item?.notes?.workorder_workflow_step_notes]);

     useEffect(() => {
     const showInst = EventRegister.addEventListener(
       'NoteModalHandler',
       newStatus => {
        if(item.workorder_step_id === newStatus.woStepId){
         setNoteModal(newStatus.visible);
        }
       },
     );
     return () => {
       EventRegister.removeEventListener(showInst);
     };
   }, []);

  const removeNoteForStep = async (
    noteId,
    WorkOrderWorkflowId,
    workOrderStepId,
  ) => {
    const afterDeleteNote = localdbnotes?.filter(note => {
      const condition = !(
        (note.id ? note.id.toString() : note.note_id.toString()) ===
        noteId.toString() &&
        note.workorder_workflow_id === WorkOrderWorkflowId &&
        note.workorder_step_id === workOrderStepId
      );
      return condition;
    });

    const updatedNotes = item?.notes?.workorder_workflow_step_notes.filter(
      note =>
        !(
          (note.id ? note.id.toString() : note.note_id.toString()) ===
          noteId.toString() &&
          note.workorder_workflow_id === WorkOrderWorkflowId &&
          note.workorder_step_id === workOrderStepId
        ),
    );
    // item.notes.workorder_workflow_step_notes = updatedNotes;
    const stepUpdate = {
      ...item,
      notes: { ...item.notes, workorder_workflow_step_notes: updatedNotes },
    };
    const choiceId = stepUpdate?.choice_result;
    const matchedChoice = stepUpdate?.step_choice.find(
      choiceObj => choiceObj.choice_id === choiceId,
    );

    const yesNoReqStatus =
      (stepUpdate?.type === ContentTypes.YESNO || stepUpdate?.type === ContentTypes.MULTIPLECHOICE)
        ? matchedChoice?.note_required ?? stepUpdate?.note_required
        : stepUpdate.note_required === true;

    if (yesNoReqStatus) {
      // item.note_required = matchedChoice?.note_required ?? item?.note_required;
      // item.step_complete = 0;
      const updatedItem = {
        ...stepUpdate,
        step_complete: 0,
        note_required: matchedChoice?.note_required ?? stepUpdate?.note_required,
      };
      await completeStepLevel(updatedItem);
      await updateStepComplete(updatedItem?.workorder_step_id, true);
    } else {
      await completeStepLevel(stepUpdate);
    }
    noteDataSetHandler(afterDeleteNote);
    // forwardworkflowfun(it);
  };

  const closeNoteModal = () => {
    setNoteModal(false)
  }

  const addNoteForStepSoftReload = async res => {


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
    const checkFlag = checkStepRules({
      item: stepUpdate,
      flag: true,
      replaceWorkflowStep: replaceWorkflowStep,
      it: it,
      autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
      isConnected: isConnected,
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
        isValid = true; // Default case: assume valid
      }

      if (isValid) {
        // item.step_complete = 1;
        const updatedItem = {
          ...stepUpdate, // ✅ Spread the updated step
          step_complete: 1,
        };
        await completeStepLevel(updatedItem);
        await updateStepComplete(workorder_step_id, false);
      }
    } else {
      await completeStepLevel(stepUpdate);
    }
  };

  const editNoteForStepSoftReload = async (
    target,
    reference_id,
    reference_type,
    newContent,
  ) => {
    // item.notes.workorder_workflow_step_notes[0] = internetConnection
    //   ? newContent
    //   : target;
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
  };


  return (
    <>
      {localdbnotes?.length > 0 && (<View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Notes :
        </Text>

        <WorkflowNoteItem
          item={localdbnotes[0]}
          params={route?.params}
          action={false}
          refresh={isFocused}
          //  selectedNoteId={selectedNoteId2}
          id={undefined}
          when={() => { }}
          isDetailsNotes={true}
          handleDetailsSelectedNoteId={() => { }}
          numberOfLinesTwo={false}
          removeNoteForStep={removeNoteForStep}
          editNoteForStepSoftReload={editNoteForStepSoftReload}
          sono={sono}
          isEdited={true}
        />

      </View>)}
      {noteModal && (
        <AddEditNoteNewModal

          NoteModalVisible={noteModal}
          handleNoteModal={closeNoteModal}
          isEdited={localdbnotes?.length !== 0}
          route={route}
          params={route.params}
          item={localdbnotes?.length === 0 ? item : item?.notes?.workorder_workflow_step_notes[0]}
          flag={false}
          isDetailsNotes={true}
          navigateTwoStop={true}
          handleDetailsSelectedNoteId={null}
          newFigmaScreens={newFigmaScreens.NotesScreenVersion}
          when={() => { }}
          isWorkflows={true}
          isWorkflowsAdd={localdbnotes?.length === 0}
          sono={sono}
          // i={item}
          customerName={'WorkflowStep'}
          addNoteForStepSoftReload={addNoteForStepSoftReload}
          selectedWorkflowstepItem={localdbnotes?.length === 0 ? item : item?.notes?.workorder_workflow_step_notes[0]}
          editNoteForStepSoftReload={editNoteForStepSoftReload}
          
        />
      )}
    </>
  )
}

export default React.memo(RenderNoteComponent)