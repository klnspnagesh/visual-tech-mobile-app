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

      socketRef.current.on('updateEvent', data => {
        console.log(data, 'Socket data received');
        onUpdateEvent(data); // Trigger the provided callback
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
