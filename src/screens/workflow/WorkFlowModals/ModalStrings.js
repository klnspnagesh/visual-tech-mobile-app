/**
 * Modal Strings & Constants
 * Centralized storage for all modal titles, descriptions, and button labels
 */

export const ModalStrings = {
  // Calculate Session Modal
  CALCULATE_SESSION: {
    title: 'Calculate Session',
    description: `All workflows should be completed before you can Complete the work order. Please complete all workflows before finalizing the work order.\n\nOne or more workflows are not yet complete. Are you sure you want to calculate the labour lines and complete the work order?`,
  },

  // Work order status change refused by the API
  STATUS_UPDATE_FAILED: {
    title: 'Status Update Failed',
    description: 'The work order status could not be updated.',
  },

};

export const ModalActions = {
  CALCULATE: { key: 'CALCULATE', label: 'Calculate' },
  CANCEL: { key: 'CANCEL', label: 'Cancel' },
  CONFIRM: { key: 'CONFIRM', label: 'Confirm' },
  SUSPEND: { key: 'SUSPEND', label: 'Suspend' },
  DONE: { key: 'DONE', label: 'Done' },
  REOPEN: { key: 'REOPEN', label: 'Reopen' },
  OK: { key: 'OK', label: 'Ok' },
  // Add more actions as needed
};
