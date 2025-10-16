import React, {createContext, useContext, useReducer, useMemo, useRef} from 'react';
import {tabDataReducer, initialState} from './TabDataReducer';
import { type } from 'os';

const TabDataContext = createContext();

export const TabDataProvider = ({children}) => {
  const [state, dispatch] = useReducer(tabDataReducer, initialState);

  const setworkflows = workflows => {
    if (typeof workflows === 'function') {
      dispatch({
        type: 'SET_WORKFLOWS',
        payload: workflows(state.workflows),
      });
    } else {
      dispatch({type: 'SET_WORKFLOWS', payload: workflows});
    }
  };

  const setExpandedSteps = expandedSteps => {
    dispatch({type: 'SET_EXPANDED_STEPS', payload: expandedSteps});
  };

  const setExpandedLabel = expandedLabel => {
    dispatch({type: 'SET_EXPANDED_LABEL', payload: expandedLabel});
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
    if (typeof workOrderList === 'function') {
      dispatch({
        type: 'SET_WORK_ORDER_LIST',
        payload: workOrderList(state.workOrderList),
      });
    } else {
      dispatch({ type: 'SET_WORK_ORDER_LIST', payload: workOrderList });
    }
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
    if (typeof workodrDetailsTags === 'function') {
      dispatch({
        type: 'SET_WORKODR_TAGS',
        payload: workodrDetailsTags(state.workodrDetailsTags),
      });
    } else {
      dispatch({type: 'SET_WORKODR_TAGS', payload: workodrDetailsTags});
    }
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
  if (typeof contactDisplayObj === 'function') {
    dispatch({
      type: 'SET_CONTACT_DISPLAY_OBJ',
      payload: contactDisplayObj(state.contactDisplayObj),
    });
  } else {
    dispatch({
      type: 'SET_CONTACT_DISPLAY_OBJ',
      payload: contactDisplayObj,
    });
  }
};

  const setmemoryBoardNote = memoryBoardNote => {
    dispatch({type: 'SET_MEMORY_BOARD_NOTE', payload: memoryBoardNote});
  };
    const setShowHideFields = showHideFields => {
    dispatch({type: 'SET_SHOW_HIDE_FIELDS', payload: showHideFields});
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

  const modalCallbackRef = useRef(() => {});

  const handleRemovedWorkflowData = (data) => {
    const { proceedButtonCallbackHandler, ...rest } = data;

    if (typeof proceedButtonCallbackHandler === 'function') {
      modalCallbackRef.current = proceedButtonCallbackHandler;
    }

    dispatch({
      type: 'SET_REMOVED_MODAL_DATA',
      payload: rest,
    });
  };

  // 🔓 Expose a way to trigger the callback
  const runModalProceedCallback = () => {
    if (typeof modalCallbackRef.current === 'function') {
      modalCallbackRef.current();
    }
  };

    const seteqptWoAttachments = eqptWoAttachments => {
    if (typeof eqptWoAttachments === 'function') {
      dispatch({
        type: 'SET_EQUP_ATTACH',
        payload: eqptWoAttachments(state.eqptWoAttachments),
      });
    } else {
      dispatch({type: 'SET_EQUP_ATTACH', payload: eqptWoAttachments});
    }
  };

  const handleYesOrNoModalData = (data) => {
    dispatch({
      type: 'YES_OR_NO_MODAL_DATA',
      payload: data,
    });
  };

/////////////////////////////// WorkFlow Steps Modal Handlers Start////////////////////////////////
  const handleWorkFlowStepNoteModal = (data) => {
    dispatch({
      type: 'WORKFLOW_STEPS_NOTE_MODAL',
      payload: data,
    });
  };

  const handleWorkFlowStepAttachPickerModal = (data) => {
    dispatch({
      type: 'WORKFLOW_STEPS_ATTACH_PICKER_MODAL',
      payload: data,
    });
  };

/////////////////////////////// WorkFlow Steps Modal Handlers End////////////////////////////////


/////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////

  const handleWorkFlowChildrenNoteModal = (data) => {
    dispatch({
      type: 'WORKFLOW_CHILDREN_NOTE_MODAL',
      payload: data,
    });
  };
  
/////////////////////////////// WorkFlow Children Steps Modal Handlers End////////////////////////////////

    const eqptScanLoader = (value) => {
    dispatch({type: 'SET_FETCH_EQLOAD', payload: value});
  };

  const contextValue = useMemo(
    () => ({
      ...state,
      setworkflows,
      setExpandedSteps,
      setExpandedLabel,
      setServiceOrderNotes,
      setWoDetails,
      setWoData,
      setWoTechinicians,
      setWorkOrderList,
      setAdditionalFieldsRes,
      setcontactDisplayObj,
      setmemoryBoardNote,
      setShowHideFields,
      setwoScheduledDate,
      setworkodrDetailsTags,
      addTagToWorkodrDetailsTags,
      updateTagInWorkodrDetailsTags,
      setSelectedItem,
      saveFlagForTabRender,
      getFlagForTabRender,
      resetFlagForTabRender,
      seteqptWoAttachments,
      resetState, // Include the resetState function
      handleRemovedWorkflowData,
      handleYesOrNoModalData,
      runModalProceedCallback,

      /////////////////////////////// WorkFlow Steps Modal Handlers Start////////////////////////////////
      handleWorkFlowStepNoteModal,
      handleWorkFlowStepAttachPickerModal,
      /////////////////////////////// WorkFlow Steps Modal Handlers End////////////////////////////////

      /////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
      handleWorkFlowChildrenNoteModal,
      /////////////////////////////// WorkFlow Children Steps Modal Handlers End////////////////////////////////
      eqptScanLoader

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
