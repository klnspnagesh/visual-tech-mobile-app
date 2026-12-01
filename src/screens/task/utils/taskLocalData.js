import {useEffect} from 'react';
import moment from 'moment';
import useTaskStore from '../../../store/UseTaskStore';
import {fetchTasks, upsertTasks} from '../../../sqlDatabase/LocalDbComponents/DbTask';
import {useLoginDetailsStore} from '../../../store/globalStore';
import Strings from '../../../utils/Strings';

// TODO: gate on a 'tasks.list.view' leaf once that permission key exists server-side.
/** Reload the store from the local task table. Never throws. */
export const refreshTasksFromDb = async () => {
  try {
    useTaskStore.getState().setTasks(await fetchTasks());
  } catch (error) {
    console.error('Error loading tasks from local DB:', error);
  }
};

/**
 * Loads tasks from the local DB once per session, like useEstimateListLoader.
 * Returns the reload for pull-to-refresh.
 */
export const useTaskListLoader = () => {
  useEffect(() => {
    if (!useTaskStore.getState().hasLoaded) {
      refreshTasksFromDb();
    }
  }, []);
  return refreshTasksFromDb;
};

// The saved task in a CreateTask response: the first object (searched a few
// levels deep) carrying a server task_id.
const findServerTask = (value, depth = 0) => {
  if (!value || typeof value !== 'object' || depth > 4) return null;
  if (!Array.isArray(value) && Number(value.task_id) > 0) return value;
  for (const child of Object.values(value)) {
    const found = findServerTask(child, depth + 1);
    if (found) return found;
  }
  return null;
};

const withoutEmpty = row =>
  Object.fromEntries(Object.entries(row ?? {}).filter(([, v]) => v !== null && v !== undefined && v !== ''));

/**
 * Puts a task just created from Create Task into the local table and the list,
 * so it shows without waiting for the next GetTechData download.
 * sentTask: the CreateTask data; response: its JSON. Never throws.
 */
export const storeCreatedTask = async (sentTask, response) => {
  try {
    const serverTask = findServerTask(response);
    // Without the server's task_id a local copy could not be matched to the row
    // GetTechData brings later (it would show twice); it shows after that download.
    if (!serverTask) {
      console.warn('[storeCreatedTask] no task_id in the CreateTask response:', JSON.stringify(response));
      return;
    }
    const scheduled = moment(serverTask?.scheduled || sentTask?.scheduled, ['YYYY-MM-DD', 'MM/DD/YYYY'], true);
    await upsertTasks([
      {
        ...sentTask,
        ...withoutEmpty(serverTask),
        sponsor_id: serverTask.sponsor_id ?? useLoginDetailsStore.getState()?.[Strings.SPONSOR],
        // Stored as GetTechData sends it, so sorting and the date filter work.
        scheduled: scheduled.isValid() ? scheduled.format('YYYY-MM-DD') : '',
        task_id: serverTask.task_id,
      },
    ]);
    await refreshTasksFromDb();
  } catch (error) {
    console.error('Error saving created task locally:', error);
  }
};
