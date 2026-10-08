import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { ninePackApi } from './ApiClient';

export const getSponsorAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await ninePackApi.get('/company/details/fetch');
      return response.data;
    } else {
    }
  } catch (error) {
    throw error;
  }
};

export const getSponsorMaintenanceAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await ninePackApi.get('/company/companymaintanancedetails/fetch');
      return response.data;
    } else {
    }
  } catch (error) {
    throw error;
  }
};
