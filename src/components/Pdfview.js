import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Pdf from 'react-native-pdf';

const MyPDFViewer = () => {
  return (
    <View style={styles.container}>
      <Pdf
        trustAllCerts={false}
        source={require('./DemoTest2.pdf')}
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
