import React, {
  createContext,
  useReducer,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import {BottomTabValues} from '../../utils/constants';
import Environment from '../../config/Environment';
import {
  SocketChangesFunction,
  SocketDataDeleteFunction,
} from '../../components/SocketChanges';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {io} from 'socket.io-client';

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
      // Avoid unnecessary updates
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
  const socketRef = useRef(null);
  const [socketToken, setSocketToken] = useState(null);

  const fetchToken = useCallback(async () => {
    if (socketToken) return socketToken; // Use cached token
    try {
      const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
      setSocketToken(token);
      return token;
    } catch (error) {
      console.error('Error fetching token:', error);
      return null;
    }
  }, [socketToken]);

  const initializeSocket = useCallback(async () => {
    if (socketRef.current && socketRef.current.connected) return; // Prevent multiple connections

    const token = await fetchToken();
    if (!token) return;

    socketRef.current = io(Environment.DEV_NINEPACK_URL);

    socketRef.current.on('connect', () => {
      console.log('Socket connected');
    });

    socketRef.current.emit('join', `device-${token}`);

    socketRef.current.on('updateEvent', async data => {
      if (data?.operation === 'DELETE') {
        dispatch({
          type: ActionTypes.SET_SOCKET_FLAG,
          payload: {flag: true, data: data},
        });
        await SocketDataDeleteFunction(data);
      } else {
        await SocketChangesFunction(data);
        dispatch({
          type: ActionTypes.SET_SOCKET_FLAG,
          payload: {flag: true, data: data},
        });
      }
    });

    socketRef.current.on('disconnect', () => {
      console.log('Socket disconnected');
    });
  }, [fetchToken]);

  const deleteSocketConnection = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.off('updateEvent');
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  const handleNetworkChange = useCallback(
    state => {
      if (state.isConnected) {
        if (!socketRef.current || !socketRef.current.connected) {
          initializeSocket();
        }
      } else {
        if (socketRef.current && socketRef.current.connected) {
          socketRef.current.disconnect();
        }
      }
    },
    [initializeSocket],
  );

  useEffect(() => {
    initializeSocket();
    const unsubscribe = NetInfo.addEventListener(handleNetworkChange);

    return () => {
      unsubscribe();
      deleteSocketConnection();
    };
  }, [initializeSocket, handleNetworkChange, deleteSocketConnection]);

  const saveFlagForSocketRender = useCallback(value => {
    dispatch({type: ActionTypes.SET_SOCKET_FLAG, payload: value});
  }, []);

  const resetFlagForSocketRender = useCallback(() => {
    dispatch({type: ActionTypes.RESET_SOCKET_FLAG});
  }, []);

  const getFlagForSocketRender = useCallback(
    () => ({
      fetchFlag: state.fetchFlag,
      workOrderData: state.workOrderData,
    }),
    [state.fetchFlag, state.workOrderData],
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
