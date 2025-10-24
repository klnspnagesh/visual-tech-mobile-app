import { useEffect, useState } from 'react';
import Orientation from 'react-native-orientation-locker';
import Strings from './Strings';
import { useWindowDimensions } from 'react-native';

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

export function useOrientation() {
  const { width, height } = useWindowDimensions();
 
  const orientation = width > height ? Strings.LANDSCAPE : Strings.PORTRAIT;
console.log('dfdf', JSON.stringify(width))
  return orientation;
}