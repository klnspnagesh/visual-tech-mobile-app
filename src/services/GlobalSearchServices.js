import Environment from "../config/Environment";
import { getToken } from "../store/globalStore";
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from "../utils/constants";

export const GlobalSearchAsync = async inpObj => {
  console.log('GlobalSearchAsync inpObj:', JSON.stringify(inpObj));
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/GlobalSearch`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          SearchTerm: inpObj.SearchTerm,
          Type: inpObj.Type ?? '',
          SponsorId: inpObj.SponsorId ?? '',
          PageNo: inpObj.PageNo || 1,
          PageCount: inpObj?.PageCount || 5,
          TagTerm: inpObj.TagTerm ?? '',
          FromDate: inpObj.FromDate ?? '',
          ToDate: inpObj.ToDate ?? '',
          Dates: inpObj.Dates ?? [],
        }),
      },
    );

    if (!response.ok) {
        return { success: false };
      }
    const resJson = await response?.json();
    console.log('GlobalSearchAsync resJson:', resJson);
    return resJson;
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

export const processTechData = async inpObj => {
  console.log('uhfugbeufgbchegbfc', JSON.stringify(inpObj));
  try {
    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/ProcessTechData`,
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
    console.log(rawText,'akshdkjash')
    if (!rawText || !rawText.trim()) return {success: response.ok};
    return JSON.parse(rawText);
  } catch (error) {
    console.error('[SearchHistory] Failed to save:', error);
    return {success: false};
  }
};

export const postEquipmentGlobalSearch = async (interface_number) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/CommonData/ProcessEquipmentofCustomer?interfaceNumber=${interface_number}`,
      {
        method: APIMETHODS.POST,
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

export const postContactGlobalSearch = async (interface_number) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/CommonData/ProcessContactofCustomer?interfaceNumber=${interface_number}`,
      {
        method: APIMETHODS.POST,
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

export const getEquipmentDataOnSearch = async (interface_number) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/Equipment/fetch?interface_number=${interface_number}`,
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

export const getContactDataOnSearch = async (interface_number) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/Contact/fetch?interface_number=${interface_number}`,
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