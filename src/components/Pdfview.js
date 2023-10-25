import React from 'react';
import {StyleSheet, View} from 'react-native';
import Pdf from 'react-native-pdf';

const MyPDFViewer = ({navigation, route}) => {
  return (
    <View style={styles.container}>
      <Pdf
        trustAllCerts={false}
        source={{
          uri: `data:application/pdf;base64,${
            route.params.uri.includes(':pdf')
              ? route.params.uri.split(',').pop()
              : route.params.uri
          }`,
        }}
        onLoadComplete={(numberOfPages, filePath) => {
          console.log(`number of pages: ${numberOfPages}`);
        }}
        onPageChanged={(page, numberOfPages) => {
          console.log(`current page: ${page}`);
        }}
        onError={error => {
          console.log(error);
        }}
        style={styles.pdfView}
      />
    </View>
  );
};

export default MyPDFViewer;

const styles = StyleSheet.create({
  pdfView: {flex: 1},
  container: {flex: 1},
});
