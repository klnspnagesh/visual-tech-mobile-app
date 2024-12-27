import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import SvgQRCode from 'react-native-qrcode-svg';
import {captureRef} from 'react-native-view-shot';
import RNFS from 'react-native-fs';
import RNFetchBlob from 'rn-fetch-blob';
import Toast from 'react-native-simple-toast';
import { CameraRoll } from "@react-native-camera-roll/camera-roll";

// Adjust these imports based on your project structure
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';

// Define your static URL for QR code generation
// const Url =
// AZURE_SHAREURL +
// `#/WoDetails/${item.interfacenumber}/${item.Customer.id}/${User}/${encodedPass}/${Company}`;
const staticURL = 'https://qa-app.9packsoftware.com/#/ImageShare'; // Replace with your actual static URL

const QRGenerateModal = ({isVisible, requestClose, close, url}) => {
  const qrRef = useRef(null);
  const [qrCodeValue, setQRCodeValue] = useState('');
  const [qrCodeCount, setQRCodeCount] = useState(1); // Initialize count state
  const uniqueQRName = `staticURLQR_${qrCodeCount}`; // Generate unique name

  const downloadQRCode = async () => {
    try {
      const uri = await captureRef(qrRef, {
        format: 'png',
        quality: 1.0,
      });
  
      const path = `${RNFS.PicturesDirectoryPath}/${uniqueQRName}.png`;
      
      // For Android
      if (Platform.OS === 'android') {
        await RNFS.moveFile(uri, path);
  
        // Trigger the media scanner
        await RNFetchBlob.fs.scanFile([{ path: path, mime: 'image/png' }]);
        Toast.showWithGravity(
          'File downloaded successfully.',
          Toast.LONG,
          Toast.TOP,
        );
  
        // Increment count after successful download
        setQRCodeCount(prevCount => prevCount + 1);
  
        requestClose();
        close();
      }
      // For iOS
      else if (Platform.OS === 'ios') {
        await CameraRoll.save(uri, { type: 'photo' });
        Toast.showWithGravity(
          'File downloaded successfully.',
          Toast.LONG,
          Toast.TOP,
        );
  
        // Increment count after successful download
        setQRCodeCount(prevCount => prevCount + 1);
  
        requestClose();
        close();
      }
    } catch (error) {
      console.error('Error downloading QR code:', error);
      Toast.showWithGravity('Download failed.', Toast.LONG, Toast.TOP);
      requestClose();
    }
  };

  const closeModal = () => {
    requestClose();
    // close();
  };

  React.useEffect(() => {
    setQRCodeValue(url);
  }, []);
  return (
    <Modal
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      visible={isVisible}
      onRequestClose={closeModal}>
      <TouchableOpacity style={styles.maindateView} onPress={closeModal}>
        <View style={styles.mainView}>
          <View style={styles.modalView}>
            <View ref={qrRef} style={styles.qrImageView}>
              {/* Display the QR code */}
              <SvgQRCode value={qrCodeValue} size={200} />
            </View>
            <View style={styles.buttonsView}>
              <TouchableOpacity style={styles.btnView} onPress={closeModal}>
                <Text style={styles.textStyle}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnView} onPress={downloadQRCode}>
                <Text style={styles.textStyle}>Download</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  maindateView: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
  },
  mainView: {
    width: (WINDOWWIDTH * 90) / 100,
    height: 260,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    width: (WINDOWWIDTH * 90) / 100,
    height: 260,
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-around',
  },
  qrImageView: {
    width: '95%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  buttonsView: {
    flexDirection: 'row',
    width: '95%',
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  btnView: {
    width: '45%',
    backgroundColor: Colors.blue7,
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  textStyle: {
    color: Colors.white,
  },
});

export default QRGenerateModal;
