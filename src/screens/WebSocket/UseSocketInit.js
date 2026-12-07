import {useRef, useEffect, useCallback} from 'react';
import {AppState} from 'react-native';
import {io} from 'socket.io-client';
import Environment from '../../config/Environment';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {BottomTabValues} from '../../utils/constants';
import {getCurrentTimeWithOffset, getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {upsertDivision} from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { processmultiplePdfs, upsertMasterForm } from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { useLoginDetailsStore, getToken } from '../../store/globalStore';
import { handlePermissionVersionEvent } from '../../services/permissionRefresh';
import { downloadMasterForms } from '../../services/LocalDeviceStorage';
import { insertWorkFlowlistFn } from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { localdbStepSummary } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { localdbStepChoice } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';

// Maintenance pushes (a workflow, its steps, their choices created or changed
// on the server, the AI's included) saved the way the login sync saves them:
// each maps the server's fields onto the local columns.
const MAINTENANCE_UPSERTS = {
  work_Flows: objects =>
    insertWorkFlowlistFn(
      objects.map(o => ({ ...o, workflow_name: o?.workflow_name ?? o?.name ?? '' })),
    ),
  workflow_step: objects => localdbStepSummary(objects),
  workflow_step_choice: objects => localdbStepChoice(objects),
};

/** True when one of this device's assignments is on the given work order. */
export const isWorkOrderHeld = workOrderId => {
  if (workOrderId == null || Number(workOrderId) === 0) return false;
  const held = useWorkOrderListStore.getState().allWoAssignAndWoIdsMaster || [];
  return held.some(item => Number(item?.woId) === Number(workOrderId));
};

/** Device's IANA zone, or null — the server falls back rather than guessing. */
const getDeviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

/**
 * Device's local calendar date as YYYY-MM-DD.
 *
 * Built from the formatter, never from a Date parsed out of a date-only
 * string — `new Date('2026-09-22')` is UTC midnight, and reading it back with
 * local getters is what shifts the day by one.
 */
export const getLocalDate = () => {
  const now = new Date();
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    const p = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }
};

/**
 * @param onUpdateEvent  applies an incoming change batch (unchanged)
 * @param onResync       pulls the current scope. Called on reconnect,
 *                       foreground and local date rollover — none of which any
 *                       socket event can announce. Optional: existing callers
 *                       that pass only onUpdateEvent keep working.
 */
export const useSocketInit = (onUpdateEvent, onResync) => {
  const socketRef = useRef(null);
  const deviceIdRef = useRef(null);
  const batchDataRef = useRef([]);
  const batchTimerRef = useRef(null);
  const syncDateRef = useRef(getLocalDate());
  const onResyncRef = useRef(onResync);
  const disconnectedAtRef = useRef(null);

  // Held in a ref so reconnect handlers never close over a stale callback.
  useEffect(() => {
    onResyncRef.current = onResync;
  }, [onResync]);

  const flushBatch = useCallback(() => {
    if (batchTimerRef.current) {
      clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    batchDataRef.current = [];
  }, []);

  /**
   * Scope is one day, so at local midnight the correct set of work orders
   * changes while no row changes — nothing will ever be pushed to say so.
   */
  const checkDateRollover = useCallback(() => {
    const today = getLocalDate();
    if (today !== syncDateRef.current) {
      syncDateRef.current = today;
      onResyncRef.current?.({reason: 'date-rollover', date: today});
    }
  }, []);

  const routeUpdateEvent = useCallback(
    async data => {

      const shouldProcessEvent = (eventData) => {
        const table = eventData?.[0]?.tableName;
        const obj = eventData?.[0]?.objects?.[0];

        if (!['work_order', 'assignment', 'customer'].includes(table)) {
          return true;
        }

        const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

        if (table === 'work_order') {
          const incomingSponsor = eventData?.[1]?.objects?.[0]?.sponsor_id || obj?.sponsor_id;
          if (incomingSponsor && sponsorId && incomingSponsor !== sponsorId) {
            console.warn('⏭️  Skipping work_order event for different sponsor');
            return false;
          }
        }

        if (table === 'assignment') {
          const incomingTech = obj?.technician_code;
          // A co-technician added to a work order this device already holds
          // (Add Technician on another device) is part of that work order's
          // technician list, so it is kept. Other technicians' assignments on
          // work orders this device doesn't hold stay out of its list.
          if (incomingTech && techId && incomingTech !== techId && !isWorkOrderHeld(obj?.work_order_id)) {
            console.warn('⏭️  Skipping assignment event for different technician');
            return false;
          }
        }

        if (table === 'customer') {
          return true;
        }

        return true;
      };

      if (!shouldProcessEvent(data)) {
        return;
      }

      // Permissions / page names / Parts Card layout saved on web: reload them
      // (only when the version differs from the one held, and for this sponsor).
      if (data?.[0]?.tableName === 'permission_version') {
        return handlePermissionVersionEvent(data);
      }

      if (
        [
          'workflow',
          'workflow_step',
          'workflow_step_choice',
          'division',
        ].includes(data[0]?.tableName)
      ) {
        const tableName = data[0]?.tableName;
        const tableType = data[0]?.type;

        if (tableType === 'maintenance' && tableName !== 'division') {
          await processWorkflowUpdateBatch(data);
        } else if (tableName === 'division') {
          const storedDivisionId = Number(
           useLoginDetailsStore.getState()?.[Strings.COMPANYID],
          );
          const incomingDivisionId = Number(data[0]?.objects[0]?.division_id);
          if (storedDivisionId === incomingDivisionId) {
            try {
              const result = await upsertDivision(
                data[0]?.objects[0],
                data[0]?.preference_type,
              );
              return result;
            } catch (err) {
              console.error('Error upserting division:', err);
            }
          }
        }
      } else if (
        data[0]?.tableName === 'work_order_workflow' &&
        data.length <= 2
      ) {
        batchDataRef.current.push(data);
        if (!batchTimerRef.current) {
          batchTimerRef.current = setTimeout(() => {
            const batch = batchDataRef.current;
            batchDataRef.current = [];
            batchTimerRef.current = null;
            onUpdateEvent(batch);
          }, 1000);
        }
      } else {
        return onUpdateEvent(data);
      }
    },
    [onUpdateEvent],
  );

  const initializeSocket = useCallback(
    async deviceId => {
      const network = await InternetConnectionCheck();
      if (!network) {
        console.warn(
          'No internet connection. Socket initialization skipped.>>>>>>>',
        );
        return;
      }

      deviceIdRef.current = deviceId;

      // Reuse the existing socket. This previously removed the 'updateEvent'
      // listener and returned, leaving a live socket with no handler — the app
      // silently stopped applying updates until a restart.
      if (socketRef.current) {
        if (!socketRef.current.connected) socketRef.current.connect();
        return;
      }

      socketRef.current = io(Environment.ninePackUrl, {
        reconnection: true,
        reconnectionAttempts: Infinity, // ✅ Set max reconnection attempts
        reconnectionDelay: 2000, // ✅ Delay between reconnections
        reconnectionDelayMax: 30000,
        // Re-evaluated on every (re)connection attempt, so a socket that drops
        // and retries hours later sends a current token, clock and zone rather
        // than replaying what was captured at first connect.
        auth: cb => {
          try {
            cb({
              token: getToken(),
              deviceId: deviceIdRef.current,
              deviceTime: new Date().toISOString(),
              deviceTimezone: getDeviceTimezone(),
            });
          } catch (err) {
            // cb must always fire — socket.io sends no CONNECT packet until it
            // does, so skipping it hangs the socket in "connecting" silently.
            console.warn('Auth payload failed:', err?.message);
            cb({token: null, deviceId: deviceIdRef.current});
          }
        },
      });

      socketRef.current.on('connect', () => {
        // Remove once the server binds the room from the authenticated
        // handshake (SOCKET_AUTH_REQUIRED=true). Removing it before then
        // breaks every device still on an older build.
        socketRef.current.emit('join', `device-${deviceIdRef.current}`);

        // A reconnect means an unknown period offline; whatever was missed is
        // only recoverable by pulling.
        checkDateRollover();
        const since = disconnectedAtRef.current;
        disconnectedAtRef.current = null;
        onResyncRef.current?.({reason: 'reconnect', date: getLocalDate(), since});
      });

      socketRef.current.on('connect_error', err => {
        console.warn('Socket connect_error:', err?.message);
      });

      socketRef.current.on('updateEvent', routeUpdateEvent);

      // No manual re-init here. socket.io already retries with backoff; calling
      // initializeSocket from this handler built a *second* socket and
      // abandoned the first, so every drop doubled the listeners and the
      // event processing.
      socketRef.current.on('disconnect', reason => {
        console.warn('Socket disconnected:', reason);
        if (!disconnectedAtRef.current) {
          disconnectedAtRef.current = getCurrentTimeWithOffset();
        }
        flushBatch();
        // The one case the client has to restart itself.
        if (reason === 'io server disconnect') socketRef.current?.connect();
      });
    },
    [routeUpdateEvent, checkDateRollover, flushBatch],
  );

  const processWorkflowUpdateBatch = async dataArray => {
    try {
      for (const record of dataArray) {
        const {tableName, objects} = record;

        if (!tableName || !Array.isArray(objects) || objects.length === 0) {
          console.warn('Skipping invalid record:>>>>', record);
          continue;
        }

        // Handle the special case for 'workflow' table
        const mappedTableName =
          tableName === 'workflow' ? 'work_Flows' : tableName;

        const bulkData = [
          {
            tableName: mappedTableName,
            objects,
          },
        ];
        if(mappedTableName === 'master_form'){
          const {
            master_form_id: masterFormId,
            name: pdfName,
            workflow_id: wflowId,
            pdf_mapping_fields,
            master_form_url,
            multi_workflow,
            associated_workflow,
          } = objects[0] || {};
          if (!master_form_url) {
            continue;
          }
          const pdfMappingFields = JSON.stringify(pdf_mapping_fields);
          const Original_path_url = await downloadMasterForms(master_form_url, pdfName);
          if (masterFormId) {
            try {
              await upsertMasterForm(
                masterFormId,
                pdfName,
                pdfMappingFields,
                Original_path_url,
                wflowId,
                multi_workflow,
                associated_workflow,
                objects[0],
              );
            } catch (err) {
              console.error('Upsert error:', err);
            }
          } else {
          }
        }else if (record.operation !== 'DELETE' && MAINTENANCE_UPSERTS[mappedTableName]) {
          // The server's rows carry its own column names (a workflow's
          // `name`, a choice's `reference_object`), which a raw insert into
          // the local table rejects. The login sync's own upserts map them.
          await MAINTENANCE_UPSERTS[mappedTableName](objects);
        }else{
          await insertOrReplaceBulkObjects(bulkData);
        }
      }
    } catch (err) {
      console.error('Error processing workflow batch:', err);
    }
  };

  const disconnectSocket = useCallback(() => {
    flushBatch();
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, [flushBatch]);

  // Foreground is the other moment the device may have missed everything, and
  // the moment the technician is most likely to be looking at stale data.
  useEffect(() => {
    const sub = AppState.addEventListener('change', async state => {
      if (state !== 'active') return;

      checkDateRollover();
      onResyncRef.current?.({reason: 'foreground', date: getLocalDate()});

      if (socketRef.current && !socketRef.current.connected) {
        socketRef.current.connect();
      } else if (!socketRef.current) {
        const deviceId = await getUserFromStorageAsync(BottomTabValues.DeviceId);
        if (deviceId) initializeSocket(deviceId);
      }
    });
    return () => sub.remove();
  }, [checkDateRollover, initializeSocket]);

  // Catches midnight while the app sits open in the foreground.
  useEffect(() => {
    const id = setInterval(checkDateRollover, 60000);
    return () => clearInterval(id);
  }, [checkDateRollover]);

  useEffect(() => {
    return () => {
      disconnectSocket(); // Cleanup when the component using the hook unmounts
    };
  }, [disconnectSocket]);

  return {initializeSocket, disconnectSocket, routeUpdateEvent};
};
