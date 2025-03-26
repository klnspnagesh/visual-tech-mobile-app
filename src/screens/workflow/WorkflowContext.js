import React, { createContext, useContext, useState } from 'react';

const WorkflowContext = createContext();

export const WorkflowProvider = ({ children }) => {
  const [lastItemId, setLastItemId] = useState(null);
  const [selectedList, setSelectedList] = useState([]);

  return (
    <WorkflowContext.Provider value={{ lastItemId, setLastItemId ,selectedList, setSelectedList}}>
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflowContext = () => useContext(WorkflowContext);
