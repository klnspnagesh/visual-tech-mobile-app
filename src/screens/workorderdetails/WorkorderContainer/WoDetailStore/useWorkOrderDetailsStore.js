import { create } from "zustand";
import shallow from 'zustand/shallow';
import Strings from "../../../../utils/Strings";

const useWorkOrderDetailsStore = create((set, get) => ({
  isLoading: false,
  refreshing: false,
  headerToggleState: true, // true = expand all, false = collapse all
  collapseStates: { // Group expand/collapse
    [Strings.WODETAILSDETAILS]: false,
    [Strings.WODETAILSCONTACTS]: false,
    [Strings.WODETAILSNOTES]: false,
    [Strings.WODETAILSEQUIPMENTS]: false,
    [Strings.WODETAILSAITROUBLESHOOT]: false,
    [Strings.WODETAILSCOMMUNICATIONS]: false,

    [Strings.WODETAILSLOGS]: false,
    [Strings.WODETAILSTECHNICIANS]: false,
    [Strings.WODETAILSADDITIONALFIELDS]: false,
  },
    showHideFields: [],
  
  // Actions

  setLoading: (loading) => set({ isLoading: loading }),
  setRefreshing: (refreshing) => set({ refreshing }),
  toggleCollapse: (section) =>
    set((state) => ({
      collapseStates: {
        ...state.collapseStates,
        [section]: !state.collapseStates[section],
      },
    })),
  setShowHideFields: (fields) => set({ showHideFields: fields }),

  setAllCollapsesState: (isCollapsed) => {
    return set({ collapseStates: {
      [Strings.WODETAILSDETAILS]: isCollapsed,
      [Strings.WODETAILSCONTACTS]: isCollapsed,
      [Strings.WODETAILSNOTES]: isCollapsed,
      [Strings.WODETAILSEQUIPMENTS]: isCollapsed,
      [Strings.WODETAILSAITROUBLESHOOT]: isCollapsed,
      [Strings.WODETAILSCOMMUNICATIONS]: isCollapsed,

      [Strings.WODETAILSLOGS]: isCollapsed,
      [Strings.WODETAILSTECHNICIANS]: isCollapsed,
      [Strings.WODETAILSADDITIONALFIELDS]: isCollapsed,
    }});
  },

  toggleHeaderState: () => set((state) => {
    const newHeaderState = !state.headerToggleState;
    const collapseValue = newHeaderState ? false : true;
    return {
      headerToggleState: newHeaderState,
      collapseStates: {
        [Strings.WODETAILSDETAILS]: collapseValue,
        [Strings.WODETAILSCONTACTS]: collapseValue,
        [Strings.WODETAILSNOTES]: collapseValue,
        [Strings.WODETAILSEQUIPMENTS]: collapseValue,
        [Strings.WODETAILSAITROUBLESHOOT]: collapseValue,
        [Strings.WODETAILSCOMMUNICATIONS]: collapseValue,

        [Strings.WODETAILSLOGS]: collapseValue,
        [Strings.WODETAILSTECHNICIANS]: collapseValue,
        [Strings.WODETAILSADDITIONALFIELDS]: collapseValue,
      }
    };
  }),

  setAllCollapsesFalse: () => set({
    headerToggleState: true,
    collapseStates: {
      [Strings.WODETAILSDETAILS]: false,
      [Strings.WODETAILSCONTACTS]: false,
      [Strings.WODETAILSNOTES]: false,
      [Strings.WODETAILSEQUIPMENTS]: false,
    [Strings.WODETAILSAITROUBLESHOOT]: false,
      [Strings.WODETAILSCOMMUNICATIONS]: false,

      [Strings.WODETAILSLOGS]: false,
      [Strings.WODETAILSTECHNICIANS]: false,
      [Strings.WODETAILSADDITIONALFIELDS]: false,
    }
  }),

  clearDetailsData: () =>
    set({
      isLoading: false,
      refreshing: false,
      headerToggleState: true,
      collapseStates: {
        [Strings.WODETAILSDETAILS]: false,
        [Strings.WODETAILSCONTACTS]: false,
        [Strings.WODETAILSNOTES]: false,
        [Strings.WODETAILSEQUIPMENTS]: false,
    [Strings.WODETAILSAITROUBLESHOOT]: false,
        [Strings.WODETAILSCOMMUNICATIONS]: false,

        [Strings.WODETAILSLOGS]: false,
        [Strings.WODETAILSTECHNICIANS]: false,
        [Strings.WODETAILSADDITIONALFIELDS]: false,
      },
      // showHideFields: [],
    }),

}));


export default useWorkOrderDetailsStore;
