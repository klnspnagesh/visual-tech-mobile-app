import BackgroundFetch from 'react-native-background-fetch';
import { uploadTransactions } from './TransactionUploader';
import { Flags } from '../utils/Values';

export const CustomisedBGActions = (event) => {

  const eventHandler = async (taskId) => {
    try {
      switch (taskId) {
        case 'upload_transactions':
          if (Flags.isUploadTransactionsRunning) {
            console.log('Upload already running, skipping...');
            BackgroundFetch.finish(taskId); // finish immediately
            return;
          }
          Flags.isUploadTransactionsRunning = true;
          await uploadTransactions();
          break;

        case 'on_login_success':
          if (Flags.isLoginSuccessRunning) {
            console.log('Login success already running, skipping...');
            BackgroundFetch.finish(taskId); // finish immediately
            return;
          }
          Flags.isLoginSuccessRunning = true;
          if (event) await event(); // call login handler
          break;

        default:
          console.log(`Unknown task: ${taskId}`);
      }
    } catch (err) {
      console.error(`[BackgroundFetch] Error in ${taskId}`, err);
    } finally {
      // 🔹 Only reset flags if task finished successfully
      if (taskId === 'upload_transactions') Flags.isUploadTransactionsRunning = false;
      if (taskId === 'on_login_success') Flags.isLoginSuccessRunning = false;

      // 🔹 Finish background fetch for this task
      BackgroundFetch.finish(taskId);
    }
  };

  const timeoutHandler = async (taskId) => {
    console.log(`[BackgroundFetch] Timeout for task: ${taskId}`);
    if (taskId === 'upload_transactions') Flags.isUploadTransactionsRunning = false;
    if (taskId === 'on_login_success') Flags.isLoginSuccessRunning = false;
    BackgroundFetch.finish(taskId);
  };

  BackgroundFetch.configure(
    {
      stopOnTerminate: false,
      enableHeadless: true,
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
      forceAlarmManager: true,
      minimumFetchInterval: 15, // Android only
    },
    eventHandler,
    timeoutHandler
  );
};

export const stopBackgroundTasks = async () => {
  try {
    // Stops all background tasks scheduled with BackgroundFetch
    await BackgroundFetch.stop();
    console.log('All background tasks stopped.');
  } catch (error) {
    console.error('Failed to stop background tasks:', error);
  }
};