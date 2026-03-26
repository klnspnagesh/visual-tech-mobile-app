import Environment from '../config/Environment';
import { getToken } from '../store/globalStore';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  TOKEN,
} from '../utils/constants';
import Strings from '../utils/Strings';

export const getPreferenceAync = async () => {
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/GetDivisionPreferences`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );
    if (!response.ok) {
      throw new Error('Failed to fetch contacts');
    }

    const resJson = await response.json();
    return resJson;
  } catch (error) {
    throw error;
  }
};
