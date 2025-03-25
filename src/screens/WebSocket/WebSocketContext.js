import React, {
  createContext,
  useReducer,
  useContext,
  useCallback,
  useMemo,
} from 'react';

const initialState = {
  fetchFlag: false,
  workOrderData: null, // Store relevant data that triggers the refresh
};

// Action Types
const ActionTypes = {
  SET_SOCKET_FLAG: 'SET_SOCKET_FLAG',
  RESET_SOCKET_FLAG: 'RESET_SOCKET_FLAG',
};

// Reducer
const reducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.SET_SOCKET_FLAG:
      // Avoid unnecessary updates if the state is the same
      if (
        state.fetchFlag === action.payload.flag &&
        state.workOrderData === action.payload.data
      ) {
        return state;
      }
      return {
        ...state,
        fetchFlag: action.payload.flag,
        workOrderData: action.payload.data,
      };
    case ActionTypes.RESET_SOCKET_FLAG:
      return {...state, fetchFlag: false, workOrderData: null};
    default:
      return state;
  }
};

// Create Context
const WebSocketContext = createContext();

// Provider Component
export const WebSocketProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const saveFlagForSocketRender = useCallback(value => {
    dispatch({type: ActionTypes.SET_SOCKET_FLAG, payload: value});
  }, []);

  const resetFlagForSocketRender = useCallback(() => {
    dispatch({type: ActionTypes.RESET_SOCKET_FLAG});
  }, []);

  const getFlagForSocketRender = useCallback(
    () => ({
      fetchFlag: state?.fetchFlag,
      workOrderData: state?.workOrderData,
    }),
    [state?.fetchFlag, state?.workOrderData],
  );

  const value = useMemo(
    () => ({
      saveFlagForSocketRender,
      resetFlagForSocketRender,
      getFlagForSocketRender,
    }),
    [saveFlagForSocketRender, resetFlagForSocketRender, getFlagForSocketRender],
  );

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};

// Hook to Consume Context
export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};
