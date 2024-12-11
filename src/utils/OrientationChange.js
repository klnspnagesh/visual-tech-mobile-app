import React, {useEffect, useRef, useState} from 'react';
import {Dimensions} from 'react-native';
import Strings from './Strings';

// export function HandleModeChange(){
//     const [orientation,setOrientation] = React.useState(null);
//     const getOrientation = () => {
//         const { width, height } = Dimensions.get(Strings.WINDOW);
//         if (width > height) {
//           setOrientation(Strings.LANDSCAPE);
//         } else {
//           setOrientation(Strings.PORTRAIT);
//         }
//       };
//      React.useEffect(()=>{
//         const onOrientationChange = () => {
//             getOrientation();
//           };
//           // Add event listener
//           Dimensions.addEventListener(Strings.CHANGE, onOrientationChange);
//           // Initial orientation check
//           getOrientation();
//              },[orientation]);

//      return orientation;
//     }

export function HandleModeChange() {
  const [orientation, setOrientation] = useState(null);
  const orientationRef = useRef(null);

  const getOrientation = () => {
    const {width, height} = Dimensions.get(Strings.WINDOW);
    if (width > height) {
      orientationRef.current = Strings.LANDSCAPE;
    } else {
      orientationRef.current = Strings.PORTRAIT;
    }
    setOrientation(orientationRef.current);
  };

  useEffect(() => {
    const onOrientationChange = () => {
      getOrientation();
    };

    Dimensions.addEventListener(Strings.CHANGE, onOrientationChange);
    getOrientation(); // Initial orientation check

    return () => {
      Dimensions.removeEventListener(Strings.CHANGE, onOrientationChange);
    };
  }, []);

  return orientation;
}
