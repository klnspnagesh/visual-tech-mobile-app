import {View, Text} from 'react-native';
import React from 'react';

const MyPDFViewer = () => {
  return (
    <View style={styles.container}>
      <Pdf
        trustAllCerts={false}
        source={{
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
        onError={error => {}}
        style={styles.pdfView}
      />
    </View>
  );
};

export default MyPDFViewer;
