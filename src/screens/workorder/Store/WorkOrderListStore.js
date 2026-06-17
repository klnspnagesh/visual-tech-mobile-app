import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';
import { normalizeTime } from '../workorder/workOrderUtils/WorkOrderUtils';
import useWorkOrderDetailsStore from '../../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';


export const useWorkOrderListStore = create(
  immer((set) => ({
    // normalized state
    assignments: {},
    allWoAssignAndWoIds: [],
    allWoAssignAndWoIdsMaster: [], // master list to always refer back for transformations
    workOrdersById: {},
    customersById: {},
    contactsById: {},
    equipmentsById: {},
    notesById: {},
    techniciansById: {},
    tagsById: {},
    woStatRenderFlagsById: {},
    // maps offline UUID assignment_id string → real server assignment_id number after sync
    forwardedAssignmentIds: {},

    setAssignmentIdForward: (oldId, newId) =>
      set((state) => {
        state.forwardedAssignmentIds[String(oldId)] = newId;
      }),

    /**
     * Insert or replace multiple work orders
     */
    addAssignmentWithDetails: (wo) =>
      set((state) => {
        // ✅ normalize ids (handles assignment_id vs assignmentId)
        const assignmentIdRaw = wo?.assignmentId ?? wo?.assignment_id;
        const woIdRaw = wo?.id ?? wo?.work_order_id;
        const assignmentId = MathTruncStringHandler(assignmentIdRaw);
        const woId = MathTruncStringHandler(woIdRaw);
        if (!assignmentId) return;

        const {
          Customer,
          contact,
          equipments = [],
          notes = [],
          attachments = [],
          Technician = [],
          tags = [],
          ...metaFields
        } = wo;

        // ✅ build list item
        const listItem = {
          assignmentId, // keep it consistent everywhere
          woId,
          scheduled: wo?.Technician?.[0]?.scheduled || '',
          scheduled_time:
            normalizeTime(wo?.Technician?.[0]?.scheduled_time) || '00:00:00Z',
        };
        // ✅ UPSERT in main list
        const idx = state.allWoAssignAndWoIds.findIndex(
          (item) => MathTruncStringHandler(item.assignmentId) == assignmentId
        );
        if (idx === -1) {
          state.allWoAssignAndWoIds.push(listItem);
        } else {
          // update existing instead of pushing a new row
          state.allWoAssignAndWoIds[idx] = {
            ...state.allWoAssignAndWoIds[idx],
            ...listItem,
          };
        }

        // // ✅ UPSERT in master list too
        const midx = state.allWoAssignAndWoIdsMaster.findIndex(
          (item) => MathTruncStringHandler(item.assignmentId) == assignmentId
        );
        if (midx === -1) {
          state.allWoAssignAndWoIdsMaster.push({ ...listItem }); // clone so not same ref
        } else {
          state.allWoAssignAndWoIdsMaster[midx] = {
            ...state.allWoAssignAndWoIdsMaster[midx],
            ...listItem,
          };
        }
        // ✅ Upsert normalized entities (this part was already fine)
        state.workOrdersById[assignmentId] = metaFields;
        state.assignments[assignmentId] = {
          woId,
          customerId: Customer?.id,
          contactId: contact?.contact_id,
          equipmentIds: equipments.map((e) => MathTruncStringHandler(e.equipment_id)),
          noteIds: notes.map((n) => n.note_id),
          attachmentIds: attachments.map((a) => a.id),
          technicianIds: Technician.map((t) => t.assignment_id),
          tagIds: tags.map((t) => t.id),
        };

        if (Customer?.id) state.customersById[Customer.id] = Customer;
        if (contact?.contact_id) {
          const existingContact = state.contactsById[contact.contact_id] || {};
          const incomingContact = Object.fromEntries(
            Object.entries(contact).filter(([, v]) => v !== undefined),
          );
          state.contactsById[contact.contact_id] = {...existingContact, ...incomingContact};
        }

        tags.forEach((t) => (state.tagsById[t.id] = t));
        equipments.forEach((e) => (state.equipmentsById[MathTruncStringHandler(e.equipment_id)] = e));
        notes.forEach((n) => (state.notesById[n.note_id] = n));
        Technician.forEach((t) => (state.techniciansById[t.assignment_id] = t));

        state.woStatRenderFlagsById[woId] = { workflow: false, attachment: false };
      }),

    transformWorkOrders: ({ network, filterFn, sortFn } = {}) =>
      set((state) => {
        // ✅ ALWAYS start from master
        let list = [...state.allWoAssignAndWoIdsMaster];

        // ✅ FILTER (optional)
        if (typeof filterFn === 'function') {
          list = list.filter(filterFn);
        }

        // ✅ SORT (optional / default)
        list.sort((a, b) => {
          if (typeof sortFn === 'function') {
            return sortFn(a, b);
          }

          const timeA = normalizeTime(a.scheduled_time);
          const timeB = normalizeTime(b.scheduled_time);

          const dateA = new Date(`${a.scheduled}T${timeA}`);
          const dateB = new Date(`${b.scheduled}T${timeB}`);

          const diff = dateA - dateB;

          if (diff !== 0 || !network) return diff;

          return Number(a.woId) - Number(b.woId);
        });

        // ✅ ONLY visible list is replaced
        state.allWoAssignAndWoIds = list;
      }),
    removeAssignmentById: (assignmentId) =>
      set((state) => {
        delete state.assignments[assignmentId];
        delete state.workOrdersById[assignmentId];

        // Also remove from main list
        state.allWoAssignAndWoIds = state.allWoAssignAndWoIds.filter(
          (item) => MathTruncStringHandler(item.assignmentId) !== MathTruncStringHandler(assignmentId)
        );
        state.allWoAssignAndWoIdsMaster = state.allWoAssignAndWoIdsMaster.filter(
          (item) => MathTruncStringHandler(item.assignmentId) !== MathTruncStringHandler(assignmentId)
        );
        // Note: we do NOT remove from master list to preserve original data for transformations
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

      

    upsertNotesById: (notesArray, woId) =>
      set((state) => {
        notesArray.forEach(note => {
          if (!note || note.note_id == null) return;
          const id = MathTruncStringHandler(note.note_id);

          // When syncing offline notes, uuid_id holds the old offline key.
          // Remove the stale UUID entry so it doesn't linger alongside the real server entry.
          const oldKey = note.uuid_id ? MathTruncStringHandler(note.uuid_id) : null;
          const hasOldKey = oldKey != null && String(oldKey) !== String(id);
          if (hasOldKey) {
            delete state.notesById[oldKey];
          }

          state.notesById[id] = note;
        });
        // After upserting notes, ensure the assignment's noteIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });
        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          // Normalize all existing ids to strings to prevent Set type-coercion duplicates
          // (server data uses numbers, SQLite returns strings for the same id)
          const existingNoteIds = new Set(assignment.noteIds.map(id => String(id)));
          notesArray.forEach(note => {
            if (note && note.note_id != null) {
              const id = String(MathTruncStringHandler(note.note_id));
              const oldKey = note.uuid_id ? String(MathTruncStringHandler(note.uuid_id)) : null;
              if (oldKey != null && oldKey !== id) {
                existingNoteIds.delete(oldKey);
              }
              existingNoteIds.add(id);
            }
          });
          state.assignments[assignmentId] = {
            ...assignment,
            noteIds: Array.from(existingNoteIds),
          };
        } else {
          console.warn(`No assignment found for woId ${woId} when upserting notes.`);
        }
      }),
    deleteNoteById: (noteId, woId) =>
      set((state) => {
        const id = MathTruncStringHandler(noteId);
        delete state.notesById[id];

        // After deleting the note, ensure the assignment's noteIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          state.assignments[assignmentId] = {
            ...assignment,
            noteIds: assignment.noteIds.filter(nid => MathTruncStringHandler(nid) != id),
          };
        } else {
          console.warn(`No assignment found for woId ${woId} when deleting note.`);
        }
      }),


    upsertTagById: (tag, woId) =>
      set((state) => {
        const tag_id = tag?.id || tag?.tag_id;
        if (!tag || tag_id == null) return;

        const tagId = MathTruncStringHandler(tag_id);
        state.tagsById[tagId] = tag;

        // After upserting tag, ensure the assignment's tagIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          const existingTagIds = new Set(assignment.tagIds);
          existingTagIds.add(tagId);
          state.assignments[assignmentId] = {
            ...assignment,
            tagIds: Array.from(existingTagIds),
          };
        } else {
          console.warn(`No assignment found for woId ${woId} when upserting tag.`);
        }
      }),


    deleteTagById: (tagId, woId) =>
      set((state) => {
        const id = MathTruncStringHandler(tagId);
        delete state.tagsById[id];

        const woIdStr = String(woId);

        Object.entries(state.assignments).forEach(
          ([assignmentId, assignment]) => {
            if (String(assignment.woId) === woIdStr) {
              state.assignments[assignmentId] = {
                ...assignment,
                tagIds: assignment.tagIds.filter(tid => MathTruncStringHandler(tid) !== MathTruncStringHandler(id)),
              };
            }
          }
        );
      }),

    batchUpsertEquipmentsForWo: (equipmentsArray, woId) =>
      set((state) => {
        if (!equipmentsArray?.length) return;

        const incoming = equipmentsArray.filter(
          e => e?.equipment_id != null && !state.equipmentsById[MathTruncStringHandler(e.equipment_id)]
        );

        if (!incoming.length) return;

        incoming.forEach(equipment => {
          state.equipmentsById[MathTruncStringHandler(equipment.equipment_id)] = equipment;
        });

        const assignmentEntry = Object.entries(state.assignments).find(
          ([_, assignment]) => String(assignment.woId) === String(woId)
        );

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          const existingIds = new Set(assignment.equipmentIds || []);
          incoming.forEach(e => existingIds.add(MathTruncStringHandler(e.equipment_id)));
          state.assignments[assignmentId] = {
            ...assignment,
            equipmentIds: Array.from(existingIds),
          };
        }
      }),

    upsertEquipmentById: (equipment, woId) =>
      set((state) => {
        if (!equipment || equipment.equipment_id == null) return;
        const id = String(MathTruncStringHandler(equipment.equipment_id));

        // When syncing offline equipment, uuid_id holds the old offline key.
        // Remove the stale UUID entry so it doesn't linger alongside the real server entry.
        const oldKey = equipment.uuid_id ? MathTruncStringHandler(equipment.uuid_id) : null;
        const hasOldKey = oldKey != null && String(oldKey) !== String(id);
        if (hasOldKey) {
          delete state.equipmentsById[oldKey];
        }

        state.equipmentsById[id] = equipment;

        // After upserting equipment, ensure the assignment's equipmentIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          const existingEquipmentIds = new Set(assignment.equipmentIds);
          if (hasOldKey) {
            existingEquipmentIds.delete(oldKey);
          }
          existingEquipmentIds.add(id);
          const updatedIds = Array.from(existingEquipmentIds);
          state.assignments[assignmentId] = {
            ...assignment,
            equipmentIds: updatedIds,
          };
          state.workOrdersById[assignmentId] = {
            ...state.workOrdersById[assignmentId],
            equipmentCount: updatedIds.length,
          };
        } else {
          console.warn(`No assignment found for woId ${woId} when upserting equipment.`);
        }
      }),

    upsertContactById: (contact, work_order_id) =>
      set((state) => {
        if (!contact || contact.contact_id == null) return;
        const id = MathTruncStringHandler(contact.contact_id);

        const existingContact = state.contactsById[id] || {};
        const incomingContact = Object.fromEntries(
          Object.entries(contact).filter(([, v]) => v !== undefined),
        );
        state.contactsById[id] = {...existingContact, ...incomingContact};

        // After upserting contact, ensure the assignment's contactId is in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(work_order_id);
        });

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          state.assignments[assignmentId] = {
            ...assignment,
            contactId: id,
          };
        } else {
          console.warn(`No assignment found for woId ${work_order_id} when upserting contact.`);
        }
      }),

    deleteContactById: (contactId, custId) =>
      set((state) => {
        const id = MathTruncStringHandler(contactId);
        delete state.contactsById[id];

        const woIdStr = String(custId);

        Object.entries(state.assignments).forEach(
          ([assignmentId, assignment]) => {
            if (String(assignment.customerId) == woIdStr) {
              assignment.contactId = null; // Assuming one contact per assignment
            }
          }
        );
      }),

    deleteEquipmentById: (equipmentId, woId) =>
      set((state) => {
        const id = MathTruncStringHandler(equipmentId);
        delete state.equipmentsById[id];

        const woIdStr = String(woId);

        Object.entries(state.assignments).forEach(
          ([assignmentId, assignment]) => {
            if (String(assignment.woId) === woIdStr) {
              const updatedIds = assignment.equipmentIds.filter(eid => MathTruncStringHandler(eid) != id);
              assignment.equipmentIds = updatedIds;
              state.workOrdersById[assignmentId] = {
                ...state.workOrdersById[assignmentId],
                equipmentCount: updatedIds.length,
              };
            }
          }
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
      useWorkOrderDetailsStore.getState().clearDetailsData(); 
      set((state) => {
        state.assignments = {};
        state.workOrdersById = {};
        state.customersById = {};
        state.contactsById = {};
        state.equipmentsById = {};
        state.notesById = {};
        state.techniciansById = {};
        state.tagsById = {};
        state.allWoAssignAndWoIds = [];
        state.allWoAssignAndWoIdsMaster = [];
        state.woStatRenderFlagsById = {};
        state.forwardedAssignmentIds = {};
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