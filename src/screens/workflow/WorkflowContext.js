import React, { createContext, useContext, useState } from 'react';

const WorkflowContext = createContext();

export const WorkflowProvider = ({ children }) => {
  const [lastItemId, setLastItemId] = useState(null);

  return (
    <WorkflowContext.Provider value={{ lastItemId, setLastItemId }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflowContext = () => useContext(WorkflowContext);
