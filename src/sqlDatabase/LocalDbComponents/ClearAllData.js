import AsyncStorage from "@react-native-async-storage/async-storage";
import db from "../SqliteMainDb";
import { removeAuthToken, removeFeatureFlags, removePassCodePin } from "../../screens/login/pinStore";

const allTables = [
    'work_order',
    'note',
    'tag',
    'attachment',
    'attachment_link',
    'work_order_workflow',
    'work_order_workflow_step',
    'work_Flows',
    'workflow_step_choice',
    'work_order_equipment',
    'contact',
    'recent_view',
    'customer',
    'user',
    'technician',
    'equipment',
    'sponsor',
    'sponsor_maintenance',
    'Transactions',
    'equipment_type',
    'manufacturer',
    'workflow_step',
    'uuid',
    'assignment',
    'status',
    'call_type',
    'work_order_type',
    'master_form',
    'browse',
    'division',
    'timesheet',
    'activity_line',
    'master_field',
    'reason',
    'country',
    'state',
    'city',
    'tag_maintenance',
    'workflow_folder',
    'task',
    'task_lookup',
  ];

export const clearAllTableData = async () => {
    try {
      await db.transaction(async tx => {
        const deletes = allTables.map(table =>
          tx.executeSql(`DELETE FROM ${table}`),
        );
        await Promise.all(deletes);
        //as transaction_id is auto incremented i want to remove the previous data
        await tx.executeSql(`DELETE FROM sqlite_sequence WHERE name = 'Transactions'`);
      });
    } catch (err) { }
  };


export const clearAsyncStorageExceptMode = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const keysToRemove = keys.filter(key => key !== 'APP_MODE');
    await AsyncStorage.multiRemove(keysToRemove);
    removePassCodePin();
    removeFeatureFlags()
    removeAuthToken()
  } catch (err) {
    console.error('Error clearing AsyncStorage:', err);
  }
};