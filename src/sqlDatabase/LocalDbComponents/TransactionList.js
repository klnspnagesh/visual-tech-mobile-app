import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  PermissionsAndroid,
} from 'react-native';
import JSONTree from 'react-native-json-tree';
import RNFS from 'react-native-fs';

const TransactionList = ({item}) => {
  const [modalVisible, setModalVisible] = React.useState(false);
  const [modalData, setModalData] = React.useState(null);

  // Sample data for demonstration

  const handleDataOpenModal = () => {
    if (item.transaction_data) {
      setModalData(item.transaction_data);
      setModalVisible(true);
    } else {
      Alert.alert('There is no data to display.');
    }
  };

  // Function to close the modal
  const handleModalClose = () => {
    setModalVisible(false);
  };

  const handleDownload = async () => {
    Alert.alert('inside');
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        {
          title: 'Storage Permission Required',
          message: 'This app needs access to your storage to download files.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        const path = RNFS.DownloadDirectoryPath + '/modalData.json';
        await RNFS.writeFile(path, modalData, 'utf8');
        Alert.alert('saved');
        console.log('File saved successfully:', path);

        // Optional: Log the contents of the saved file for verification
        const fileContents = await RNFS.readFile(path, 'utf8');
        console.log('Saved file contents:', fileContents);
      } else {
        console.log('Storage permission denied');
      }
    } catch (error) {
      console.error('Error saving file:', error);
    }
  };
  return (
    <View style={[styles.row, styles.header]}>
      <View style={styles.maincell}>
        <Text>{item.transaction_id}</Text>
      </View>
      <View style={styles.maincell}>
        <Text>{item.table_name}</Text>
      </View>
      <View style={styles.maincell}>
        <Text>{item.server_sync}</Text>
      </View>

      <View style={styles.maincell}>
        <Text>{item.transaction_type}</Text>
      </View>
      <View style={styles.maincell}>
        <Text>{item.col4}</Text>
      </View>
      <TouchableOpacity onPress={handleDataOpenModal}>
        <Text style={styles.maincelldata}>Data</Text>
      </TouchableOpacity>
      {/* <Text style={styles.maincell}>{item.transaction_data}</Text> */}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleModalClose}>
        <View style={{flex: 1}}>
          <View style={styles.modalContainer}>
            {/* <Text style={styles.modalText}>{modalData}</Text> */}
            <JSONTree
              data={JSON.parse(modalData)}
              style={{
                backgroundColor: 'red', // Set background color to red
                padding: 10, // Optional: Add padding for better readability
              }}
            />
            <TouchableOpacity
              onPress={handleModalClose}
              style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleDownload}>
              <Text style={styles.closeButtonText}>Download</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    borderWidth: 0.5,
    width: 120,
    // borderColor: '#000',
  },
  cell: {
    // flex: 1,
    textAlign: 'center',
    width: 120,

    // padding: 4,
    // borderWidth: 1,
    // borderColor: '#000',
  },
  maincell: {
    // flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: 120,
    borderWidth: 0.5,

    // padding: 4,
    // borderWidth: 1,
    // borderColor: '#000',
  },
  maincelldata: {
    // flex: 1,
    height: 40,
    textAlign: 'center',
    width: 120,
    borderWidth: 0.5,

    // padding: 4,
    // borderWidth: 1,
    // borderColor: '#000',
  },
  header: {
    // backgroundColor: '#f0f0f0',
    // borderTopWidth: 1,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 20,
  },
  modalText: {
    textAlign: 'center',
    fontSize: 18,
    // backgroundColor: '#fff',
    // padding: 10,
  },
  closeButton: {
    marginTop: 20,
    padding: 10,
    backgroundColor: 'blue',
    borderRadius: 5,
  },
  closeButtonText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
  },
});

export default TransactionList;
