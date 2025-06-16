import {useRef, useEffect, useCallback} from 'react';
import {io} from 'socket.io-client';
import Environment from '../../config/Environment';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import useIsConnected from '../../components/atoms/useIsConnected';

export const UseSocketInit = onUpdateEvent => {
  const isConnected = useIsConnected();
  const socketRef = useRef(null);

  const initializeSocket = useCallback(
    async token => {
      if (isConnected) {
        if (socketRef.current) {
          socketRef.current.off('updateEvent');
          return; // Prevent multiple initializations
        }

        // ✅ Setup socket with reconnection options
        socketRef.current = io(Environment.ninePackUrl, {
          reconnection: true,
        });

        socketRef.current.on('connect', () => {});

        socketRef.current.emit('join', `device-${token}`);

        let batchData = []; // Temporary batch data
        let batchTimer = null; // Timer to delay saving batched records

        socketRef.current.on('updateEvent', async data => {
          if (
            ['workflow', 'workflow_step', 'workflow_step_choice'].includes(
              data[0]?.tableName,
            )
          ) {
            const tableName = data[0]?.tableName;

            if (tableName === 'workflow') {
              const bulkData = [
                {
                  tableName: 'work_Flows',
                  objects: data[0]?.objects,
                },
              ];
              await insertOrReplaceBulkObjects(bulkData);
            } else {
              await insertOrReplaceBulkObjects(data);
            }
          } else if (
            (data[0]?.operation === 'INSERT' &&
              data[0]?.tableName === 'work_order_workflow') ||
            Array.isArray(data[0])
          ) {
            batchData.push(data);
            if (!batchTimer) {
              batchTimer = setTimeout(() => {
                onUpdateEvent(batchData);
                batchData = [];
                batchTimer = null;
              }, 300);
            }
          } else if (
            data[0]?.operation === 'UPDATE' &&
            data[0]?.tableName === 'work_order_workflow' &&
            data.length === 1
          ) {
            batchData.push(data);
            if (!batchTimer) {
              batchTimer = setTimeout(() => {
                onUpdateEvent(batchData);
                batchData = [];
                batchTimer = null;
              }, 400);
            }
          } else {
            onUpdateEvent(data);
          }
        });

        socketRef.current.on('disconnect', () => {});
      }
    },
    [onUpdateEvent],
  );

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
