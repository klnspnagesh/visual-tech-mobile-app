import { useEffect, useState } from 'react';
import Orientation from 'react-native-orientation-locker';
import Strings from './Strings';

export function HandleModeChange() {
  const [orientation, setOrientation] = useState(Strings.PORTRAIT);

  useEffect(() => {
    // Get initial orientation
    Orientation.getOrientation((ori) => {
      if (ori.includes('LANDSCAPE')) {
        setOrientation(Strings.LANDSCAPE);
      } else {
        setOrientation(Strings.PORTRAIT);
      }
    });

    // Listen to orientation changes
    const listener = (ori) => {
      if (ori.includes('LANDSCAPE')) {
        setOrientation(Strings.LANDSCAPE);
      } else {
        setOrientation(Strings.PORTRAIT);
      }
    };

    Orientation.addOrientationListener(listener);

    // Cleanup
    return () => {
      Orientation.removeOrientationListener(listener);
    };
  }, []);

  console.log('Current orientation:', orientation);
  return orientation;
}
