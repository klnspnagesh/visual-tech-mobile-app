import React, {createContext, useContext, useReducer} from 'react';
import reducer from './Reducer';

const AppContext = createContext();

export const initialState = {
  hasPin: false,
  logoutModalStatus: false,
  resetPin: false,
  usePasswordLogin: false,
  iconStatus: false,
  isPinVerified:false,
  isFromPinManager:false,
  isInitialLogin: false,
  isenabledTraining: false,
  userDetails:{},
  isCommunicationTabEnable:false,
  isPartsEnable:false,
  subscribedPackages:{},
};

const AppProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);


  const handleClearPassword = () => {
    dispatch({type: 'CLEAR_PIN', hasPin: false});
  };

  const handleSetPassword = () => {
    dispatch({type: 'SET_PIN', hasPin: true});
  };

  const handleOpenLogoutModal = () => {
    dispatch({type: 'OPEN_LOGOUT_MODAL'});
  };

  const handleCloseLogoutModal = () => {
    dispatch({type: 'CLOSE_LOGOUT_MODAL'});
  };

  const handleShowResetPin = () => {
    dispatch({type: 'SHOW_RESET_PIN'});
  };

  const handleHideResetPin = () => {
    dispatch({type: 'HIDE_RESET_PIN'});
  };

  const handleUsePasswordLogin = () => {
    dispatch({type: 'USE_PASSWORD_LOGIN'});
  };

  const handleUsePasswordLoginHide = () => {
    dispatch({type: 'USE_PASSWORD_LOGIN_HIDE'});
  };

  const handleIconStatusShow = () => {
    dispatch({type: 'SHOW_ICON'});
  };

  const handleIconStatusHide = () => {
    dispatch({type: 'HIDE_ICON'});
  };

  const handlePinVerification = (value) => {
    dispatch({
      type: "HANDLE_NAVIGATION_CONTAINER",
      payload:value
    })
  }
  const handleSetInitialLogin = (value) => {
    dispatch({ type: 'SET_INITIAL_LOGIN', payload: value });
  };
  const handleIsFromPinManager = (value) => {
    dispatch({
      type: "IS_FROM_PIN_MANAGER",
      payload:value
    })
  };
    const handleEnabledTraining = (value) => {
    dispatch({type: 'TRAINING_ENABLED',
         payload:value
    });
  };

  const setUserDetails = (value) => {
    dispatch({type: 'SET_USER_DETAILS',
         payload:value
    });
  };
  const handleCommunicationTab = (isVisible) => {
    dispatch({type: 'SET_COMMUNICATION_TAB',
            payload:isVisible
        });
  }
  const handlePartsTab = (isVisible) => {
    dispatch({type: 'SET_PARTS_TAB',
            payload:isVisible
        });
  }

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
        handleClearPassword,
        handleSetPassword,
        handleOpenLogoutModal,
        handleCloseLogoutModal,
        handleShowResetPin,
        handleHideResetPin,
        handleUsePasswordLogin,
        handleUsePasswordLoginHide,
        handleIconStatusShow,
        handleIconStatusHide,
        handlePinVerification,
        handleIsFromPinManager,
        handleSetInitialLogin,
        handleEnabledTraining,
        setUserDetails,
        handleCommunicationTab,
        handlePartsTab,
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
