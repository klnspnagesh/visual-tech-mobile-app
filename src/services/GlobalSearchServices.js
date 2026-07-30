import Environment from "../config/Environment";
import { getToken } from "../store/globalStore";
import { ACCEPT, APIMETHODS, CONTENT_TYPE } from "../utils/constants";

export const GlobalSearchAsync = async inpObj => {
  try {
    const response = await fetch(
      Environment.middleWareUrl + '/Maintenance/GlobalSearch',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(inpObj),
      },
    );

    const rawText = await response?.text();

    if (!rawText || !rawText.trim()) {
      if (response.ok) {
        return { success: true };
      }
      return {
        success: false,
        message: 'Empty response from server',
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      console.error('[GlobalSearch] Invalid JSON:', rawText);
      return {
        success: false,
        message: 'Invalid server response',
      };
    }
    return parsed;

  } catch (error) {
    console.error('[GlobalSearch] Network or unexpected error:', error);
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};

export const saveSearchHistoryAsync = async historyArray => {
  console.log('[SearchHistory] Saving history:', JSON.stringify(historyArray));
  try {
    const response = await fetch(
      `${Environment.middleWareUrl}/user/settings/add/update`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(historyArray),
      },
    );
    const rawText = await response?.text();
    console.log(rawText,'akshdkjash')
    if (!rawText || !rawText.trim()) return {success: response.ok};
    return JSON.parse(rawText);
  } catch (error) {
    console.error('[SearchHistory] Failed to save:', error);
    return {success: false};
  }
};
