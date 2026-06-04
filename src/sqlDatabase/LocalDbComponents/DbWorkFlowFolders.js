import { Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { getWorkFlowFoldersAsync } from '../../services/WorkflowFolderServices';
import db from '../SqliteMainDb';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';



export const insertWorkFlowFolders = async () => {
    Alert.alert(
      'Syncing Workflow Folders',
      'Fetching latest workflow folders from server and updating local database.'
    );
  try {
    const { isConnected } = await NetInfo.fetch();

    if (!isConnected) {
      Alert.alert(
        'No Internet',
        'You are currently offline. Please check your connection and try again.'
      );
      return;
    }

    const workflowFolders = await getWorkFlowFoldersAsync();

    if (!workflowFolders) return;
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const complete_folder_text = JSON.stringify(workflowFolders);

      db.transaction(tx => {
          tx.executeSql(
              'INSERT OR REPLACE INTO workflow_folder (sponsor_id, workflow_folder_data) VALUES (?, ?)',
              [sponsor_id, complete_folder_text],
              () => console.log('Workflow folders inserted/replaced successfully'),
              (_, error) => {
                  console.warn('Error inserting workflow folders:', error);
                  return true;
              }
          );
      });
  } catch (error) {
    console.error('insertWorkFlowFolders Error:', error);
  }
};

export const getWorkflowFolderData = async () => {
 const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT workflow_folder_data FROM workflow_folder WHERE sponsor_id = ?',
        [sponsor_id],
        (_, results) => {
          if (results.rows.length > 0) {
            const data = results.rows.item(0).workflow_folder_data;
            resolve(JSON.parse(data));
          } else {
            resolve(null);
          }
        },
        (_, error) => {
          console.warn('Error fetching workflow folder data:', error);
          reject(error);
          return true;
        }
      );
    });
  });
};



