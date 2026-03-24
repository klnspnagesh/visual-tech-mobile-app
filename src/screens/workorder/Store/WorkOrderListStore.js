import { tags } from 'react-native-svg/lib/typescript/xmlTags';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';
import { fetchWorkOrderWorkflowDetails, getwoAttachmentDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';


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
    // attachmentsById: {},
    techniciansById: {},
    additionalFieldsById: {},
    tagsById: {},
    woStatRenderFlagsById: {},

    /**
     * Insert or replace multiple work orders
     */
    addAssignmentWithDetails: (wo) =>
      set((state) => {
        const assignmentId = wo.assignmentId;
        const woId = wo.id;

        if (!assignmentId) return;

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

        // Check if already exists
        const exists = state.allWoAssignAndWoIds.find(
          (item) => Number(item.assignmentId) === Number(wo.assignmentId)
        );

        if (!exists) {
          state.allWoAssignAndWoIds.push({
            assignmentId: wo.assignmentId,
            woId: wo.id, // actual work order id
          });
        }
        // 2️⃣ Store pure work order
        state.workOrdersById[assignmentId] = metaFields;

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

        // attachments.forEach(a => {
        //   state.attachmentsById[a.id] = a;
        // });

        Technician.forEach(t => {
          state.techniciansById[t.assignment_id] = t;
        });

        additional_fields.forEach(f => {
          state.additionalFieldsById[f.id] = f;
        });
        state.woStatRenderFlagsById[woId] = { workflow: false, attachment: false };
      }),


    // ✅ COMMON: update a single field by key
    // ------------------------------------------
    updateWorkOrderField: (id, key, value) => {
      set((state) => {
        const prev = state.workOrdersById[id];

        if (prev?.[key] === value) return state;

        return {
          workOrdersById: {
            ...state.workOrdersById,
            [id]: {
              ...prev,
              [key]: value,
            },
          },
        };
      });
    },

    // ------------------------------------------
    // ✅ COMMON: delete a single field by key
    // ------------------------------------------
    deleteWorkOrderField: (assignmentId, key) =>
      set((state) => {
        if (!assignmentId || !key) return;

        const wo = state.workOrdersById[assignmentId];
        if (!wo) return;

        if (!(key in wo)) return; // nothing to delete, avoid update
        delete wo[key];
        state.workOrdersById[assignmentId] = wo;
      }),

      

upsertNotesById: (notesArray) =>
  set((state) => {
    notesArray.forEach(note => {
      if (!note || note.note_id == null) return;
      const id = Number(note.note_id);

      // If you want to avoid pointless rerenders:
      const prev = state.notesById[id];
      if (prev && JSON.stringify(prev) === JSON.stringify(note)) return;
      state.notesById[id] = note;
      state.assignments = Object.fromEntries(
        Object.entries(state.assignments).map(([assignmentId, assignment]) => {
          if (assignment.noteIds.includes(id)) {
            return [assignmentId, assignment]; // no change needed
          } else {
            return [assignmentId, {
              ...assignment,
              noteIds: [...assignment.noteIds, id],
            }];
          }
        })
      );
    });
  }),
deleteNoteById: (noteId) =>
  set((state) => {
    const id = Number(noteId);
    delete state.notesById[id];
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.noteIds.includes(id)) {
          return [assignmentId, {
            ...assignment,
            noteIds: assignment.noteIds.filter(nid => Number(nid) !== id),
          }];
        } else {
          return [assignmentId, assignment]; // no change needed
        }
      })
    );
  }),
  

  upsertTagById: (tag) =>
  set((state) => {
    if (!tag || tag.id == null) return;
    const id = Number(tag.id);

    // If you want to avoid pointless rerenders:
    const prev = state.tagsById[id];
    if (prev && JSON.stringify(prev) === JSON.stringify(tag)) return;
    state.tagsById[id] = tag;
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.tagIds.includes(id)) {
          return [assignmentId, assignment]; // no change needed
        } else {
          return [assignmentId, {
            ...assignment,
            tagIds: [...assignment.tagIds, id],
          }];
        }
      })
    );
  }),

  deleteTagById: (tagId) =>
  set((state) => {
    const id = Number(tagId);
    delete state.tagsById[id];
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.tagIds.includes(id)) {
          return [assignmentId, {
            ...assignment,
            tagIds: assignment.tagIds.filter(tid => Number(tid) !== id),
          }];
        } else {
          return [assignmentId, assignment]; // no change needed
        }
      })
    );
  }),

  upsertEquipmentById: (equipment) =>
  set((state) => {
    if (!equipment || equipment.equipment_id == null) return;
    const id = Number(equipment.equipment_id);

    // If you want to avoid pointless rerenders:
    const prev = state.equipmentsById[id];
    if (prev && JSON.stringify(prev) === JSON.stringify(equipment)) return;
    state.equipmentsById[id] = equipment;
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.equipmentIds.includes(id)) {
          return [assignmentId, assignment]; // no change needed
        } else {
          return [assignmentId, {
            ...assignment,
            equipmentIds: [...assignment.equipmentIds, id],
          }];
        }
      })
    );
  }),

  upsertContactById: (contact) =>
  set((state) => {
    if (!contact || contact.contact_id == null) return;
    const id = Number(contact.contact_id);

    // If you want to avoid pointless rerenders:
    const prev = state.contactsById[id];
    if (prev && JSON.stringify(prev) === JSON.stringify(contact)) return;
    state.contactsById[id] = contact;
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.contactId === id) {
          return [assignmentId, assignment]; // no change needed
        } else {
          return [assignmentId, {
            ...assignment,
            contactId: id,
          }];
        }
      })
    );
  }),
  
  deleteContactById: (contactId) =>
  set((state) => {
    const id = Number(contactId);
    delete state.contactsById[id];
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.contactId === id) {
          return [assignmentId, {
            ...assignment,
            contactId: null,
          }];
        } else {
          return [assignmentId, assignment]; // no change needed
        }
      })
    );
  }),

  deleteEquipmentById: (equipmentId) =>
  set((state) => {
    const id = Number(equipmentId);
    delete state.equipmentsById[id];
    state.assignments = Object.fromEntries(
      Object.entries(state.assignments).map(([assignmentId, assignment]) => {
        if (assignment.equipmentIds.includes(id)) {
          return [assignmentId, {
            ...assignment,
            equipmentIds: assignment.equipmentIds.filter(eid => Number(eid) !== id),
          }];
        } else {
          return [assignmentId, assignment]; // no change needed
        }
      })
    );
  }),

    getWoStatsBasedOnId: (id, updates) => {
      set((state) => ({
        woStatRenderFlagsById: {
          ...state.woStatRenderFlagsById,
          [id]: {
            ...state.woStatRenderFlagsById[id],
            ...updates,
          },
        },
      }));
    },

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
        // state.attachmentsById = {};
        state.techniciansById = {};
        state.additionalFieldsById = {};
        state.tagsById = {};
        state.allWoAssignAndWoIds = [];
        state.woStatRenderFlagsById = {};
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