import BackgroundFetch from 'react-native-background-fetch';
import {uploadTransactions} from './TransactionUploader';
import { SocketChangesFunction, SocketDataDeleteFunction } from '../components/SocketChanges';
import { io } from 'socket.io-client';
import { getUserFromStorageAsync } from './LocalStorage';
import { BottomTabValues } from '../utils/constants';

export const configureBackgroundFetch = async () => {
  try {

      const fetchToken = async () => {
        try {
          const token = await getUserFromStorageAsync(BottomTabValues.DeviceId);
          return token;
        } catch (error) {
          console.error('Error fetching token:', error);
          return null;
        }
      };
    
      let socket = null; // Declare socket globally
    
      const initializeSocket = async () => {
        console.log("configureBackgroundFetch -> initializeSocket")
        const token = await fetchToken();
        if (!token) return; // Exit if token retrieval fails
    
        socket = io('https://vtapi-dev.azurewebsites.net'); // Replace with your backend server URL
    
        socket.on('connect', () => {});
    
        // Join the device-specific room on connection
        socket.emit('join', `device-${token}`);
    
        // Listen for the workOrderUpdate event specific to this device
        socket.on('updateEvent', async data => {
          if (data?.operation === 'DELETE') {
            await SocketDataDeleteFunction(data);
          } else {
            await SocketChangesFunction(data);
          }
        });
      };

    // Configure background fetch
    BackgroundFetch.configure(
      {
        minimumFetchInterval: 15, // minimum interval in minutes (iOS will default to 15 minutes if this is less)
        stopOnTerminate: false, // Android only: stop background-fetch from being terminated on app killed
        startOnBoot: true, // Android only: start background-fetch on device boot
        requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY, // Default
      },
      async taskId => {
        // Perform API call here
        await uploadTransactions();
        await initializeSocket();
        console.log('[BackgroundFetch] Task:', taskId);
        // Must call BackgroundFetch.finish(taskId) to signal completion of the background task
        BackgroundFetch.finish(taskId);
      },
      error => {
        console.error('[BackgroundFetch] configure error:', error);
      },
    );

    // Start background fetch
    BackgroundFetch.start();
  } catch (error) {
    console.error('Error configuring background fetch:', error);
  }
};
