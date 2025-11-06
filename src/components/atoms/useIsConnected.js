import React, { createContext, useState, useEffect, useContext } from 'react';
import NetInfo from '@react-native-community/netinfo';

const NetworkContext = createContext(false);

export const NetworkProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const fetchInitial = async () => {
      const state = await NetInfo.fetch();
      setIsConnected(!!state.isConnected && !!state.isInternetReachable);
    };
    fetchInitial();

    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(!!state.isConnected && !!state.isInternetReachable);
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
