import React, {createContext, useContext, useReducer} from 'react';
import reducer from './Reducer';

const AppContext = createContext();

export const initialState = {
  isInitialLogin: false,
  subscribedPackages:{},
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
  }
  const handleSubscribedPackages = (data) => {
    dispatch({
      type: 'SUBSCRIBED_PACKAGES',
      payload: data
    });
  }

  return (
    <AppContext.Provider
      value={{
        ...state,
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
