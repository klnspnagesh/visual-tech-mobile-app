import Environment from '../config/Environment';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  TOKEN,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {getUserFromStorageAsync} from './LocalStorage';

export const getPreferenceAync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/GetDivisionPreferences`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error('Failed to fetch contacts');
    }

    const resJson = await response.json();
    console.log(resJson, 'linetest>>>>>>>>>');
    return resJson;
  } catch (error) {
    throw error;
  }
};
