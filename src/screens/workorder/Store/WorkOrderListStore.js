import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';


export const useWorkOrderListStore = create(
  immer((set) => ({
    // normalized state
    workOrderMapByAssignmentId: {},
    workOrderByIds: [],

    workOrderListLoading: false,

    setWorkOrderListLoading: (value) => {
      set((state) => {
        state.workOrderListLoading = value;
      });
    },

    /**
     * Insert or replace multiple work orders
     */
    addOrReplaceWorkOrdersByAssignmentId: (workOrdersArray) => {
      set((state) => {
        workOrdersArray.forEach((wo) => {
          if (!wo?.assignmentId) return;

          state.workOrderMapByAssignmentId[wo.assignmentId] = wo;

          if (!state.workOrderByIds.includes(wo.assignmentId)) {
            state.workOrderByIds.push(wo.assignmentId);
          }
        });
      });
    },

    /**
     * Update a single work order
     */
    updateSingleWorkOrderByAssignmentId: (
      assignmentId,
      updateCallback
    ) => {
      set((state) => {
        const existing =
          state.workOrderMapByAssignmentId[assignmentId];

        if (!existing) return;

        state.workOrderMapByAssignmentId[assignmentId] =
          updateCallback(existing);
      });
    },

    /**
     * Reset everything
     */
    resetAllWorkOrdersFromStore: () => {
      set((state) => {
        state.workOrderMapByAssignmentId = {};
        state.workOrderByIds = [];
      });
    },
  }))
);


export { shallow };
