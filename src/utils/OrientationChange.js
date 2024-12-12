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
  const [orientation, setOrientation] = useState(Strings.PORTRAIT); // Default orientation
  const orientationRef = useRef(Strings.PORTRAIT);

  const getOrientation = () => {
    const {width, height} = Dimensions.get(Strings.WINDOW);
    const newOrientation =
      width > height ? Strings.LANDSCAPE : Strings.PORTRAIT;

    if (orientationRef.current !== newOrientation) {
      orientationRef.current = newOrientation;
      setOrientation(newOrientation); // Update only if the orientation changes
    }
  };

  useEffect(() => {
    const handleOrientationChange = () => {
      getOrientation();
    };

    const subscription = Dimensions.addEventListener(
      Strings.CHANGE,
      handleOrientationChange,
    );
    getOrientation(); // Initial check

    return () => {
      subscription.remove();
    };
  }, []);

  return orientation;
}
