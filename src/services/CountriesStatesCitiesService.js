
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { middlewareApi } from './ApiClient';


export const getCountriesAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get('/Maintenance/search/countries');
      return response.data;
    }
  } catch (error) {
    throw error;
  }
};


export const getStateByIdSearchAync = async (stateId) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get(`/Maintenance/search/states?stateId=${stateId}`);
      return response.data;
    }

  } catch (error) {
    throw error;
  }
};


export const searchLocationAsync = async ({
  searchText,
  fieldStatus,
}) => {
  const network = await InternetConnectionCheck();

  try {
    if (!network) return [];

    const configMap = {
      State: {
        endpoint: '/Maintenance/search/states',
        queryKey: 'stateName',
      },
      City: {
        endpoint: '/Maintenance/search/cities',
        queryKey: 'city_name',
      },
      Zip: { // ✅ ADD
        endpoint: '/Maintenance/getlocation/zipcode',
        queryKey: 'zipcode',
      },
    };

    const config = configMap[fieldStatus];
    if (!config) {
      throw new Error(`Invalid fieldStatus: ${fieldStatus}`);
    }

    const url = `${config.endpoint}?${config.queryKey}=${encodeURIComponent(searchText)}`;

    const response = await middlewareApi.get(url);

    return response.data;

  } catch (error) {
    throw error;
  }
};



export const getStatesAync = async (countryId) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get(`/Maintenance/search/states?countryId=${countryId}`);
      return response.data;
    }

  } catch (error) {
    throw error;
  }
};

export const getCitiesAync = async (stateId) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await middlewareApi.get(`/Maintenance/search/cities?state_id=${stateId}`);
      return response.data;
    }

  } catch (error) {
    throw error;
  }
};
