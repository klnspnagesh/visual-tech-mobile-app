import { middlewareApi } from './ApiClient';

export const GlobalSearchAsync = async inpObj => {
  try {
    const response = await middlewareApi.post('/Maintenance/GlobalSearch', {
      SearchTerm: inpObj.SearchTerm,
      SponsorId: inpObj.SponsorId ?? '',
      PageNo: inpObj.PageNo || 1,
      PageCount: inpObj?.PageCount || 5,
      IsFromMobile: inpObj?.IsFromMobile || "1",
    });

    return response.data;
  } catch (error) {
    if (error?.response) {
      return { success: false };
    }
    console.error('[GlobalSearch] Network or unexpected error:', error);
    return {
      success: false,
      message: 'Network or unexpected error',
    };
  }
};

export const saveSearchHistoryAsync = async historyArray => {
  try {
    const response = await middlewareApi.post('/user/settings/add/update', historyArray);
    return response.data;
  } catch (error) {
    console.error('[SearchHistory] Failed to save:', error);
    return {success: false};
  }
};

export const processTechData = async inpObj => {
  try {
    const response = await middlewareApi.post('/CommonData/ProcessTechData', inpObj);
    return response.data;
  } catch (error) {
    console.error('[SearchHistory] Failed to save:', error);
    return {success: false};
  }
};

export const postEquipmentGlobalSearch = async (interface_number) => {
  try {
    const response = await middlewareApi.post(
      `/CommonData/ProcessEquipmentofCustomer?interfaceNumber=${interface_number}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const postContactGlobalSearch = async (interface_number) => {
  try {
    const response = await middlewareApi.post(
      `/CommonData/ProcessContactofCustomer?interfaceNumber=${interface_number}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getEquipmentDataOnSearch = async (interface_number) => {
  try {
    const response = await middlewareApi.get(
      `/Equipment/fetch?interface_number=${interface_number}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getContactDataOnSearch = async (interface_number) => {
  try {
    const response = await middlewareApi.get(
      `/Contact/fetch?interface_number=${interface_number}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};