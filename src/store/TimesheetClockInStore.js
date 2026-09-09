import { create } from 'zustand';

export const useTimesheetClockInStore = create((set) => ({
  pendingClockIn: false,
  setPendingClockIn: (value) => set({ pendingClockIn: value }),
  pendingClockOut: false,
  setPendingClockOut: (value) => set({ pendingClockOut: value }),
  clockActionInProgress: false,
  setClockActionInProgress: (value) => set({ clockActionInProgress: value }),
}));

export const setPendingClockIn = (value) => {
  useTimesheetClockInStore.getState().setPendingClockIn(value);
};

export const setPendingClockOut = (value) => {
  useTimesheetClockInStore.getState().setPendingClockOut(value);
};
