import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  ModalPositions,
  IconSizes,
  IconNames,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH, DocumentPickerTabs} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {PostAttachMediaAsync} from '../../../services/WorkFlowService';
import {PickerTypes} from '../../../utils/constants';
import Loader from '../../../utils/Loader';

const AttachPickerModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  route,
  selectedStep,
  handleimg,
}) => {
  const {sono, custNo} = route.params;

  const [selectedDocument, setSelectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);

  const openDocumentPicker = async type => {
    try {
      let res;
      setLoading(true);
      switch (type) {
        case PickerTypes.PICKERIMAGE:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.images],
            allowMultiSelection: true,
          });
          break;
        case PickerTypes.CALENDER:
          break;
        case PickerTypes.LOCATION:
          break;
        case PickerTypes.PICKERAUDIO:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.audio],
          });
          break;
        case PickerTypes.PICKERVIDEO:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.video],
          });
          break;
        default:
          break;
      }
      if (res && Object.keys(res).length > 0) {
        console.log(res, Object.keys(res).length, '70line');
        // If multiple images were selected, iterate through each one
        for (const key in res) {
          if (res.hasOwnProperty(key)) {
            await PostAttachmentMedia(res[key]);
          }
        }
      }
      setSelectedDocument(res[0]);
      PostAttachmentMedia(res[0]);
      setLoading(false);
      closeModal();
    } catch (err) {
      setLoading(false);
    }
  };
  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };

  const PostAttachmentMedia = React.useCallback(
    async item => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const base64Content = await RNFS.readFile(item.uri, 'base64');

      const inpObj = {
        file_type: item.type,
        filename: item.name,
        content: base64Content,
        technician: JSON.parse(user),
        customer: custNo,
        workorder: sono,
        equipment: 0,
        workorder_workflow: selectedStep.work_order_workflow_id,
        workorder_step: selectedStep.workorder_step_id,
      };

      const res = await PostAttachMediaAsync(inpObj);
      if (res.success) {
        Alert.alert(Strings.ADDEDSUCCESS);
        handleimg(res?.data?.attachment);
      }
    },
    [
      custNo,
      sono,
      selectedStep.work_order_workflow_id,
      selectedStep.workorder_step_id,
      handleimg,
    ],
  );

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
            {loading ? (
              <Loader />
            ) : (
              <View>
                <View style={styles.mainView}>
                  <TouchableOpacity
                    onPress={() => {
                      openDocumentPicker(PickerTypes.PICKERIMAGE);
                    }}>
                    <View>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.GALLERYIMAGE}
                          color={Colors.PICKERIMAGE}
                          size={IconSizes.MEDIUM}
                        />
                      </View>
                      <Text style={styles.txtStyles}>{Strings.IMAGE}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      openDocumentPicker(DocumentPickerTabs.LOCATION)
                    }>
                    <View>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.LOCATION}
                          color={Colors.PICKERLOCATION}
                          size={IconSizes.MEDIUM}
                        />
                      </View>
                      <Text style={styles.txtStyles}>{Strings.LOCATION}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERVIDEO)}>
                    <View>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.YOUTUBE}
                          color={Colors.PICKERVIDEO}
                          size={IconSizes.MEDIUM}
                        />
                      </View>
                      <Text style={styles.txtStyles}>{Strings.VIDEO}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERAUDIO)}>
                    <View>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.MUSICALNOTE}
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
                          name={IconNames.CALENDAROUTLINE}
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
                          name={IconNames.CLIPBORDOUTLINE}
                          color={Colors.PICKERNOTES}
                          size={IconSizes.MEDIUM}
                        />
                      </View>
                      <Text style={styles.lstTxtStyle}>{Strings.NOTES}</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            )}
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
  txtStyles: {color: Colors.white, textAlign: alignProps.ITEMSCENTER},
  lstTxtStyle: {
    color: Colors.white,
    textAlign: alignProps.ITEMSCENTER,
    marginLeft: 20,
  },
});
export default AttachPickerModal;
