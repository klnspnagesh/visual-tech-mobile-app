import { initialState } from "./LoginAppContext";

const Reducer = (state,action) =>{
    switch (action.type){


        case 'SET_INITIAL_LOGIN':
      return { ...state, isInitialLogin: action.payload };

    case 'RESET_APP_CONTEXT_STATE':
      return initialState
        default:
            return state;
    }
};

export default Reducer;
