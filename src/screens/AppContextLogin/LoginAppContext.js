import React, {createContext, useContext, useEffect, useReducer} from 'react';
import reducer from './Reducer';
// import {hasUserSetPinCode} from '@haskkor/react-native-pincode';

const AppContext = createContext();

const initialState = {
  hasPin: false,
  logoutModalStatus: false,
  resetPin: false,
  usePasswordLogin: false,
  iconStatus: false,
};

const AppProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  // useEffect(() => {
  //   const SetPin = async () => {
  //     const hasPin = await hasUserSetPinCode();
  //     if (hasPin === true) {
  //       dispatch({type: 'HASPIN', payload: hasPin});
  //     }
  //   };
  //   SetPin();
  // }, []);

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
      }}>
      {children}
    </AppContext.Provider>
  );
};

const UseAppContext = () => {
  return useContext(AppContext);
};

export {UseAppContext, AppProvider};
