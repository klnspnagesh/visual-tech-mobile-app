import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import { FlexProps, alignProps,JustifyContentProps } from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import { WINDOWWIDTH } from '../../../utils/constants';
import Strings from '../../../utils/Strings';

const AttachPickerModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  nvaigation,
}) => {
  const [selectedDocument, setSelectedDocument] = React.useState(null);

  const openDocumentPicker = async type => {
    try {
      let res;
      switch (type) {
        case 'image':
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.images],
          });
          break;
        case 'calendar':
          break;
        case 'location':
          break;
        case 'audio':
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.audio],
          });
          break;
        case 'video':
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.video],
          });
          break;
        default:
          break;
      }
      console.log(res, 'hi');
      setSelectedDocument(res);
      closeModal();
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        // console.log('User cancelled document picking');
      } else {
        // console.log('Error occurred while picking document:', err);
      }
    }
  };

  const closeModal = () => {
    handleAttachPickerModal;
  };
  return (
    <View>
      <Modal
        visible={handleAttachPickerCloseModal}
        transparent={true}
        animationType="fade">
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          <View style={styles.modalContent}>
            <View style={styles.mainView}>
              <TouchableOpacity onPress={() => openDocumentPicker('image')}>
                <View>
                  <View style={styles.viewStyles}/>
                  <Text style={styles.txtStyles}>{Strings.IMAGE}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => openDocumentPicker('location')}>
                <View>
                  <View style={styles.viewStyles}/>
                  <Text style={styles.txtStyles}>{Strings.LOCATION}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => openDocumentPicker('video')}>
                <View>
                  <View style={styles.viewStyles}/>
                  <Text style={styles.txtStyles}>{Strings.VIDEO}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => openDocumentPicker('audio')}>
                <View>
                  <View style={styles.viewStyles}/>
                  <Text style={styles.txtStyles}>{Strings.AUDIO}</Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.SecondmainView}>
              <TouchableOpacity>
                <View>
                  <View style={styles.view2Styles}/>
                  <Text style={styles.txtStyles}>{Strings.CALENDER}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity>
                <View>
                  <View style={styles.SecondviewStyles}/>
                  <Text style={styles.lstTxtStyle}>{Strings.NOTES}</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  modalContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    backgroundColor: Colors.modalbgColor,
  },
  modalContent: {
    backgroundColor: Colors.PickerbgColor,
    height: 200,
    width: WINDOWWIDTH,
    paddingHorizontal: 20,
    // padding: 20,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  viewStyles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 30,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
  },
  view2Styles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 20,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
  },
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  SecondmainView: {
    flexDirection:FlexProps.DIRECTIONROW,
    paddingHorizontal: 20,
  },
  SecondviewStyles: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 20,
    height: 50,
    width: 50,
    backgroundColor: Colors.black3,
    borderRadius: 25,
    marginLeft: 20,
  },
  txtStyles: {color: Colors.white, textAlign: 'center'},
  lstTxtStyle: {color: Colors.white, textAlign: 'center', marginLeft: 20},
});
export default AttachPickerModal;
