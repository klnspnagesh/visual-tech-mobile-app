import React, { createContext, useContext, useState, useRef } from 'react';

const WorkflowContext = createContext();

export const WorkflowProvider = ({ children }) => {
  const [lastItemId, setLastItemId] = useState([]);
  const [selectedList, setSelectedList] = useState([]);
  const [cusEquipmentPosition,setCustomerEquipmentPosition] = useState([]);
  const [workorderDetailsPosition,setWorkorderDetailsPosition] = useState([]);
  const [topTabStatus,setTopTabStatus] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [collapsedSections, setCollapsedSections] = useState({});
  const [scrollVertical,handleScrollVerticalPostion] = useState(0);
  const sectionListRef = useRef(null);
  // Holds the native view ref of whichever NumericTypeComponent step is currently focused
  const focusedStepViewRef = useRef(null);
  // Holds the step id of whichever general text input is currently focused
  const focusedInputStepId = useRef(null);

  return (
    <WorkflowContext.Provider value={{
    lastItemId, setLastItemId ,
    selectedList, setSelectedList,cusEquipmentPosition,
    setCustomerEquipmentPosition,
    workorderDetailsPosition,setWorkorderDetailsPosition,
    topTabStatus,setTopTabStatus,
    expandedSections, setExpandedSections,
    collapsedSections, setCollapsedSections,
    handleScrollVerticalPostion,
    scrollVertical,
    sectionListRef,
    focusedStepViewRef,
    focusedInputStepId,
    }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflowContext = () => useContext(WorkflowContext);
