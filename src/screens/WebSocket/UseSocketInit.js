import { useRef, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import Environment from '../../config/Environment';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

export const useSocketInit = (onUpdateEvent) => { // ✅ Converted to custom hook
  const socketRef = useRef(null);

  const initializeSocket = useCallback(async (token) => {
    const network = await InternetConnectionCheck();
    if (!network) {
      console.warn('No internet connection. Socket initialization skipped.');
      return;
    }

    if (socketRef.current) {
      socketRef.current.off('updateEvent');
      return; // ✅ Prevent multiple initializations
    }


    socketRef.current = io(Environment.ninePackUrl, {
      reconnection: true,
      reconnectionAttempts: 5,  // ✅ Set max reconnection attempts
      reconnectionDelay: 2000,   // ✅ Delay between reconnections
    });

    socketRef.current.on('connect', () => {
      socketRef.current.emit('join', `device-${token}`);
    });

    let batchData = []; 
    let batchTimer = null;

    socketRef.current.on('updateEvent', async (data) => {

      if (['workflow', 'workflow_step', 'workflow_step_choice'].includes(data[0]?.tableName)) {
        const tableName = data[0]?.tableName;
        const bulkData = tableName === 'workflow' ? [{ tableName: 'work_Flows', objects: data[0]?.objects }] : data;
        await insertOrReplaceBulkObjects(bulkData);
      } 
      else if (
        (data[0]?.operation === 'INSERT' && data[0]?.tableName === 'work_order_workflow') ||
        Array.isArray(data[0])
      ) {
        batchData.push(data);
        clearTimeout(batchTimer); // ✅ Clear previous timer before setting a new one
        batchTimer = setTimeout(() => {
          onUpdateEvent(batchData);
          batchData = [];
          batchTimer = null;
        }, 300);
      } 
      else if (data[0]?.operation === 'UPDATE' && data[0]?.tableName === 'work_order_workflow' && data.length === 1) {
        batchData.push(data);
        clearTimeout(batchTimer);
        batchTimer = setTimeout(() => {
          onUpdateEvent(batchData);
          batchData = [];
          batchTimer = null;
        }, 400);
      } 
      else {
        onUpdateEvent(data);
      }
    });

    socketRef.current.on('disconnect', () => {
      console.warn('Socket disconnected. Attempting to reconnect...');
      setTimeout(() => {
        if (!socketRef.current.connected) {
          initializeSocket(token); // ✅ Auto-reconnect after disconnect
        }
      }, 5000);
    });
  }, [onUpdateEvent]);

  const disconnectSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.off('updateEvent');
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => disconnectSocket(); // ✅ Cleanup socket on unmount
  }, [disconnectSocket]);

  return { initializeSocket, disconnectSocket };
};
