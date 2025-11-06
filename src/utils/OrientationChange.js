import { useEffect, useState, createContext, useContext, } from 'react';
import Orientation from 'react-native-orientation-locker';
import Strings from './Strings';
const OrientationContext = createContext(Strings.PORTRAIT);

export const OrientationProvider = ({ children }) => {
  const [orientation, setOrientation] = useState(Strings.PORTRAIT);

  useEffect(() => {
    const update = (ori) => {
      setOrientation(ori.includes('LANDSCAPE') ? Strings.LANDSCAPE : Strings.PORTRAIT);
    };
    Orientation.getOrientation(update);
    Orientation.addOrientationListener(update);
    return () => Orientation.removeOrientationListener(update);
  }, []);

  return (
    <OrientationContext.Provider value={orientation}>
      {children}
    </OrientationContext.Provider>
  );
};

export const HandleModeChange = () => useContext(OrientationContext);

