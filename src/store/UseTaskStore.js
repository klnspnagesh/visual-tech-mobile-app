import {create} from 'zustand';
const toId = id => String(id).replace(/\.0+$/, '');

/**
 * Tasks from the GetTechData download (local `task` table), shown as cards in
 * the work order list next to estimates and work orders. Filled by
 * screens/task/utils/taskLocalData (refreshTasksFromDb).
 */
const useTaskStore = create(set => ({
  tasksById: {},
  taskIds: [], 
  hasLoaded: false,

  setTasks: rows =>
    set({
      tasksById: Object.fromEntries(rows.map(row => [toId(row.task_id), row])),
      taskIds: rows.map(row => toId(row.task_id)),
      hasLoaded: true,
    }),

  resetTasks: () => set({tasksById: {}, taskIds: [], hasLoaded: false}),
}));

export default useTaskStore;
