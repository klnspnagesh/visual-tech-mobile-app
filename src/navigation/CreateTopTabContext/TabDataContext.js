import React, {createContext, useContext, useMemo, useReducer} from 'react';
import {tabDataReducer, initialState} from './TabDataReducer';

const TabDataContext = createContext();

export const TabDataProvider = ({children}) => {
  const [state, dispatch] = useReducer(tabDataReducer, initialState);

  const setWorkorderAttachments = attachments => {
    dispatch({type: 'SET_WORKORDER_ATTACHMENTS', payload: attachments});
  }
  const eqptScanLoader = (value) => {
    dispatch({type: 'SET_FETCH_EQLOAD', payload: value});
  };

const contextValue = useMemo(() => ({
      ...state,
      setWorkorderAttachments,
      eqptScanLoader,
// eslint-disable-next-line react-hooks/exhaustive-deps
}), [state]);
  return (
    <TabDataContext.Provider value={contextValue}>
      {children}
    </TabDataContext.Provider>
  );
};

export const useTabData = () => useContext(TabDataContext);
