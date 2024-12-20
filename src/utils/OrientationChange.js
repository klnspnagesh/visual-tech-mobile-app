import React, {useEffect, useRef, useState} from 'react';
import {Dimensions} from 'react-native';
import Strings from './Strings';

export function HandleModeChange() {
  const [orientation, setOrientation] = useState(Strings.PORTRAIT);
  const orientationRef = useRef(Strings.PORTRAIT);

  const getOrientation = () => {
    const {width, height} = Dimensions.get(Strings.WINDOW);
    const newOrientation =
      width > height ? Strings.LANDSCAPE : Strings.PORTRAIT;

    if (orientationRef.current !== newOrientation) {
      orientationRef.current = newOrientation;
      setOrientation(newOrientation);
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
    getOrientation();
    return () => {
      subscription.remove();
    };
  }, []);

  return orientation;
}
