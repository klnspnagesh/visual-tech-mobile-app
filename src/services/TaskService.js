import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import {getToken, useLoginDetailsStore} from '../store/globalStore';
import {generateUuidGlobal} from './Uuid';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  action,
  referenceType,
} from '../utils/constants';
import Strings from '../utils/Strings';

export const getTaskLandMarksAddressAync = async () => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
        Environment.middleWareUrl + `/WorkOrder/GetTaskLandMarksAddress?sponsorId=${sponsorId}`,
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
        throw new Error('Failed to fetch task landmarks address');
      }
      return await response.json();
    }
  } catch (error) {
    throw error;
  }
};

export const createTaskAsync = async taskData => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const uuid = await generateUuidGlobal();
      const obj = {
        device_local_db_id: 0,
        device_id: referenceType?.device_id,
        action: action?.POST,
        uuid,
        sponsor_id: sponsorId,
        reference_type: Number(taskData?.reference_type) || 0,
        data: {
          ...taskData,
          uuid_id: taskData?.uuid_id || '',
        },
      };
      const requestHeaders = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      };
      const requestBody = JSON.stringify(obj);
      console.log('[CreateTask] URL:', Environment.middleWareUrl + '/CommonIntegrations/CreateTask');
      console.log('[CreateTask] Headers:', JSON.stringify(requestHeaders));
      console.log('[CreateTask] Body:', requestBody);
      const response = await fetch(
        Environment.middleWareUrl + '/CommonIntegrations/CreateTask',
        {
          method: APIMETHODS.POST,
          headers: requestHeaders,
          body: requestBody,
        },
      );
      const resJson = await response.json();
      console.log('[CreateTask] Response status:', response.status);
      console.log('[CreateTask] Response body:', JSON.stringify(resJson));
      if (!response.ok || resJson?.success === false) {
        throw new Error(resJson?.reason || resJson?.message || 'Failed to create task');
      }
      return resJson;
    }
  } catch (error) {
    throw error;
  }
};

export const getTaskScheduleTypesAync = async () => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      // Endpoint moved from GET ?sponsorId= to POST with a JSON body (same as web)
      const response = await fetch(
        Environment.middleWareUrl + '/Maintenance/get/scheduletypes',
        {
          method: APIMETHODS.POST,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
          body: JSON.stringify({SponsorId: Number(sponsorId) || null}),
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch task schedule types');
      }
      return await response.json();
    }
  } catch (error) {
    throw error;
  }
};
