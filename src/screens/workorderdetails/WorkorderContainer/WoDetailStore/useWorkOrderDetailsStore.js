import { create } from "zustand";
import shallow from 'zustand/shallow';
import Strings from "../../../../utils/Strings";

const useWorkOrderDetailsStore = create((set, get) => ({
  isLoading: false,
  refreshing: false,
  collapseStates: { // Group expand/collapse
    [Strings.WODETAILSDETAILS]: false,
    [Strings.WODETAILSCONTACTS]: false,
    [Strings.WODETAILSNOTES]: false,
    [Strings.WODETAILSEQUIPMENTS]: false,
    [Strings.WODETAILSCOMMUNICATIONS]: false,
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
  setAllCollapsesFalse: () => set({ collapseStates: {
        [Strings.WODETAILSDETAILS]: false,
        [Strings.WODETAILSCONTACTS]: false,
        [Strings.WODETAILSNOTES]: false,
        [Strings.WODETAILSEQUIPMENTS]: false,
        [Strings.WODETAILSCOMMUNICATIONS]: false,
        [Strings.WODETAILSTECHNICIANS]: false,
        [Strings.WODETAILSADDITIONALFIELDS]: false,
      } }),

  clearDetailsData: () =>
    set({
      isLoading: false,
      refreshing: false,
      collapseStates: {
        [Strings.WODETAILSDETAILS]: false,
        [Strings.WODETAILSCONTACTS]: false,
        [Strings.WODETAILSNOTES]: false,
        [Strings.WODETAILSEQUIPMENTS]: false,
        [Strings.WODETAILSCOMMUNICATIONS]: false,
        [Strings.WODETAILSTECHNICIANS]: false,
        [Strings.WODETAILSADDITIONALFIELDS]: false,
      },
      // showHideFields: [],
    }),

}));


export default useWorkOrderDetailsStore;
