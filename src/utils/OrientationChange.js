import React from 'react';
import { Dimensions } from 'react-native';
import Strings from './Strings';

export function HandleModeChange(){
    const [orientation,setOrientation] = React.useState(null);
    const getOrientation = () => {
        const { width, height } = Dimensions.get(Strings.WINDOW);
        if (width > height) {
          setOrientation(Strings.LANDSCAPE);
        } else {
          setOrientation(Strings.PORTRAIT);
        }
      };
     React.useEffect(()=>{
        const onOrientationChange = () => {
            getOrientation();
          };
          // Add event listener
          Dimensions.addEventListener(Strings.CHANGE, onOrientationChange);
          // Initial orientation check
          getOrientation();
             },[orientation]);

     return orientation;
    }
