/**
 * Modal Strings & Constants
 * Centralized storage for all modal titles, descriptions, and button labels
 */

export const ModalStrings = {
  // Calculate Session Modal
  CALCULATE_SESSION: {
    title: 'Calculate Session',
    description: `All workflows must be completed before you can Complete Job. Please complete all workflows before finalizing the job.\n\nOne or more workflows are not yet complete. Are you sure you want to calculate the labour lines and complete the job?`,
  },

};

export const ModalActions = {
  CALCULATE: { key: 'CALCULATE', label: 'Calculate' },
  CANCEL: { key: 'CANCEL', label: 'Cancel' },
  CONFIRM: { key: 'CONFIRM', label: 'Confirm' },
  SUSPEND: { key: 'SUSPEND', label: 'Suspend' },
  DONE: { key: 'DONE', label: 'Done' },
  // Add more actions as needed
};
