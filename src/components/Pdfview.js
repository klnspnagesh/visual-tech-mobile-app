import React from 'react';
import {StyleSheet, View} from 'react-native';
import Pdf from 'react-native-pdf';

const MyPDFViewer = ({navigation, route}) => {
  console.log(
    route?.params?.uri.includes('base64')
      ? route?.params?.uri
      : `data:${
          route?.params?.file_type
            ? route?.params?.file_type
            : route?.params?.file_path
        };base64,${route?.params?.uri}`,
    'line7',
  );
  return (
    <View style={styles.container}>
      <Pdf
        trustAllCerts={false}
        source={{
          // uri: route.params.uri,
          uri: route?.params?.uri.includes('base64')
            ? route?.params?.uri
            : `data:${
                route?.params?.file_type
                  ? route?.params?.file_type
                  : route?.params?.file_path
              };base64,${route?.params?.uri}`,
        }}
        onLoadComplete={(numberOfPages, filePath) => {}}
        onPageChanged={(page, numberOfPages) => {}}
        onError={error => {
          console.log(error, 'pdferror');
        }}
        style={styles.pdfView}
      />
      {/* workOrderAttachImage?.attachment
      ? `data:${workOrderAttachImage?.file_type};base64,${workOrderAttachImage?.attachment}`
      : activeObject.thumbnail */}
    </View>
  );
};

export default MyPDFViewer;

const styles = StyleSheet.create({
  pdfView: {flex: 1},
  container: {flex: 1},
});
