import { StyleSheet, Text, View } from 'react-native';
import React, { useState , useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';

const useIsConnected = () => {
    const [isConnected,setIsConnected] = useState(false);

    // NetInfo to monitor network changes...
  useEffect(() => {
    // Subscribe to network state changes
    const unsubscribeNetInfo = NetInfo.addEventListener(async state => {
      setIsConnected(state.isConnected);
    });

    return () => unsubscribeNetInfo(); // Clean up on unmount
  }, []); // Removed isConnected from the dependency array

  return isConnected;
};

export default useIsConnected;

