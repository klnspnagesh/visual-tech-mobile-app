import Environment from "../config/Environment";
import { getToken } from "../store/globalStore";
import { ACCEPT, APIMETHODS, CONTENT_TYPE } from "../utils/constants";
import db from '../sqlDatabase/SqliteMainDb';

export const getWorkFlowFoldersAsync = async () => {
  try {
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
      const url =
       Environment.middleWareUrl +
       `/Maintenance/WorkflowFolderGet?view=mobile`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();

      const data = resJson?.data;

      return Array.isArray(data) ? data : [];
    } else {
      const text = await response.text();
      console.warn('[WorkflowFolderGet] failed', response.status, text?.slice(0, 200));
      return [];
    }
  } catch (error) {
    console.warn('[WorkflowFolderGet] error:', error?.message);
    return [];
  }
};