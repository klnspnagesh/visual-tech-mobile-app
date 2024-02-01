import React,{createContext,useContext,useEffect,useReducer} from 'react'
import reducer from './Reducer';
import  { hasUserSetPinCode,deleteUserPinCode,resetPinCodeInternalStates} from '@haskkor/react-native-pincode';

const AppContext = createContext()

const initialState = {
  hasPin:false,
  logoutModalStatus:false
}

const AppProvider = ({children}) =>{
    const [state,dispatch] = useReducer(reducer,initialState)

useEffect(()=>{
    const SetPin = async () => {
        const hasPin = await hasUserSetPinCode();
        if (hasPin === true) {
          dispatch({type:'HASPIN',payload:hasPin})
      };
    }
    SetPin()
},[])  

const handleClearPassword = () =>{
    dispatch({type:'CLEAR_PIN',hasPin:false})
}


const handleSetPassword = () =>{
    dispatch({type:'SET_PIN',hasPin:true})
}

const handleOpenLogoutModal = () =>{
    dispatch({type:'OPEN_LOGOUT_MODAL'})
}

const handleCloseLogoutModal = () =>{
    dispatch({type:'CLOSE_LOGOUT_MODAL'})
}

   return <AppContext.Provider value={{...state,handleClearPassword,handleSetPassword,handleOpenLogoutModal,handleCloseLogoutModal}}>
    {children}
    </AppContext.Provider>
}

const UseAppContext = () =>{
    return useContext(AppContext)
}

export {UseAppContext,AppProvider}