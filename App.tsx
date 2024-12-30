// import React from 'react';
// import Navigation from './src/navigation/Navigation';
// import {LogBox} from 'react-native';
// import {FontSizeProvider} from './src/components/FontSizeContext';
// import { WorkOrderProvider } from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
// // import Toast from 'react-native-toast-message';
// // import SplashScreen from 'react-native-splash-screen'

// export default function App() {
//   LogBox.ignoreAllLogs();

//   // useEffect(()=>{
//   //   SplashScreen.hide();
//   // },[]);

//   return (
//     <FontSizeProvider>
//       <WorkOrderProvider>
//       <Navigation />
//       {/* <Toast/> */}

//       </WorkOrderProvider>
//     </FontSizeProvider>
//   );
// }



import React from 'react';
import Navigation from './src/navigation/Navigation';
import {LogBox} from 'react-native';
import {FontSizeProvider} from './src/components/FontSizeContext';
import { WorkOrderProvider } from './src/screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
// import Toast from 'react-native-toast-message';
// import SplashScreen from 'react-native-splash-screen'

function App(): React.JSX.Element {
    LogBox.ignoreAllLogs();
  return (
      <FontSizeProvider>
      <WorkOrderProvider>
      <Navigation />
      {/* <Toast/> */}

      </WorkOrderProvider>
    </FontSizeProvider>
  );
}

export default App;



