import { create } from 'zustand';
import Strings from '../../../utils/Strings';

const useEquipInfoStore = create((set) => ({
  headerToggleState: true, // true = expand all, false = collapse all
  collapseStates: {
    info: false,
    aiTroubleshoot: false,
    additionalFields: false,
    linkedEquipments: false,
    workorders: false,
    tags: false,
    notes: false,
    warranty: false,
  },

  setLoading: (loading) => set({ isLoading: loading }),
  setRefreshing: (refreshing) => set({ refreshing }),

  toggleCollapse: (section) =>
    set((state) => ({
      collapseStates: {
        ...state.collapseStates,
        [section]: !state.collapseStates[section],
      },
    })),

  setCollapseState: (section, isCollapsed) =>
    set((state) => ({
      collapseStates: {
        ...state.collapseStates,
        [section]: isCollapsed,
      },
    })),

  setAllCollapsesState: (isCollapsed) => set({ collapseStates: {
    info: isCollapsed,
    aiTroubleshoot: isCollapsed,
    additionalFields: isCollapsed,
    linkedEquipments: isCollapsed,
    workorders: isCollapsed,
    tags: isCollapsed,
    notes: isCollapsed,
    warranty: isCollapsed,
  }}),

  setAllCollapsesFalse: () => set({
    headerToggleState: true,
    collapseStates: {
      info: false,
      aiTroubleshoot: false,
      additionalFields: false,
      linkedEquipments: false,
      workorders: false,
      tags: false,
      notes: false,
      warranty: false,
    }
  }),

  toggleHeaderState: () => set((state) => {
    const newHeaderState = !state.headerToggleState;
    const collapseValue = newHeaderState ? false : true;
    return {
      headerToggleState: newHeaderState,
      collapseStates: {
        info: collapseValue,
        aiTroubleshoot: collapseValue,
        additionalFields: collapseValue,
        linkedEquipments: collapseValue,
        workorders: collapseValue,
        tags: collapseValue,
        notes: collapseValue,
        warranty: collapseValue,
      }
    };
  }),
}));

export default useEquipInfoStore;
