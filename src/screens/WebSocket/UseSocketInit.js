import {useRef, useEffect, useCallback} from 'react';
import {io} from 'socket.io-client';
import Environment from '../../config/Environment';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {BottomTabValues} from '../../utils/constants';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {upsertDivision} from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { processmultiplePdfs, upsertMasterForm } from '../../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { useLoginDetailsStore } from '../../store/globalStore';

export const useSocketInit = onUpdateEvent => {
 
  // ✅ Converted to custom hook
  const socketRef = useRef(null);
  const initializeSocket = useCallback(
    async token => {
      const network = await InternetConnectionCheck();
      if (!network) {
        console.warn(
          'No internet connection. Socket initialization skipped.>>>>>>>',
        );
        return;
      }

      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.off('updateEvent');
        return; // ✅ Prevent multiple initializations while allowing reconnection if disconnected
      }

      socketRef.current = io(Environment.ninePackUrl, {
        reconnection: true,
        reconnectionAttempts: Infinity, // ✅ Set max reconnection attempts
        reconnectionDelay: 2000, // ✅ Delay between reconnections
      });

      socketRef.current.on('connect', () => {
        socketRef.current.emit('join', `device-${token}`);
      });
      let batchData = []; // Temporary batch data
      let batchTimer = null; // Timer to delay saving batched records

      socketRef.current.on('updateEvent', async data => {
        console.log(data,'akjklasjgaksjgkasjg')
        const firstRecord = Array.isArray(data) ? data[0] : data;
        if (firstRecord?.tableName === 'attachment' || firstRecord?.tableName === 'attachment_link') {
          console.log(
            '[Attachment Sync]',
            firstRecord.tableName,
            firstRecord.operation,
            '— work_order_id:', firstRecord.work_order_id,
            '— objects:', firstRecord.objects,
          );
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
             useLoginDetailsStore.getState()?.[Strings.DIVISION_ID],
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
          batchData.push(data);
          if (!batchTimer) {
            batchTimer = setTimeout(() => {
              onUpdateEvent(batchData);
              batchData = [];
              batchTimer = null;
            }, 1000);
          }
        } else {
          onUpdateEvent(data);
        }
      });

      socketRef.current.on('disconnect', () => {
        console.warn('Socket disconnected. Attempting to reconnect...>>>>>');
        setTimeout(async () => {
          if (socketRef.current && !socketRef.current.connected) {
            try {
              const token = await getUserFromStorageAsync(
                BottomTabValues.DeviceId,
              );
              if (token) {
                initializeSocket(token);
              } else {
                console.warn(
                  'No token found, cannot reinitialize socket.>>>>>>',
                );
              }
            } catch (error) {}
          }
        }, 2000);
      });
    },
    [onUpdateEvent],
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
            pdf,
          } = objects[0] || {};
          const pdfMappingFields = JSON.stringify(pdf_mapping_fields);
          const Original_path_url = await processmultiplePdfs(pdfName, pdf);
          if (masterFormId) {
            try {
              await upsertMasterForm(
                masterFormId,
                pdfName,
                pdfMappingFields,
                Original_path_url,
                wflowId,
              );
            } catch (err) {
              console.error('Upsert error:', err);
            }
          } else {
          }
        }else{
          await insertOrReplaceBulkObjects(bulkData);
        }
      }
    } catch (err) {
      console.error('Error processing workflow batch:', err);
    }
  };

  const disconnectSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.off('updateEvent');
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      disconnectSocket(); // Cleanup when the component using the hook unmounts
    };
  }, [disconnectSocket]);

  return {initializeSocket, disconnectSocket};
};
