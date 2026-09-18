import { ninePackApi, middlewareApi } from './ApiClient';

export const paraphraseFields = async fields => {
  try {
    const response = await ninePackApi.post('/AI/paraphrase/fields', { fields });

    if (response?.data?.success) {
      return response.data.data;
    }
    return null;
  } catch (err) {
    console.error('paraphraseFields API error:', err);
    return null;
  }
};


export const uploadDataplate = async (base64Image, additionalFields = []) => {
  try {
    const response = await middlewareApi.post('/Equipment/upload/dataplate', {
      image: base64Image
    });

    if (response?.data?.success) {
      return { success: true, data: response?.data?.data };
    }
    return {
      success: false,
      error: 'Failed to process dataplate image'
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
    const response = await middlewareApi.get(
      `/Manuals/ManualsSearchAI?modelCode=${encodeURIComponent(model)}&manufacturerName=${encodeURIComponent(manufacturer)}`,
    );

    if (response?.data?.success) {
      return response?.data;
    }
    return { success: false, error: response?.data?.message || 'Failed to fetch manuals' };
  } catch (err) {
    console.error('getEquipmentManuals API error:', err);
    return { success: false, error: err?.message || 'Failed to fetch manuals' };
  }
};
