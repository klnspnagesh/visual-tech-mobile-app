import { create } from "zustand";
import shallow from 'zustand/shallow'; // Import for selectors

const useWorkOrderDetailsStore = create((set, get) => ({
  workOrder: null,
  isLoading: false,
  refreshing: false,
  collapseStates: { // Group expand/collapse
    details: false,
    contacts: false,
    notes: false,
    equipments: false,
    communications: false,
    technicians: false,
    additionalFields: false,
  },
  additionalContacts: [],
  woScheduledDate: null,
  equipList: 0,
  selectedNoteId: null,
  showHideFields: [],
  woTechnicians: [],
  additionalContacts: [],
  
  // Actions

  setWorkOrder: (serviceOrder) =>
  set((state) => {
    if (state.workOrder?.WorkOrderDetails?.id === serviceOrder?.WorkOrderDetails?.id) {
      return state;
    }
    return { workOrder: serviceOrder };
  }),
  setLoading: (loading) => set({ isLoading: loading }),
  setRefreshing: (refreshing) => set({ refreshing }),
  toggleCollapse: (section) =>
    set((state) => ({
      collapseStates: {
        ...state.collapseStates,
        [section]: !state.collapseStates[section],
      },
    })),
  setAdditionalContacts: (contacts) => set({ additionalContacts: contacts }),
  setWoScheduledDate: (date) => set({ woScheduledDate: date }),
  setEquipList: (count) => set({ equipList: count }),
  setSelectedNoteId: (id) => set({ selectedNoteId: id }),

  // Action for sorting/filtering notes (move from component)
  updateNotes: (notes) =>
    set((state) => ({
      workOrder: {
        ...state.workOrder,
        notes: notes
          .map(n => ({ ...n, note_id: String(n.note_id) })) // Normalize IDs
          .sort((a, b) => b.note_id.localeCompare(a.note_id)), // Sort descending
      },
    })),
  setShowHideFields: (fields) => set({ showHideFields: fields }),
  setWoTechnicians: (technicians) => set({ woTechnicians: technicians }),
  setAdditionalContacts: (contacts) => set({ additionalContacts: contacts }),
  

  // Similar for tags, status, etc.
}));

export default useWorkOrderDetailsStore;

// In component usage:
// const { collapseStates, toggleCollapse } = useWorkOrderDetailsStore(
//   (state) => ({ collapseStates: state.collapseStates, toggleCollapse: state.toggleCollapse }),
//   shallow // Only re-render if these change
// );