import React from 'react';
import AddEditNoteNewModal from '../../../../notes/AddEditNoteNewModal';
import { newFigmaScreens } from '../../../../../utils/Values';
import useWorkflowUIStore from '../../../WorkflowStore/stores/WorkflowUIStore';

const NoteModalHost = () => {
  const attachNoteModal      = useWorkflowUIStore(s => s.attachNoteModal);
  const activeStepData       = useWorkflowUIStore(s => s.activeStepData);
  const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);

  const noteVisible =
    attachNoteModal.type === 'note' &&
    attachNoteModal.visible &&
    !!activeStepData;

  if (!noteVisible) return null;

  const {
    item,
    localdbnotes,
    addNoteForStepSoftReload,
    editNoteForStepSoftReload,
    route,
    sono,
  } = activeStepData;

  return (
    <AddEditNoteNewModal
      NoteModalVisible={noteVisible}
      handleNoteModal={closeAttachNoteModal}
      isEdited={localdbnotes?.length !== 0}
      route={route}
      params={route?.params}
      item={localdbnotes?.length === 0 ? item : item?.notes?.workorder_workflow_step_notes[0]}
      flag={false}
      isDetailsNotes={true}
      navigateTwoStop={true}
      handleDetailsSelectedNoteId={null}
      newFigmaScreens={newFigmaScreens.NotesScreenVersion}
      when={() => {}}
      isWorkflows={true}
      isWorkflowsAdd={localdbnotes?.length === 0}
      sono={sono}
      customerName={'WorkflowStep'}
      addNoteForStepSoftReload={addNoteForStepSoftReload}
      selectedWorkflowstepItem={localdbnotes?.length === 0 ? item : item?.notes?.workorder_workflow_step_notes[0]}
      editNoteForStepSoftReload={editNoteForStepSoftReload}
    />
  );
};

export default React.memo(NoteModalHost);
