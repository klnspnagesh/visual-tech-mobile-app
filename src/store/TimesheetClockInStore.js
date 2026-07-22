import { create } from 'zustand';

export const useTimesheetClockInStore = create((set) => ({
  pendingClockIn: false,
  setPendingClockIn: (value) => set({ pendingClockIn: value }),
}));

export const setPendingClockIn = (value) => {
  useTimesheetClockInStore.getState().setPendingClockIn(value);
};
