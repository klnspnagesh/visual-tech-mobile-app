import {useEffect} from 'react';
import moment from 'moment';
import useTaskStore from '../../../store/UseTaskStore';
import {
  deleteOfflineTask,
  fetchTasks,
  newOfflineTaskId,
  upsertTasks,
} from '../../../sqlDatabase/LocalDbComponents/DbTask';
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
export const findServerTask = (value, depth = 0) => {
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

// Stored as GetTechData sends it, so sorting and the date filter work.
const toStoredScheduled = value => {
  const scheduled = moment(value, ['YYYY-MM-DD', 'MM/DD/YYYY'], true);
  return scheduled.isValid() ? scheduled.format('YYYY-MM-DD') : '';
};

/**
 * Puts a task just created from Create Task into the local table and the list,
 * so it shows without waiting for the next GetTechData download.
 * sentTask: the CreateTask data; response: its JSON. Never throws.
 * Returns true when the task was stored and the list reloaded.
 */
export const storeCreatedTask = async (sentTask, response) => {
  try {
    const serverTask = findServerTask(response);
    // Without the server's task_id a local copy could not be matched to the row
    // GetTechData brings later (it would show twice); it shows after that download.
    if (!serverTask) {
      console.warn('[storeCreatedTask] no task_id in the CreateTask response:', JSON.stringify(response));
      return false;
    }
    await upsertTasks([
      {
        ...sentTask,
        ...withoutEmpty(serverTask),
        sponsor_id: serverTask.sponsor_id ?? useLoginDetailsStore.getState()?.[Strings.SPONSOR],
        scheduled: toStoredScheduled(serverTask?.scheduled || sentTask?.scheduled),
        task_id: serverTask.task_id,
      },
    ]);
    await refreshTasksFromDb();
    return true;
  } catch (error) {
    console.error('Error saving created task locally:', error);
    return false;
  }
};

/**
 * A task saved offline (its CreateTask call queued in Transactions): into the
 * local table under a placeholder id, so it shows in the list until it syncs.
 */
export const storeOfflineTask = async (sentTask, clientUuid) => {
  await upsertTasks([
    {
      ...sentTask,
      sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
      scheduled: toStoredScheduled(sentTask?.scheduled),
      task_id: newOfflineTaskId(),
      uuid_id: clientUuid,
      created_date: new Date().toISOString(),
    },
  ]);
  await refreshTasksFromDb();
};

/**
 * The queued CreateTask call for an offline task reached the server: the
 * placeholder row gives way to the server's task. Never throws.
 */
export const replaceOfflineTask = async (clientUuid, sentTask, response) => {
  try {
    await deleteOfflineTask(clientUuid);
  } catch (error) {
    console.error('Error removing offline task placeholder:', error);
  }
  // storeCreatedTask reloads the list when it stores the task. Otherwise reload
  // here so the removed placeholder goes; the task then shows with the
  // GetTechData download that follows the upload.
  if (!(await storeCreatedTask(sentTask, response))) {
    await refreshTasksFromDb();
  }
};
