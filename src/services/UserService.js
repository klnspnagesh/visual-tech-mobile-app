import Environment from '../config/Environment';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from '../utils/constants';
import Strings from '../utils/Strings';

export const getUserSettingAsync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/usersetting/fetch?sponsor_id=${sponsor_id}&user_id=${user_id}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );
    if (!response.ok) throw new Error('Failed to fetch user setting');
    const resJson = await response.json();
    console.log('User setting fetched successfully:', resJson);
    return resJson;
  } catch (error) {
    throw error;
  }
};


export const getUserDetailsAsync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/get/user?userid=${user_id}&sponsorId=${sponsor_id}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );
    if (!response.ok) throw new Error('Failed to fetch user setting');
    const resJson = await response.json();
    console.log('User setting fetched successfully:', resJson);
    return resJson;
  } catch (error) {
    throw error;
  }
};
