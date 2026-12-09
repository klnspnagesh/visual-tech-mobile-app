import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';
import { normalizeImageBase64, normalizeTime } from '../workorder/workOrderUtils/WorkOrderUtils';
import useWorkOrderDetailsStore from '../../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { normalizeId } from '../../../components/molecules/AttachmentUtils';
import { notesTagsTypes } from '../../../utils/constants';
import { DEFAULT_LIST_FILTERS, DEFAULT_LIST_SORT } from '../workorder/workOrderUtils/woListSort';


// A date-filter / search preview lives under its own key in each of these maps.
const dropRemotePreview = (state, key) => {
  delete state.workOrdersById[key];
  delete state.assignments[key];
  delete state.customersById[key];
  delete state.techniciansById[key];
};

export const useWorkOrderListStore = create(
  immer((set) => ({
    // normalized state
    assignments: {},
    allWoAssignAndWoIds: [],
    allWoAssignAndWoIdsMaster: [], // master list to always refer back for transformations
    workOrdersById: {},
    customersById: {},
    contactsById: {},
    contactsSyncVersion: 0,
    equipmentsById: {},
    notesById: {},
    techniciansById: {},
    tagsById: {},
    attachmentsById: {}, // API attachments with online URLs (for instant display after login)
    woStatRenderFlagsById: {},
    // maps offline UUID assignment_id string → real server assignment_id number after sync
    forwardedAssignmentIds: {},


    assignmentFilterMode: 'open',

    // The list's order from the Filters sheet (Sort by chip + ascending /
    // descending); the lists sort every row by it (woListSort: arrangeListRows).
    listSort: DEFAULT_LIST_SORT,
    // The list's filters from the Filters sheet (statuses, call types ticked);
    // the lists show only the matching rows (woListSort: arrangeListRows).
    listFilters: DEFAULT_LIST_FILTERS,
    setListFilters: (filters) =>
      set((state) => {
        state.listFilters = {
          statuses: [...(filters?.statuses || [])].filter(Boolean),
          callTypes: [...(filters?.callTypes || [])].filter(Boolean),
        };
      }),
    setListSort: (listSort) =>
      set((state) => {
        // A missing sort or direction falls back to the usual (Date, ascending).
        state.listSort = {
          sort: listSort?.sort || DEFAULT_LIST_SORT.sort,
          order: listSort?.order || DEFAULT_LIST_SORT.order,
        };
      }),

    hasAdHocDownloads: false,

    setAssignmentIdForward: (oldId, newId) =>
      set((state) => {
        state.forwardedAssignmentIds[String(oldId)] = newId;
      }),

    setAssignmentFilterMode: (mode) =>
      set((state) => {
        state.assignmentFilterMode = mode;
      }),

    setHasAdHocDownloads: (value) =>
      set((state) => {
        state.hasAdHocDownloads = value;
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
          equipmentIds: equipments.map((e) => String(MathTruncStringHandler(e.equipment_id))),
          noteIds: notes.map((n) => String(n.note_id).replace(/\.0+$/, '')),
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
        notes.forEach((n) => (state.notesById[String(n.note_id).replace(/\.0+$/, '')] = n));
        Technician.forEach((t) => (state.techniciansById[t.assignment_id] = t));

        state.woStatRenderFlagsById[woId] = { workflow: false, attachment: false };
      }),

    /**
     * Not-yet-downloaded work orders from the date filter / search API (built by
     * RemoteWorkOrderPreview.seedRemotePreviews), so WoCard can render them. Each is keyed by
     * its preview key in every map and never enters allWoAssignAndWoIds(Master).
     * Replaces the previous previews in the same update, except keepKeys.
     */
    replaceRemotePreviews: (previews, keepKeys = []) =>
      set((state) => {
        const keep = new Set([...previews.map(({ key }) => key), ...keepKeys].map(String));
        Object.keys(state.workOrdersById).forEach((key) => {
          if (state.workOrdersById[key]?.isRemotePreview && !keep.has(key)) dropRemotePreview(state, key);
        });
        previews.forEach(({ key, workOrder, customer, technician }) => {
          state.workOrdersById[key] = workOrder;
          state.customersById[key] = customer;
          if (technician) state.techniciansById[key] = technician;
          state.assignments[key] = {
            woId: null,
            customerId: key,
            contactId: null,
            equipmentIds: [],
            noteIds: [],
            attachmentIds: [],
            technicianIds: technician ? [key] : [],
            tagIds: [],
          };
        });
      }),

    // Drops every preview not in keepKeys (pass [] to drop them all).
    retainRemotePreviews: (keepKeys = []) =>
      set((state) => {
        const keep = new Set(keepKeys.map(String));
        Object.keys(state.workOrdersById).forEach((key) => {
          if (state.workOrdersById[key]?.isRemotePreview && !keep.has(key)) dropRemotePreview(state, key);
        });
      }),

    removeRemotePreview: (key) =>
      set((state) => {
        if (state.workOrdersById[key]?.isRemotePreview) dropRemotePreview(state, key);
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

        state.allWoAssignAndWoIds = state.allWoAssignAndWoIds.filter(
          (item) => String(item.assignmentId) !== String(assignmentId)
        );
        state.allWoAssignAndWoIdsMaster = state.allWoAssignAndWoIdsMaster.filter(
          (item) => String(item.assignmentId) !== String(assignmentId)
        );
        // Note: we do NOT remove from master list to preserve original data for transformations
      }),

    // ✅ COMMON: update a single field by key
    // ------------------------------------------
    updateWorkOrderField: (id, key, value) => {
      set((state) => {
        const assignId = MathTruncStringHandler(id);
        const prev = state.workOrdersById[assignId];

        if (prev?.[key] === value) return state;

        return {
          workOrdersById: {
            ...state.workOrdersById,
            [assignId]: {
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
          const id = String(note.note_id).replace(/\.0+$/, '');

          const oldKey = note.uuid_id ? String(note.uuid_id) : null;
          if (oldKey != null && oldKey !== id) delete state.notesById[oldKey];
          if (String(note.note_id) !== id) delete state.notesById[String(note.note_id)];

          state.notesById[id] = note;
        });
        // After upserting notes, ensure the assignment's noteIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });
        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          // Canonicalize existing ids so float-string ("21146.0") and number (21146)

          const existingNoteIds = new Set(
            assignment.noteIds.map(nid => String(nid).replace(/\.0+$/, ''))
          );
          notesArray.forEach(note => {
            if (note && note.note_id != null) {
              const id = String(note.note_id).replace(/\.0+$/, '');
              const oldKey = note.uuid_id ? String(note.uuid_id) : null;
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
        const id = String(noteId).replace(/\.0+$/, '');
        delete state.notesById[id];
        if (String(noteId) !== id) delete state.notesById[String(noteId)];

        // After deleting the note, ensure the assignment's noteIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          state.assignments[assignmentId] = {
            ...assignment,
            noteIds: assignment.noteIds.filter(nid => String(nid).replace(/\.0+$/, '') !== id),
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
        // A tag added offline is keyed by its uuid until it syncs; drop that key
        // when the server id arrives so the tag isn't shown twice.
        const staleKey =
          tag.uuid_id && String(tag.uuid_id) !== String(tagId) ? String(tag.uuid_id) : null;
        if (staleKey != null) delete state.tagsById[staleKey];
        state.tagsById[tagId] = tag;

        // After upserting tag, ensure the assignment's tagIds are in sync
        const assignmentEntry = Object.entries(state.assignments).find(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });

        if (assignmentEntry) {
          const [assignmentId, assignment] = assignmentEntry;
          const existingTagIds = new Set(
            assignment.tagIds.filter(tid => String(tid) !== staleKey)
          );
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

        Object.entries(state.assignments)
          .filter(([_, assignment]) => String(assignment.woId) === String(woId))
          .forEach(([assignmentId, assignment]) => {
            const existingIds = new Set((assignment.equipmentIds || []).map(String));
            incoming.forEach(e => existingIds.add(String(MathTruncStringHandler(e.equipment_id))));
            state.assignments[assignmentId] = {
              ...assignment,
              equipmentIds: Array.from(existingIds),
            };
          });
      }),

    upsertEquipmentById: (equipment, woId, previousId) =>
      set((state) => {
        if (!equipment || equipment.equipment_id == null) return;
        const id = String(MathTruncStringHandler(equipment.equipment_id));

        // When syncing offline equipment, uuid_id holds the old offline key.
        // Remove the stale UUID entry so it doesn't linger alongside the real server entry.
        const staleId = previousId ?? equipment.uuid_id;
        const oldKey = staleId ? String(MathTruncStringHandler(staleId)) : null;
        const hasOldKey = oldKey != null && oldKey !== id;
        if (hasOldKey) {
          delete state.equipmentsById[oldKey];
        }

        state.equipmentsById[id] = equipment;

        // After upserting equipment, ensure the assignment's equipmentIds are in sync
        const assignmentEntries = Object.entries(state.assignments).filter(([_, assignment]) => {
          return String(assignment.woId) === String(woId);
        });

        if (assignmentEntries.length) {
          assignmentEntries.forEach(([assignmentId, assignment]) => {
            const existingEquipmentIds = new Set((assignment.equipmentIds || []).map(String));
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
          });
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

    mergeContacts: (contacts) =>
      set((state) => {
        (contacts || []).forEach((contact) => {
          if (!contact || contact.contact_id == null) return;
          const id = MathTruncStringHandler(contact.contact_id);
          const existingContact = state.contactsById[id];
          if (!existingContact) return;
          const incomingContact = Object.fromEntries(
            Object.entries(contact).filter(([, v]) => v !== undefined),
          );
          if ('picture' in incomingContact) {
            incomingContact.picture = normalizeImageBase64(incomingContact.picture) || null;
          }
          state.contactsById[id] = {...existingContact, ...incomingContact};
        });
        state.contactsSyncVersion += 1;
      }),

    bumpContactsSyncVersion: () =>
      set((state) => {
        state.contactsSyncVersion += 1;
      }),

    remapContactId: (oldContactId, newContactId) =>
      set((state) => {
        const oldId = MathTruncStringHandler(oldContactId);
        const newId = MathTruncStringHandler(newContactId);
        if (!oldId || !newId || oldId === newId) return;
        const oldContact = state.contactsById[oldId];
        if (oldContact) {
          state.contactsById[newId] = {...oldContact, ...(state.contactsById[newId] || {}), contact_id: newId};
          delete state.contactsById[oldId];
        }
        Object.values(state.assignments).forEach((assignment) => {
          if (String(assignment.contactId) === String(oldId)) {
            assignment.contactId = newId;
          }
        });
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
     * Store API attachments (with online URLs) for instant display after login
     * Syncs to DB in background; DB data overwrites this once downloads complete
     */
    setAttachmentsFromApi: (attachments) => {
      set((state) => {
        if (Array.isArray(attachments)) {
          attachments.forEach(att => {
            const key = normalizeId(att?.id);
            if (key != null) state.attachmentsById[key] = att;
          });
        }
      });
    },

    clearAttachments: () => {
      set((state) => {
        state.attachmentsById = {};
      });
    },

    /**
     * Insert/update a single attachment (e.g. from a websocket event) so screens
     * reading attachmentsById/getAttachmentsForWorkOrder reflect it instantly.
     */
    upsertAttachment: (attachment) => {
      const key = normalizeId(attachment?.id);
      if (key == null) return;
      set((state) => {
        state.attachmentsById[key] = attachment;
      });
    },

    /**
     * Remove a single attachment (e.g. from a websocket delete event).
     *
     * attachmentsById is a sparse, session-scoped cache — it only holds whatever arrived
     * via a live socket event during THIS app session, not the full DB-backed history. A
     * receiving device very often never had the just-deleted id in here at all. Immer's
     * `delete` on a key that isn't present is correctly detected as a no-op and keeps the
     * SAME object reference (a real optimization, not a bug) — but Library.js's refresh
     * effect only re-fires on an attachmentsById reference change, so that no-op silently
     * dropped the delete notification entirely on any device where the store was sparse.
     * Always reassigning a fresh object (regardless of whether the key existed) guarantees
     * subscribers see a change and re-run their always-correct DB-backed refetch.
     */
    removeAttachmentById: (attachmentId) => {
      const key = normalizeId(attachmentId);
      if (key == null) return;
      set((state) => {
        const updated = { ...state.attachmentsById };
        delete updated[key];
        state.attachmentsById = updated;
      });
    },

    /**
     * Get attachments for a specific work order
     * Only return attachments where reference_type is work_order (100) or work_order_step (102)
     * to avoid equipment/customer/etc attachments that happen to have a work_order_id field.
     */
    getAttachmentsForWorkOrder: (workOrderId) => {
      const allAttachments = Object.values(useWorkOrderListStore.getState().attachmentsById);
      const filtered = allAttachments.filter(att =>
        att && (
          (att.reference_type === 100 && Number(att.reference_id) === Number(workOrderId)) ||
          (att.reference_type === 102 && Number(att.reference_id) === Number(workOrderId))
        )
      );
      return filtered;
    },

    /**
     * Get attachments for a specific customer (reference_type 10). attachmentsById
     * itself is not actually work-order-scoped — upsertAttachment/updateAttachmentImage
     * write any attachment here regardless of reference_type — this is just the
     * customer-side counterpart to getAttachmentsForWorkOrder above, so CustLibrary.js
     * can merge in editTime-bearing entries the same way Library.js already does.
     */
    getAttachmentsForCustomer: (customerId) => {
      const allAttachments = Object.values(useWorkOrderListStore.getState().attachmentsById);
      return allAttachments.filter(att =>
        att &&
        att.reference_type === notesTagsTypes.customer &&
        Number(att.reference_id) === Number(customerId)
      );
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
        state.attachmentsById = {};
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