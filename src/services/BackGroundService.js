import BackgroundFetch from 'react-native-background-fetch';
import { uploadTransactions } from './TransactionUploader';


export const configureBackgroundFetch = async () => {
  try {
    // Configure background fetch
    BackgroundFetch.configure({
      minimumFetchInterval: 15, // minimum interval in minutes (iOS will default to 15 minutes if this is less)
      stopOnTerminate: false,   // Android only: stop background-fetch from being terminated on app killed
      startOnBoot: true,        // Android only: start background-fetch on device boot
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY, // Default
    }, async (taskId) => {
      console.log('[BackgroundFetch] Received background fetch task:', taskId);
      // Perform API call here
      await uploadTransactions();
      // Must call BackgroundFetch.finish(taskId) to signal completion of the background task
      BackgroundFetch.finish(taskId);
    }, (error) => {
      console.error('[BackgroundFetch] configure error:', error);
    });

    // Start background fetch
    BackgroundFetch.start();
  } catch (error) {
    console.error('Error configuring background fetch:', error);
  }
};


