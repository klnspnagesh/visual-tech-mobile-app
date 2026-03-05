import { tags } from 'react-native-svg/lib/typescript/xmlTags';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';


export const useWorkOrderListStore = create(
  immer((set) => ({
    // normalized state
    assignments: {},
    allWoAssignAndWoIds: [],
    workOrdersById: {},
    customersById: {},
    contactsById: {},
    equipmentsById: {},
    notesById: {},
    attachmentsById: {},
    techniciansById: {},
    additionalFieldsById: {},
    tagsById: {},


    /**
     * Insert or replace multiple work orders
     */
addAssignmentWithDetails: (wo) =>
  set((state) => {
    const assignmentId = wo.assignmentId;
    const woId = wo.id;
    
    if (!assignmentId || !woId) return;

    // 1️⃣ Extract heavy nested fields
    const {
      Customer,
      contact,
      equipments = [],
      notes = [],
      attachments = [],
      Technician = [],
      additional_fields = [],
      tags = [],
      ...metaFields
    } = wo;

    // 2️⃣ Store pure work order
    state.workOrdersById[assignmentId] = metaFields;

    // Check if already exists
    const exists = state.allWoAssignAndWoIds.find(
      (item) => item.assignmentId === wo.assignmentId
    );

    if (!exists) {
      state.allWoAssignAndWoIds.push({
        assignmentId: wo.assignmentId,
        woId: wo.id, // actual work order id
      });
    }
    // 3️⃣ Store assignment reference
    state.assignments[assignmentId] = {
      woId,
      customerId: Customer?.id,
      contactId: contact?.contact_id,
      equipmentIds: equipments.map(e => e.equipment_id),
      noteIds: notes.map(n => n.note_id),
      attachmentIds: attachments.map(a => a.id),
      technicianIds: Technician.map(t => t.assignment_id),
      additionalFieldIds: additional_fields.map(f => f.id),
      tagIds: tags.map(t => t.id),
    };

    // 4️⃣ Store entities separately
    if (Customer?.id)
      state.customersById[Customer.id] = Customer;

    if (contact?.contact_id)
      state.contactsById[contact.contact_id] = contact;

    tags.forEach(t => {
      state.tagsById[t.id] = t;
    });

    equipments.forEach(e => {
      state.equipmentsById[e.equipment_id] = e;
    });

    notes.forEach(n => {
      state.notesById[n.note_id] = n;
    });

    attachments.forEach(a => {
      state.attachmentsById[a.id] = a;
    });

    Technician.forEach(t => {
      state.techniciansById[t.assignment_id] = t;
    });

    additional_fields.forEach(f => {
      state.additionalFieldsById[f.id] = f;
    });
    
  }),

updateNote: (noteId, updater) =>
  set((state) => {
    const existing = state.notesById[noteId];
    if (!existing) return;

    state.notesById[noteId] = updater(existing);
  }),

  addNoteToAssignment: (assignmentId, note) =>
  set((state) => {
    const assignment = state.assignments[assignmentId];
    if (!assignment) return;

    state.notesById[note.note_id] = note;
    assignment.noteIds.push(note.note_id);
  }),

  updateTag: (tagId, updater) =>
  set((state) => {
    const existing = state.tagsById[tagId];
    if (!existing) return;

    state.tagsById[tagId] = updater(existing);
  }),
    /**
     * Reset everything
     */
    resetAllWorkOrdersFromStore: () => {
      set((state) => {
        state.assignments = {};
        state.workOrdersById = {};
        state.customersById = {};
        state.contactsById = {};
        state.equipmentsById = {};
        state.notesById = {};
        state.attachmentsById = {};
        state.techniciansById = {};
        state.additionalFieldsById = {};
        state.tagsById = {};
      });
    },
  }))
);


export { shallow };






    // addOrReplaceWorkOrdersByAssignmentId: (workOrdersArray) => {
    //   set((state) => {
    //     workOrdersArray.forEach((wo) => {
    //       if (!wo?.assignmentId) return;

    //       // Update map
    //       state.workOrderMapByAssignmentId[wo.assignmentId] = wo;

    //       // Check if already exists
    //       const exists = state.workOrderByIds.find(
    //         (item) => item.assignmentId === wo.assignmentId
    //       );

    //       if (!exists) {
    //         state.workOrderByIds.push({
    //           assignmentId: wo.assignmentId,
    //           woId: wo.id, // actual work order id
    //         });
    //       }
    //     });
    //   });
    // },