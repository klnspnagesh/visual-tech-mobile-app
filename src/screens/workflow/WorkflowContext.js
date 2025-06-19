import React, { createContext, useContext, useState } from 'react';

const WorkflowContext = createContext();

export const WorkflowProvider = ({ children }) => {
  const [lastItemId, setLastItemId] = useState([]);
  const [selectedList, setSelectedList] = useState([]);
  const [cusEquipmentPosition,setCustomerEquipmentPosition] = useState([]);
  const [workorderDetailsPosition,setWorkorderDetailsPosition] = useState([]);
  const [topTabStatus,setTopTabStatus] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [collapsedSections, setCollapsedSections] = useState({});

  return (
    <WorkflowContext.Provider value={{
    lastItemId, setLastItemId ,
    selectedList, setSelectedList,cusEquipmentPosition,
    setCustomerEquipmentPosition,
    workorderDetailsPosition,setWorkorderDetailsPosition,
    topTabStatus,setTopTabStatus,
    expandedSections, setExpandedSections,
    collapsedSections, setCollapsedSections
    }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflowContext = () => useContext(WorkflowContext);
