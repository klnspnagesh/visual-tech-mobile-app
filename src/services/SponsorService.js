import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import { getToken } from '../store/globalStore';

import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
} from '../utils/constants';

export const getSponsorAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {      const response = await fetch(
        Environment.ninePackUrl + '/company/details/fetch',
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
      const response = await fetch(
        Environment.ninePackUrl + '/company/companymaintanancedetails/fetch',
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
    } else {
    }
  } catch (error) {
    throw error;
  }
};
