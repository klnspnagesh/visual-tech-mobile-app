import { initialState } from "./LoginAppContext";

const Reducer = (state,action) =>{
    switch (action.type){
       case 'HASPIN':
       return {
        ...state,
        hasPin:action.payload,
       };

       case 'CLEAR_PIN':
       return {
        ...state,
        hasPin:false,
       };

       case 'SET_PIN':
       return {
        ...state,
        hasPin:true,
       };

       case 'OPEN_LOGOUT_MODAL':
       return {
        ...state,
        logoutModalStatus:true,
       };

       case 'CLOSE_LOGOUT_MODAL':
       return {
        ...state,
        logoutModalStatus:false,
       };


       case 'SHOW_RESET_PIN':
       return {
        ...state,
        resetPin:true,
       };

       case 'HIDE_RESET_PIN':
       return {
        ...state,
        resetPin:false,
       };


       case 'USE_PASSWORD_LOGIN':
       return {
        ...state,
        usePasswordLogin:true,
       };

       case 'USE_PASSWORD_LOGIN_HIDE':
       return {
        ...state,
        usePasswordLogin:false,
       };

       case 'SHOW_ICON':
       return {
        ...state,
        iconStatus:true,
       };

       case 'HIDE_ICON':
        return {
         ...state,
         iconStatus:false,
        };

    case 'HANDLE_NAVIGATION_CONTAINER':
      return {
        ...state,
        isPinVerified: action.payload
      }

      case 'IS_FROM_PIN_MANAGER':
        return {
          ...state,
          isFromPinManager:action.payload
        }
        case 'TRAINING_ENABLED':
          return {...state, isenabledTraining: action.payload};

    case 'SET_USER_DETAILS':
       return {
        ...state, userDetails: action.payload
       };
    case 'SET_COMMUNICATION_TAB':
      return {
        ...state, isCommunicationTabEnable: action.payload
      }
    case 'SET_PARTS_TAB':
      return {
        ...state, isPartsEnable: action.payload
      }
    case 'SUBSCRIBED_PACKAGES':
      return {
        ...state, subscribedPackages: action.payload
      }
    case 'RESET_APP_CONTEXT_STATE':
      return initialState
        default:
            return state;
    }
};

export default Reducer;
