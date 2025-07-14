import { useEffect, useState } from 'react';
import { EventRegister } from 'react-native-event-listeners';
import { getIsWriting } from '../sqlDatabase/SqliteMainDb';

const useSyncLoader = () => {
  const [isWriting, setIsWriting] = useState(getIsWriting());

  useEffect(() => {
    const listener = EventRegister.addEventListener('write-status-change', (status) => {
      setIsWriting(status);
    });

    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, []);

  return isWriting;
};

export default useSyncLoader;
