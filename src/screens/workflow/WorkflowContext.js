import React, { createContext, useContext, useState, useRef } from 'react';

const WorkflowContext = createContext();

export const WorkflowProvider = ({ children }) => {
  const sectionListRef = useRef(null);
  // Holds the native view ref of whichever NumericTypeComponent step is currently focused
  const focusedStepViewRef = useRef(null);
  // Holds the step id of whichever general text input is currently focused
  const focusedInputStepId = useRef(null);

  return (
    <WorkflowContext.Provider value={{
    sectionListRef,
    focusedStepViewRef,
    focusedInputStepId,
    }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflowContext = () => useContext(WorkflowContext);
