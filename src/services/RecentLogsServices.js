import Environment from "../config/Environment";
import { getToken } from "../store/globalStore";
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from "../utils/constants";

export const getRecentLogs = async () => {
  try {

      const response = await fetch(
        Environment.middleWareUrl + `/Maintenance/Logs/Recent`,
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
        const errorText = await response.text().catch(() => '');
        throw new Error(`Failed to fetch recent logs (${response.status}): ${errorText}`);
      }
      const resJson = await response.json();
      return resJson;

  } catch (error) {
    throw error;
  }
};