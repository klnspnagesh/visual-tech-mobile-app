import { useMemo } from "react";
import { shallow } from "zustand/shallow";
import { useWorkOrderListStore } from "../../../workorder/Store/WorkOrderListStore";


const EMPTY_ARRAY = [];

export const useAssignmentTags = (assignmentId) => {
 const tagIds = useWorkOrderListStore(
     state => state.assignments[assignmentId]?.tagIds || EMPTY_ARRAY,
     shallow
   );
  const tagsById = useWorkOrderListStore(
      state => state.tagsById
    );
 return useMemo(() => {
    if (!tagIds || !tagsById) return [];
    return tagIds
      .map(tagId => tagsById[tagId])
      .filter(tag => tag !== undefined);
  }, [tagIds, tagsById]);
};

export const useAssignmentNotes = (assignmentId) => {
  if (!assignmentId) {
    return [];
  }
  const noteIds = useWorkOrderListStore(
    state => state.assignments[assignmentId]?.noteIds || EMPTY_ARRAY,
    shallow
  );
  const notesById = useWorkOrderListStore(
    state => state.notesById
  );
  return useMemo(() => {
    if (!noteIds || !notesById) return [];
    return noteIds
      .map(noteId => notesById[noteId])
      .filter(note => note !== undefined);
  }, [noteIds, notesById]);
};


export const useAssignmentEquipment = (assignmentId) => {
  const equipmentIds = useWorkOrderListStore(
    state => state.assignments[assignmentId]?.equipmentIds || EMPTY_ARRAY,
    shallow
  );
  const equipmentsById = useWorkOrderListStore(
    state => state.equipmentsById
  );
  return useMemo(() => {
    if (!equipmentIds || !equipmentsById) return [];
    const seen = new Set();
    return equipmentIds
      .map(equipmentId => equipmentsById[equipmentId])
      .filter(equipment => {
        if (equipment === undefined) return false;
        const key = String(equipment.equipment_id).replace(/\.0+$/, '');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [equipmentIds, equipmentsById]);
}

export const useAssignmentContacts = (assignmentId) => {
  const contactIds = useWorkOrderListStore(
    state => state.assignments[assignmentId]?.contactIds || EMPTY_ARRAY,
    shallow
  );
  const contactsById = useWorkOrderListStore(
    state => state.contactsById
  );
  return useMemo(() => {
    if (!contactIds || !contactsById) return [];
    return contactIds
      .map(contactId => contactsById[contactId])
      .filter(contact => contact !== undefined);
  }, [contactIds, contactsById]);
}


export const useAssignmentTechnicians = (assignmentId) => {
  const technicianIds = useWorkOrderListStore(
    state => state.assignments[assignmentId]?.technicianIds || EMPTY_ARRAY,
    shallow
  );
  const techniciansById = useWorkOrderListStore(
    state => state.techniciansById
  );
  return useMemo(() => {
    if (!technicianIds || !techniciansById) return [];
    return technicianIds
      .map(techId => techniciansById[techId])
      // .filter(tech => tech.assignment_id == assignmentId);
  }, [technicianIds, techniciansById]);
}


export const useAssignmentCustomer = (assignmentId) => {
  const customerId = useWorkOrderListStore.getState().assignments[assignmentId]?.customerId;
  const customersById = useWorkOrderListStore.getState().customersById;
  return useMemo(() => {
    if (!customerId || !customersById) return null;
    return customersById[customerId] || null;
  }, [customerId, customersById]);
}