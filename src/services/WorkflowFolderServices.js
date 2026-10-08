import db from '../sqlDatabase/SqliteMainDb';
import { middlewareApi } from './ApiClient';

export const getWorkFlowFoldersAsync = async () => {
  try {
    const response = await middlewareApi.get('/Maintenance/WorkflowFolderGet?view=mobile');

    const data = response.data?.data;

    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error?.response) {
      console.warn('[WorkflowFolderGet] failed', error.response.status, JSON.stringify(error.response.data)?.slice(0, 200));
    } else {
      console.warn('[WorkflowFolderGet] error:', error?.message);
    }
    return [];
  }
};