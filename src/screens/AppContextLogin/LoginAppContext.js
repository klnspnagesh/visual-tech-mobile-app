import React, {createContext, useContext, useReducer} from 'react';
import reducer from './Reducer';
import { useSubscribedPackagesStore } from '../../store/globalStore';
import { clearWoStatusSync } from '../../store/WoStatusSyncStore';

const AppContext = createContext();

export const initialState = {
  isInitialLogin: false,
};

const AppProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handleSetInitialLogin = (value) => {
    dispatch({ type: 'SET_INITIAL_LOGIN', payload: value });
  };


  const handleResetAppContext = () => {
    dispatch({
      type: 'RESET_APP_CONTEXT_STATE'
    });
    useSubscribedPackagesStore.getState().clearSubscribedPackages();
    // Work order ids are per environment: drop the red/green status sync icons.
    clearWoStatusSync();
  }

  return (
    <AppContext.Provider
      value={{
        ...state,
        handleSetInitialLogin,
        handleResetAppContext,
      }}>
      {children}
    </AppContext.Provider>
  );
};

const UseAppContext = () => {
  return useContext(AppContext);
};

export {UseAppContext, AppProvider};
