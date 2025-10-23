import {useState, useEffect} from 'react';
import NetInfo from '@react-native-community/netinfo';

const useIsConnected = () => {
  const [isConnected, setIsConnected] = useState(false);

  // NetInfo to monitor network changes...
useEffect(() => {
  const fetchInitialState = async () => {
    const state = await NetInfo.fetch();
    setIsConnected(state.isConnected);
  };

  fetchInitialState();

  const unsubscribeNetInfo = NetInfo.addEventListener(state => {
    setIsConnected(state.isConnected);
  });

  return () => unsubscribeNetInfo();
}, []);


  return isConnected;
};

export default useIsConnected;
