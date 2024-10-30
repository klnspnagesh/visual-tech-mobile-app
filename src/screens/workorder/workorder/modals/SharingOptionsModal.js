import {
  Modal,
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
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';
import QRGenerateModal from './QRGenerateModal';
import {shareFun} from '../../../../services/WorkOrderService';

const SharingOptionsModal = ({visible, close, url, item}) => {
  const [qrModal, setQRModal] = React.useState(false);

  const generateQRFun = () => {
    setQRModal(!qrModal);
  };
  const generateCustomQRFun = () => {
    setQRModal(!qrModal);
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={visible}
        onRequestClose={close}>
        <TouchableOpacity style={styles.maindateView} onPress={close}>
          <TouchableWithoutFeedback>
            <View style={styles.mainView}>
              <View style={styles.modalView}>
                {/* <Text style={styles.SharelinkTextinput}> {url}</Text> */}
                <TextInput editable={false} style={styles.SharelinkTextinput}>
                  {url}
                </TextInput>
                <View style={styles.buttonsView}>
                  <TouchableOpacity
                    style={styles.btnView}
                    onPress={() => shareFun(item)}>
                    <Text style={styles.textStyle}>Quick Share</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnView}
                    onPress={generateQRFun}>
                    <Text style={styles.textStyle}>Generate QR Code</Text>
                  </TouchableOpacity>
                </View>
                {/* <View style={{marginTop: 5}}>
                  <TouchableOpacity
                    style={styles.btnView}
                    onPress={generateCustomQRFun}>
                    <Text style={styles.textStyle}>
                      Generate custom QR Code
                    </Text>
                  </TouchableOpacity>
                </View> */}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
        {url.length > 0 && (
        <QRGenerateModal
          isVisible={qrModal}
          requestClose={() => setQRModal(false)}
          url={url}
          close={close}
        />
      )}
      </Modal>
     
    </View>
  );
};

export default SharingOptionsModal;

const styles = StyleSheet.create({
  maindateView: {
    flex: 1,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
  },
  mainView: {
    width: (WINDOWWIDTH * 90) / 100,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    width: (WINDOWWIDTH * 90) / 100,
    height: 150,
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-around',
  },
  SharelinkTextinput: {
    borderColor: Colors.black2,
    borderWidth: 1,
    borderRadius: 8,

    // backgroundColor: Colors.bgColor,
    width: '95%',
    alignSelf: 'center',
    height: 40,
    paddingLeft: 10,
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
