import React, {createContext, useContext, useReducer} from 'react';
import reducer from './Reducer';
import { useSubscribedPackagesStore } from '../../store/globalStore';

const AppContext = createContext();

export const initialState = {
  isInitialLogin: false,
};

const AppProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const subscribedPackages = useSubscribedPackagesStore(s => s.subscribedPackages);

  const handleSetInitialLogin = (value) => {
    dispatch({ type: 'SET_INITIAL_LOGIN', payload: value });
  };


  const handleResetAppContext = () => {
    dispatch({
      type: 'RESET_APP_CONTEXT_STATE'
    });
    useSubscribedPackagesStore.getState().clearSubscribedPackages();
  }
  const handleSubscribedPackages = (data) => {
    useSubscribedPackagesStore.getState().setSubscribedPackages(data);
  }

  return (
    <AppContext.Provider
      value={{
        ...state,
        subscribedPackages,
        handleSetInitialLogin,
        handleResetAppContext,
        handleSubscribedPackages
      }}>
      {children}
    </AppContext.Provider>
  );
};

const UseAppContext = () => {
  return useContext(AppContext);
};

export {UseAppContext, AppProvider};
