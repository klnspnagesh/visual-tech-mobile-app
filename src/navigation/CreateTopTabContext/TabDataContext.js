// import React, {createContext, useContext, useState} from 'react';

// const TabDataContext = createContext();

// export const TabDataProvider = ({children}) => {
//   const [workflows, setworkflows] = React.useState([]);
//   const [expandedLabel, setExpandedLabel] = React.useState([]);
//   const [loading, setLoading] = useState(false);
//   const [initialLoading, setInitialLoading] = useState(false);

//   const [serviceOrderNotes, setServiceOrderNotes] = React.useState([]);
//   const [woDetails, setWoDetails] = React.useState({});
//   const [WoData, setWoData] = useState(null);
//   const [WoTechinicians, setWoTechinicians] = React.useState([]);
//   const [workOrderList, setWorkOrderList] = React.useState([]);
//   const [additionalFieldsRes, setAdditionalFieldsRes] = React.useState([]);
//   const [contactDisplayObj, setcontactDisplayObj] = React.useState({});
//   const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);

//   const [fetchFlag, setFetchFlag] = useState(false);
//   const saveFlagForTabRender = value => setFetchFlag(value);
//   const getFlagForTabRender = () => fetchFlag;
//   const resetFlagForTabRender = () => setFetchFlag(false);

//   const [fetchOdrFlag, setFetchOdrFlag] = useState(false);
//   const saveFlagForOdrRender = value => setFetchOdrFlag(value);
//   const getFlagForOdrRender = () => fetchOdrFlag;
//   const resetFlagForOdrRender = () => setFetchFlag(false);

//   return (
//     <TabDataContext.Provider
//       value={{
//         workflows,
//         setworkflows,
//         expandedLabel,
//         setExpandedLabel,
//         serviceOrderNotes,
//         setServiceOrderNotes,
//         WoData,
//         setWoData,
//         memoryBoardNote,
//         setmemoryBoardNote,
//         loading,
//         setLoading,
//         initialLoading,
//         setInitialLoading,
//         WoTechinicians,
//         setWoTechinicians,
//         saveFlagForTabRender,
//         getFlagForTabRender,
//         resetFlagForTabRender,
//         woDetails,
//         setWoDetails,
//         workOrderList,
//         setWorkOrderList,
//         saveFlagForOdrRender,
//         getFlagForOdrRender,
//         resetFlagForOdrRender,
//         additionalFieldsRes,
//         setAdditionalFieldsRes,
//         contactDisplayObj,
//         setcontactDisplayObj,
//       }}>
//       {children}
//     </TabDataContext.Provider>
//   );
// };

// export const useTabData = () => useContext(TabDataContext);

import React, {createContext, useContext, useReducer, useMemo} from 'react';
import {tabDataReducer, initialState} from './TabDataReducer';

const TabDataContext = createContext();

export const TabDataProvider = ({children}) => {
  const [state, dispatch] = useReducer(tabDataReducer, initialState);

  const setworkflows = workflows => {
    dispatch({type: 'SET_WORKFLOWS', payload: workflows});
  };

  const setExpandedLabel = expandedLabel => {
    dispatch({type: 'SET_EXPANDED_LABEL', payload: expandedLabel});
  };

  const frwdworkflowfun = workflow => {
    const updatedWorkflows = state.workflows.map(item => {
      if (item.workflow_id === workflow.workflow_id) {
        return workflow;
      }
      return item;
    });
    dispatch({type: 'SET_WORKFLOWS', payload: updatedWorkflows});
  };
  const forciblyCompletesFun = key => {
    const updatedWorkflows = state.workflows.map(workflow => {
      if (workflow.work_order_workflow_id === key) {
        const updatedSteps = workflow.Workflows_steps.map(step => ({
          ...step,
          step_complete: 1,
        }));
        return {...workflow, Workflows_steps: updatedSteps};
      }
      return workflow;
    });
    dispatch({type: 'SET_WORKFLOWS', payload: updatedWorkflows});
  };

  const refreshnewEquipmentFun = equipment => {
    const updatedWorkflows = state.workflows.map(workflow => {
      const equipmentIndex = workflow.Equipments.findIndex(
        eq => eq.equipment_id === equipment?.data?.equipment_id,
      );
      if (equipmentIndex !== -1) {
        const updatedWorkflow = {
          ...workflow,
          Equipments: [
            ...workflow.Equipments.slice(0, equipmentIndex),
            equipment,
            ...workflow.Equipments.slice(equipmentIndex + 1),
          ],
        };
        return updatedWorkflow;
      }
      return workflow;
    });
    dispatch({type: 'SET_WORKFLOWS', payload: updatedWorkflows});
  };

  const handleNewTagPushFun = (tag, workorderworkflowId) => {
    const updatedWorkflows = state.workflows.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = [tag, ...workflow.tags];

        return {...workflow, tags: updatedTags};
      }
      return workflow;
    });

    dispatch({type: 'SET_WORKFLOWS', payload: updatedWorkflows});
  };
  const updateNotesByWkflwIdFun = (newNotes, workorderworkflowId) => {
    const updatedWorkflows = state.workflows.map(workflow =>
      workflow.work_order_workflow_id === workorderworkflowId
        ? {...workflow, workflow_note: newNotes}
        : workflow,
    );
    dispatch({type: 'SET_WORKFLOWS', payload: updatedWorkflows});
  };

  const tagUpdatedFun = value => {
    const tagId = value?.id ? value?.id : value?.tag_id;
    const updatedWorkflows = state.workflows.map(workflow => {
      const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
      return {...workflow, tags: updatedTags};
    });
    dispatch({type: 'SET_WORKFLOWS', payload: updatedWorkflows});
  };

  const setServiceOrderNotes = serviceOrderNotes => {
    if (typeof serviceOrderNotes === 'function') {
      dispatch({
        type: 'SET_SERVICE_ORDER_NOTES',
        payload: serviceOrderNotes(state.serviceOrderNotes),
      });
    } else {
      dispatch({type: 'SET_SERVICE_ORDER_NOTES', payload: serviceOrderNotes});
    }
  };

  const setWoDetails = woDetails => {
    dispatch({type: 'SET_WO_DETAILS', payload: woDetails});
  };

  const setWoData = WoData => {
    dispatch({type: 'SET_WO_DATA', payload: WoData});
  };

  const setWoTechinicians = WoTechinicians => {
    dispatch({type: 'SET_WO_TECHNICIANS', payload: WoTechinicians});
  };

  const setWorkOrderList = workOrderList => {
    dispatch({type: 'SET_WORK_ORDER_LIST', payload: workOrderList});
  };
  const setSelectedItem = selectedItem => {
    dispatch({type: 'SET_SELECTED_ITEM', payload: selectedItem});
  };

  const setAdditionalFieldsRes = additionalFieldsRes => {
    dispatch({type: 'SET_ADDITIONAL_FIELDS_RES', payload: additionalFieldsRes});
  };
  const setwoScheduledDate = woScheduledDate => {
    dispatch({type: 'SET_SCHEDULE_DATE', payload: woScheduledDate});
  };
  const setworkodrDetailsTags = workodrDetailsTags => {
    dispatch({type: 'SET_WORKODR_TAGS', payload: workodrDetailsTags});
  };

  const addTagToWorkodrDetailsTags = tag => {
    dispatch({
      type: 'SET_WORKODR_TAGS',
      payload: [...state.workodrDetailsTags, tag],
    });
  };
  const updateTagInWorkodrDetailsTags = value => {
    let tagId = value?.id ? value?.id : value?.tag_id;
    const updatedTags = state.workodrDetailsTags.filter(it => it.id !== tagId);
    dispatch({type: 'SET_WORKODR_TAGS', payload: updatedTags});
  };

  const setcontactDisplayObj = contactDisplayObj => {
    dispatch({type: 'SET_CONTACT_DISPLAY_OBJ', payload: contactDisplayObj});
  };

  const setmemoryBoardNote = memoryBoardNote => {
    dispatch({type: 'SET_MEMORY_BOARD_NOTE', payload: memoryBoardNote});
  };

  const setLoading = loading => {
    dispatch({type: 'SET_LOADING', payload: loading});
  };

  const setInitialLoading = initialLoading => {
    dispatch({type: 'SET_INITIAL_LOADING', payload: initialLoading});
  };

  const saveFlagForTabRender = value => {
    dispatch({type: 'SET_FETCH_FLAG', payload: value});
  };

  const getFlagForTabRender = () => state.fetchFlag;

  const resetFlagForTabRender = () => {
    dispatch({type: 'SET_FETCH_FLAG', payload: false});
  };
  const resetState = () => {
    dispatch({type: 'RESET_STATE'});
  };
  const onDeleteNote = deletedNoteId => {
    const updatedNotes = state.serviceOrderNotes.filter(
      note => note.note_id !== deletedNoteId,
    );
    dispatch({type: 'SET_SERVICE_ORDER_NOTES', payload: updatedNotes});
  };

  const contextValue = useMemo(
    () => ({
      ...state,
      setworkflows,
      setExpandedLabel,
      setServiceOrderNotes,
      frwdworkflowfun,
      forciblyCompletesFun,
      refreshnewEquipmentFun,
      updateNotesByWkflwIdFun,
      handleNewTagPushFun,
      tagUpdatedFun,
      setWoDetails,
      setWoData,
      setWoTechinicians,
      setWorkOrderList,
      setAdditionalFieldsRes,
      setcontactDisplayObj,
      setmemoryBoardNote,
      setwoScheduledDate,
      setworkodrDetailsTags,
      onDeleteNote,
      addTagToWorkodrDetailsTags,
      updateTagInWorkodrDetailsTags,
      setSelectedItem,
      setLoading,
      setInitialLoading,
      saveFlagForTabRender,
      getFlagForTabRender,
      resetFlagForTabRender,
      resetState, // Include the resetState function
    }),
    [state],
  );

  return (
    <TabDataContext.Provider value={contextValue}>
      {children}
    </TabDataContext.Provider>
  );
};

export const useTabData = () => useContext(TabDataContext);
