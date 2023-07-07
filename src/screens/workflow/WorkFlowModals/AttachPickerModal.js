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
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH, DocumentPickerTabs} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {PostAttachMediaAsync} from '../../../services/WorkFlowService';
import {TOP_TABS_NAVIGATION, WORK_FLOW} from '../../../utils/constants';

const AttachPickerModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  navigation,
  route,
  selectedStep,
}) => {
  const {sono, custNo} = route.params;
  console.log(selectedStep, 'testtt');

  console.log(sono, custNo, 'picket');

  const [selectedDocument, setSelectedDocument] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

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
      console.log(res, 'jiji');
      setSelectedDocument(res[0]);
      // PostAttachMediaAsync
      // console.log(selectedDocument, 'hi');
      PostAttachmentMedia(res[0]);
      closeModal();
    } catch (err) {}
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
      console.log(base64Content, 'image');

      const inpObj = {
        file_type: item.type,
        filename: item.name,
        content: base64Content,
        technician: user,
        customer: custNo,
        workorder: sono,
        equipment: 0,
        workorder_workflow: selectedStep.work_order_workflow_id,
        workorder_step: selectedStep.workorder_step_id,
      };
      // {
      //   filename: item.name,
      //   content: base64Content,
      //   technician: user,
      //   customer: custNo,
      //   workorder: sono,
      //   equipment: 0,
      //   workorder_workflow: selectedStep.work_order_workflow_id,
      //   workorder_step: selectedStep.workorder_step_id,
      // };
      console.log(inpObj, 'InputObject');
      setLoading(true);
      const res = await PostAttachMediaAsync(inpObj);
      console.log(res, 'output');

      if (res.success) {
        Alert.alert('Added Successfully');
        navigation.navigate(TOP_TABS_NAVIGATION, {
          sono: route.params.sono,
          custNo: route.params.custNo,
          customerName: route.params.customerName,
          jobStatus: route.params.jobStatus,
          screenName: Strings.WORKFLOW,
          status: 'attachmentadded',
        });
      }

      // if (res.success) {
      //   Alert.alert('Added Successfully');
      //   reloadPage();
      // }
    },
    [
      custNo,
      sono,
      selectedStep.work_order_workflow_id,
      selectedStep.workorder_step_id,
      navigation,
      route.params.sono,
      route.params.custNo,
      route.params.customerName,
      route.params.jobStatus,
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
            <View style={styles.mainView}>
              <TouchableOpacity
                onPress={() => {
                  openDocumentPicker(DocumentPickerTabs.IMAGE);
                }}>
                <View>
                  <View style={styles.viewStyles}>
                    <Icon
                      name={'image'}
                      color={Colors.PICKERIMAGE}
                      size={IconSizes.MEDIUM}
                    />
                  </View>
                  <Text style={styles.txtStyles}>hiii</Text>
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
