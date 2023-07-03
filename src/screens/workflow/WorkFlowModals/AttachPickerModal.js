import React from 'react';
import {View, Modal, TouchableOpacity, Text, StyleSheet} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  ModalPositions,
  IconSizes,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH, DocumentPickerTabs} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';

const AttachPickerModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  nvaigation,
  route
}) => {
  // console.log(route.params.sono,'picket')
  const {sono, custNo, customerName, jobStatus} = route.params;


  const [selectedDocument, setSelectedDocument] = React.useState(null);

  const openDocumentPicker = async type => {
    try {
      let res;
      switch (type) {
        case DocumentPickerTabs.IMAGE:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.images],
          });
          break;
        case DocumentPickerTabs.CALENDER:
          break;
        case DocumentPickerTabs.LOCATION:
          break;
        case DocumentPickerTabs.AUDIO:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.audio],
          });
          break;
        case DocumentPickerTabs.VIDEO:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.video],
          });
          break;
        default:
          break;
      }
      setSelectedDocument(res);
      console.log(res);
      closeModal();
    } catch (err) {}
  };

  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };

//for post api we require  "file_type": "string",
  // "filename": "string",
  // "content": "string",
  // "technician": {},
  // "customer": {},
  // "workorder": {},
  // "equipment": {},
  // "workflow": {},
  // "step": {}





  return (
    <View>
      <Modal
        visible={handleAttachPickerCloseModal}
        transparent={true}
        animationType={ModalPositions.FADE}>
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          <View style={styles.modalContent}>
            <View style={styles.mainView}>
              <TouchableOpacity
                onPress={() =>{openDocumentPicker(DocumentPickerTabs.IMAGE),closeModal()}}>
                <View>
                  <View style={styles.viewStyles}>
                    <Icon
                      name={'image'}
                      color={Colors.PICKERIMAGE}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
                  <Text style={styles.txtStyles}>{Strings.IMAGE}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openDocumentPicker(DocumentPickerTabs.LOCATION)}>
                <View>
                  <View style={styles.viewStyles}>
                    <Icon
                      name={'location'}
                      color={Colors.PICKERLOCATION}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
                  <Text style={styles.txtStyles}>{Strings.LOCATION}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openDocumentPicker(DocumentPickerTabs.VIDEO)}>
                <View>
                  <View style={styles.viewStyles}>
                    <Icon
                      name={'logo-youtube'}
                      color={Colors.PICKERVIDEO}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
                  <Text style={styles.txtStyles}>{Strings.VIDEO}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openDocumentPicker(DocumentPickerTabs.AUDIO)}>
                <View>
                  <View style={styles.viewStyles}>
                    <Icon
                      name={'musical-note'}
                      color={Colors.PICKERAUDIO}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
                  <Text style={styles.txtStyles}>{Strings.AUDIO}</Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.SecondmainView}>
              <TouchableOpacity>
                <View>
                  <View style={styles.view2Styles}>
                    <Icon
                      name={'calendar-outline'}
                      color={Colors.PICKERCALENDER}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
                  <Text style={styles.txtStyles}>{Strings.CALENDER}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity>
                <View>
                  <View style={styles.SecondviewStyles}>
                    <Icon
                      name={'clipboard-outline'}
                      color={Colors.PICKERNOTES}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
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
    flexDirection: FlexProps.DIRECTIONROW,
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
