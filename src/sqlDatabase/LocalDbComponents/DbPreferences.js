import db from '../SqliteMainDb';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getPreferenceAync} from '../../services/PreferenceService';

export const downloadPreferences = async () => {
  try {
    const allPreferences = await getPreferenceAync();
    await insertOrReplaceBulkObjects(allPreferences?.data);
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};
