import React from 'react';
import { Dimensions } from 'react-native';

export function HandleModeChange(){
    const [orientation,setOrientation] = React.useState(null);
    const getOrientation = () => {
        const { width, height } = Dimensions.get('window');
        if (width > height) {
          setOrientation('LANDSCAPE');
        } else {
          setOrientation('PORTRAIT');
        }
      };
     React.useEffect(()=>{
        const onOrientationChange = () => {
            getOrientation();
          };
          // Add event listener
          Dimensions.addEventListener('change', onOrientationChange);
          // Initial orientation check
          getOrientation();
             },[orientation]);

     return orientation;
    }
