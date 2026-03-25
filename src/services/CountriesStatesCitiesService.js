
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import { getToken } from '../store/globalStore';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  TOKEN,
} from '../utils/constants';


export const getCountriesAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
        Environment.middleWareUrl + '/Maintenance/search/countries',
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
    }
  } catch (error) {
    throw error;
  }
};


export const getStateByIdSearchAync = async (stateId) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
        Environment.middleWareUrl + `/Maintenance/search/states?stateId=${stateId}`,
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

    const url =
      Environment.middleWareUrl +
      `${config.endpoint}?${config.queryKey}=${encodeURIComponent(searchText)}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch data');
    }

    return await response.json();

  } catch (error) {
    throw error;
  }
};



export const getStatesAync = async (countryId) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
        Environment.middleWareUrl + `/Maintenance/search/states?countryId=${countryId}`,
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
    }

  } catch (error) {
    throw error;
  }
};

export const getCitiesAync = async (stateId) => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
        Environment.middleWareUrl + `/Maintenance/search/cities?state_id=${stateId}`,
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
    }
   
  } catch (error) {
    throw error;
  }
};
