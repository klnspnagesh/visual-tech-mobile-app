import React from 'react';
import {View, Image} from 'react-native';
import LoginStyles from '../../screens/login/LoginStyles';
import {HandleModeChange} from '../../utils/OrientationChange';

export default function LoginHeader(isLandscape) {
  let orientation = HandleModeChange();
  return (
    <View
      style={
        isLandscape
          ? LoginStyles.logoContainerPin
          : LoginStyles.logoContainer(orientation)
      }>
      <Image
        source={require('../../assets/Images/nlogo1.png')}
        style={
          isLandscape
            ? LoginStyles.logoImgPin
            : LoginStyles.logoImg(orientation)
        }
      />
    </View>
  );
}

// import React from 'react';
// import {View, Image} from 'react-native';
// import LoginStyles from '../../screens/login/LoginStyles';
// import { HandleModeChange } from '../../utils/OrientationChange';
// import Colors from '../../utils/Colors';

// export default function LoginHeader(isLandscape) {
//   let orientation = HandleModeChange();
//   return (
//     <View style={isLandscape ? LoginStyles.logoContainerPin : LoginStyles.logoContainer(orientation)}>
//       <View style={{
//         height:135,
//         width:135,
//         backgroundColor:Colors.blue7,
//         borderRadius:67.5,
//         borderColor:'white',
//         borderWidth:4,
//         display:'flex',
//         position:'absolute',
//         zIndex:100,
//         bottom:-67.5,
//       }}>
//       <Image
//         source={require('../../assets/Images/nlogo1.png')}
//         style={isLandscape ? LoginStyles.logoImgPin : LoginStyles.logoImg(orientation)}
//       />
//       </View>
//     </View>
//   );
// }
