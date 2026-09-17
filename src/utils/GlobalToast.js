import React, {useEffect, useRef, useState} from 'react';
import Toast from './Toast';

let showFn = null;

export const showGlobalToast = message => {
  showFn?.(message);
};

export const GlobalToastHost = () => {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const hideTimer = useRef(null);

  useEffect(() => {
    showFn = msg => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setMessage(msg);
      setVisible(true);
      hideTimer.current = setTimeout(() => setVisible(false), 3000);
    };
    return () => {
      showFn = null;
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  return <Toast visible={visible} message={message} />;
};
