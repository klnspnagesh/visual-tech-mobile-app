import {
  Modal,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React from 'react';
import {alignProps, ModalPositions} from '../../../../utils/Values';
import {SelectDateModalStyles} from './SelectDateModalStyles';
import SvgQRCode from 'react-native-qrcode-svg';
import {captureRef} from 'react-native-view-shot';
import RNFS from 'react-native-fs';
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';
import RNFetchBlob from 'rn-fetch-blob';
import Toast from 'react-native-simple-toast';

const QRGenerateModal = ({isVisible, requestClose, url, close}) => {
  const qrRef = React.useRef();
  const urlSplit = url.split('/');
  const uniqueQRName = urlSplit[3] + urlSplit[4];

  const downloadQRCode = async () => {
    try {
      const uri = await captureRef(qrRef, {
        format: 'png',
        quality: 1.0,
      });

      const path = `${RNFS.PicturesDirectoryPath}/${uniqueQRName}.png`;
      await RNFS.moveFile(uri, path);

      console.log('QR code saved to:', path);

      // Trigger the media scanner
      if (Platform.OS === 'android') {
        RNFetchBlob.fs
          .scanFile([{path: path, mime: 'image/png'}])
          .then(() => {
            Toast.showWithGravity(
              'File downloaded successfully.',
              Toast.LONG,
              Toast.TOP,
            );
            console.log('File downloaded successfully');
            requestClose();
            close();
          })
          .catch(err => {
            console.error('File scan error:', err);
          });
      }
    } catch (error) {
      console.error('Error downloading QR code:', error);
      Toast.showWithGravity('Download falied.', Toast.LONG, Toast.TOP);
      requestClose();
    }
  };

  const closeModal = () => {
    console.log('jdfjsdjdlfk');
    requestClose();
    close();
  };
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}
        onRequestClose={closeModal}>
        <TouchableOpacity style={styles.maindateView} onPress={closeModal}>
          <View>
            <TouchableWithoutFeedback>
              <View style={styles.mainView}>
                <View style={styles.modalView}>
                  <View ref={qrRef} style={styles.qrImageView}>
                    <SvgQRCode value={url} size={200} />
                  </View>
                  <View style={styles.buttonsView}>
                    <TouchableOpacity
                      style={styles.btnView}
                      onPress={closeModal}>
                      <Text style={styles.textStyle}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnView}
                      onPress={downloadQRCode}>
                      <Text style={styles.textStyle}>Download</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default QRGenerateModal;

const styles = StyleSheet.create({
  maindateView: {
    flex: 1,
    alignItems: alignProps.ITEMSCENTER,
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
  SharelinkTextinput: {
    borderColor: Colors.black2,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: Colors.bgColor,
    width: '95%',
    alignSelf: 'center',
    height: 40,
    paddingLeft: 10,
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
