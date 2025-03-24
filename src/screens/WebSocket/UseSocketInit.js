import {useRef, useEffect, useCallback} from 'react';
import {io} from 'socket.io-client';
import Environment from '../../config/Environment';

export const UseSocketInit = onUpdateEvent => {
  const socketRef = useRef(null);

  const initializeSocket = useCallback(
    async token => {
      if (socketRef.current) {
        socketRef.current.off('updateEvent');
        return; // Prevent multiple initializations
      }

      socketRef.current = io(Environment.DEV_NINEPACK_URL);

      socketRef.current.on('connect', () => {
        console.log('Socket connected');
      });

      socketRef.current.emit('join', `device-${token}`);

      let batchData = []; // Temporary batch data
      let batchTimer = null; // Timer to delay saving batched records

      socketRef.current.on('updateEvent', data => {
        if (
          (data[0]?.operation === 'INSERT' &&
            data[0]?.tableName === 'work_order_workflow') ||
          (data?.operation === 'DELETE' &&
            data?.tableName === 'work_order_workflow')
        ) {
          console.log('checkmark');
          batchData.push(data);
          if (!batchTimer) {
            batchTimer = setTimeout(() => {
              onUpdateEvent(batchData);
              batchData = [];
              batchTimer = null;
            }, 100);
          }
        } else {
          onUpdateEvent(data);
        }
      });

      socketRef.current.on('disconnect', () => {
        console.log('Socket disconnected');
      });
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
