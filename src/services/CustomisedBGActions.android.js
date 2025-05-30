import BackgroundFetch from "react-native-background-fetch";
import { uploadTransactions } from "./TransactionUploader";
import { Flags } from "../utils/Values";

export const CustomisedBGActions = (event) => {
    
    const eventHandler = async (taskId) => {
      
    try {
      
      switch (taskId) {
        case 'upload_transactions':
          if (Flags.isUploadTransactionsRunning) {
              console.log('Upload task already running');
              break;
            }
          Flags.isUploadTransactionsRunning = true;
          await uploadTransactions();
          break;

        case 'on_login_success':
          if (Flags.isLoginSuccessRunning) {
            console.log('Login success task is already running.');
            return;
          }
          Flags.isLoginSuccessRunning = true;
          await event();
          break;

        default:
          console.log(`Unknown task: ${taskId}`);
      }
    } catch (err) {
        console.error(`Catch [BackgroundFetch] Error in ${taskId}`, err);
    } finally {
          Flags.isUploadTransactionsRunning = false;
        Flags.isLoginSuccessRunning = false;
        BackgroundFetch.finish(taskId);
      }
    };

    const timeoutHandler = async (taskId) => {
      console.log(`${taskId} timed out`);
      BackgroundFetch.finish(taskId);
    };

    BackgroundFetch.configure(
      {
        stopOnTerminate: false,
        enableHeadless: true,
        requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
        forceAlarmManager:true,
        
      },
      eventHandler,
      timeoutHandler
    );

    // Get current status
}

// Schedule Tasks

export const scheduleUploadTransactions = async () => {
  await BackgroundFetch.scheduleTask({
    taskId: 'upload_transactions',
    delay: 120000,
    stopOnTerminate: false,
    enableHeadless: true,
    requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
    periodic: true,
    forceAlarmManager: true,
    
  });
};

export const scheduleLoginSuccess = async () => {
  
  await BackgroundFetch.scheduleTask({
    taskId: 'on_login_success',
    delay: 1000,
    stopOnTerminate: false,
    enableHeadless: true,
    requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
    forceAlarmManager: true,
  });
};

export const stopBackgroundTasks = async () => {
  try {
    // Stop all scheduled background tasks
    await BackgroundFetch.stop();
    console.log('All background tasks stopped successfully.');
  } catch (error) {
    console.error('Failed to stop background tasks:', error);
  }
};


