import {View, Text, StyleSheet} from 'react-native';
import React from 'react';
import Pdf from 'react-native-pdf';

const MyPDFViewer = ({navigation, route}) => {
  const base64Data = route?.params?.base64Data;

  const source = {
    uri: `data:application/pdf;base64,${base64Data}`,
  };

  return (
    <View style={styles.container}>
      <Pdf
        source={source}
        trustAllCerts={false}
        onLoadComplete={(numberOfPages, filePath) => {
          console.log(`Number of pages: ${numberOfPages}`);
        }}
        onPageChanged={(page, numberOfPages) => {
          console.log(`Current page: ${page}`);
        }}
        onError={error => {
          console.error(error);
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
