import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { uploadTransactions } from '../../services/TransactionUploader';

const NetworkContext = createContext(false);

export const NetworkProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const prevConnected = useRef(false);

  useEffect(() => {
    const fetchInitial = async () => {
      const state = await NetInfo.fetch();
      const connected = !!state.isConnected && !!state.isInternetReachable;
      prevConnected.current = connected;
      setIsConnected(connected);
    };
    fetchInitial();

    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = !!state.isConnected && !!state.isInternetReachable;
      if (connected && !prevConnected.current) {
        // processUploadQueue().catch(() => {});
      }
      prevConnected.current = connected;
      setIsConnected(connected);
    });

    return unsubscribe;
  }, []);

  return (
    <NetworkContext.Provider value={isConnected}>
      {children}
    </NetworkContext.Provider>
  );
};

const useIsConnected = () => useContext(NetworkContext);
export default useIsConnected
