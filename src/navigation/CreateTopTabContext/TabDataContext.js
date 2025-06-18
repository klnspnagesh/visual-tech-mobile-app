import React, {createContext, useContext, useReducer, useMemo} from 'react';
import {tabDataReducer, initialState} from './TabDataReducer';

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
    dispatch({type: 'SET_CONTACT_DISPLAY_OBJ', payload: contactDisplayObj});
  };

  const setmemoryBoardNote = memoryBoardNote => {
    dispatch({type: 'SET_MEMORY_BOARD_NOTE', payload: memoryBoardNote});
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

  const handleScrollVerticalPostion = (position) => {
    dispatch({type:"SET_SCROLL_POSITION", payload: position})
  }
  const handleSectionIndex = (idx) => {
    dispatch({type:"SET_SECTION_INDEX", payload: idx})
  }

  const handleItemIndex = (idx) => {
    dispatch({type:"SET_ITEM_INDEX", payload: idx})
  }
  const setLastExpandedSectionIndex = (idx) => {
    dispatch({type: "SET_LAST_EXPANDED_SECTION_INDEX", payload: idx})
  }
  const setLastExpandedItemIndex = (idx) => {
    dispatch({type: "SET_LAST_EXPANDED_ITEM_INDEX", payload: idx})
  }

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
      setwoScheduledDate,
      setworkodrDetailsTags,
      addTagToWorkodrDetailsTags,
      updateTagInWorkodrDetailsTags,
      setSelectedItem,
      saveFlagForTabRender,
      getFlagForTabRender,
      resetFlagForTabRender,
      resetState, // Include the resetState function
      handleScrollVerticalPostion,
      handleSectionIndex,
      handleItemIndex,
      setLastExpandedSectionIndex,
      setLastExpandedItemIndex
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
