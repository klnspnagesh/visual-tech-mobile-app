// import React from 'react';
// import {StyleSheet, View} from 'react-native';
// import Pdf from 'react-native-pdf';

// const MyPDFViewer = ({navigation, route}) => {
//   return (
//     <View style={styles.container}>
//       <Pdf
//         trustAllCerts={false}
//         source={{
//           // uri: route.params.uri,
//           uri: route?.params?.uri.includes('base64')
//             ? route?.params?.uri
//             : `data:${
//                 route?.params?.file_type
//                   ? route?.params?.file_type
//                   : route?.params?.file_path
//               };base64,${route?.params?.uri}`,
//         }}
//         onLoadComplete={(numberOfPages, filePath) => {}}
//         onPageChanged={(page, numberOfPages) => {}}
//         onError={error => {}}
//         style={styles.pdfView}
//       />
//     </View>
//   );
// };

// export default MyPDFViewer;

// const styles = StyleSheet.create({
//   pdfView: {flex: 1},
//   container: {flex: 1},
// });



import { View, Text } from 'react-native'
import React from 'react'

const MyPDFViewer = () => {
  return (
    <View>
      <Text>Pdfview</Text>
    </View>
  )
}

export default MyPDFViewer