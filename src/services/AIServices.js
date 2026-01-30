import axios from 'axios';
import Environment from '../config/Environment';
import {getUserFromStorageAsync} from './LocalStorage';
import {TOKEN} from '../utils/constants';

export const paraphraseFields = async fields => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await axios.post(
      `${Environment.ninePackUrl}/AI/paraphrase/fields`,
      {fields},
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (response?.data?.success) {
      return response.data.data;
    }
    return null;
  } catch (err) {
    console.error('paraphraseFields API error:', err);
    return null;
  }
};


export const paraphraseText = async text => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await axios.post(
      `${Environment.ninePackUrl}/AI/paraphrase/text`,
      {text},
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (response?.data?.success) {
      return response.data.data;
    }
    return text;
  } catch (err) {
    console.error('paraphraseText API error:', err);
    return text;
  }
};

export const uploadDataplate = async (base64Image, additionalFields = []) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await axios.post(
      `${Environment.ninePackUrl}/AI/equipment/upload/dataplate`,
      {
        image: base64Image,
        additionalFields: [],
      },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (response?.data?.success) {
      return { success: true, data: response.data.data };
    }
    return {
      success: false,
      error: response?.data?.message || 'Failed to process dataplate image'
    };
  } catch (err) {
    console.error('uploadDataplate API error:', err);
    const errorMessage = err?.response?.data?.message
      || err?.message
      || 'An unexpected error occurred while processing the dataplate';
    return { success: false, error: errorMessage };
  }
};

export const getEquipmentManuals = async (manufacturer, model) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await axios.get(
      `${Environment.ninePackUrl}/AI/manuals/${encodeURIComponent(manufacturer)}/${encodeURIComponent(model)}`,
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (response?.data?.success) {
      return { success: true, data: response.data.data };
    }
    return { success: false, error: response?.data?.message || 'Failed to fetch manuals' };
  } catch (err) {
    console.error('getEquipmentManuals API error:', err);
    return { success: false, error: err?.message || 'Failed to fetch manuals' };
  }
};