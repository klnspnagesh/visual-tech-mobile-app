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
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WINDOWWIDTH, notesTagsTypes} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {PostAttachMediaAsync} from '../../../services/WorkFlowService';
import {PickerTypes} from '../../../utils/constants';
import Loader from '../../../utils/Loader';

import insertattachmentlistFn from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {Image, Video} from 'react-native-compressor';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {storeLocalDeviceAttachments} from '../../../services/LocalDeviceStorage';
import {
  compressImagefun,
  compressVideoFun,
  originalImageCompressFun,
  originalVideoCompressFun,
} from '../../../components/organisms/CompressFunction';
import moment from 'moment';
import {useFontSize} from '../../../components/FontSizeContext';
import {generateUuidGlobal, Uuid} from '../../../services/Uuid';
import useIsConnected from '../../../components/atoms/useIsConnected';
// import RNFetchBlob from 'rn-fetch-blob';
// import {compressImagefun} from '../../../components/organisms/CompressFunction';
// import Loginstyles from '../../login/LoginStyles';

const AttachPickerModal = ({
  handleAttachPickerModal,
  handleAttachPickerCloseModal,
  route,
  selectedStep,
  handleimg,
  handleMediaImg,
  mediapicker,
  handleNextPageNavigation,
  handleVideoPageNavigation,
  reference_id,
  reference_type,
  wonum,
  attachmentPicker,
}) => {
  console.log(route, 'lineaksjdh');
  const {sono, custNo} = route?.params;
  console.log(route, 'bhvgcdt7yuhjgftuyh0987654');
  console.log(reference_type, 'bhvgcdt7yuhjgftuyh0987654');
  console.log(wonum, 'bhvgcdt7yuhjgftuyh0987654');
  const {fontSize, iconSize} = useFontSize();
  const [selectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const uuid_id = Uuid();
  const isConnected = useIsConnected();

  const openDocumentPicker = async type => {
    const companyId = await getUserFromStorageAsync('companyId');
    // const user = await getUserFromStorageAsync(Strings.EMPID);
    try {
      let res;
      switch (type) {
        case PickerTypes.PICKERIMAGE:
          handleNextPageNavigation();
          break;
        case PickerTypes.DOCUMENT:
          // setLoading(true);
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.allFiles],
            copyTo: 'documentDirectory',
          });
          // Alert.alert('clicked');
          PostAttachmentMedia(res[0], companyId);
          break;
        case PickerTypes.PICKERAUDIO:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.audio],
            copyTo: 'documentDirectory',
          });

          PostAttachmentMedia(res[0], companyId);
          break;
        case PickerTypes.PICKERVIDEO:
          handleVideoPageNavigation();
          break;
        default:
          break;
      }
    } catch (err) {
      // setLoading(false);
    }
  };
  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };

  const PostAttachmentMedia = async (item, companyId) => {
    const uuidNo = await generateUuidGlobal();
    try {
      setLoading(true);
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const internet = await InternetConnectionCheck();
      let base64Content = '';
      let base64Content_original = '';
      let compressedUri = '';
      let Original_compressedUri = '';
      if (item.type.includes('image/')) {
        base64Content = await compressImagefun(item.fileCopyUri);
        base64Content_original = await originalImageCompressFun(
          item.fileCopyUri,
        );
      } else if (item.type.includes('video/')) {
        base64Content = await compressVideoFun(item.fileCopyUri);
        base64Content_original = await originalVideoCompressFun(
          item.fileCopyUri,
        );
      } else {
        try {
          base64Content = await RNFS.readFile(item.uri, 'base64');
          // base64Content_original = await RNFS.readFile(item.uri, 'base64');
        } catch (error) {}
      }
      console.log(sono, 'lineamsdahsg');
      const localinpObj = {
        file_type: item.type,
        filename: selectedStep?.workorder_step_id + '_' + item.name,
        content:
          item.fileCopyUri.includes('.doc') ||
          item.fileCopyUri.includes('.xls') ||
          item.fileCopyUri.includes('.txt')
            ? item.fileCopyUri
            : item.uri,
        technician: JSON.parse(user),
        customer: custNo,
        workorder: sono,
        equipment: 0,
        workorder_workflow: selectedStep?.work_order_workflow_id,
        workorder_step: selectedStep?.workorder_step_id,
        file_path: item.fileCopyUri,
        compressed_uri:
          !item.type.includes('application/') && base64Content?.compressedUri,
      };

      let localfileattachmentscompressed = '';
      if (!item.type.includes('application/')) {
        localfileattachmentscompressed = await storeLocalDeviceAttachments(
          localinpObj.filename,
          base64Content?.compressedUri,
        );
      }

      // await insertattachmentlistFn(
      //   selectedStep,
      //   localinpObj,
      //   localinpObj.file_path,
      //   localinpObj.compressed_uri,
      //   companyId,
      // );

      // const inpObj = {
      //   file_type: item?.type,
      //   filename: selectedStep.workorder_step_id + '_' + item.name,
      //   content: base64Content?.base64 ? base64Content?.base64 : base64Content,
      //   technician: JSON.parse(user),
      //   customer: custNo,
      //   workorder: sono,
      //   equipment: 0,
      //   workorder_workflow: selectedStep?.work_order_workflow_id,
      //   workorder_step: selectedStep?.workorder_step_id,
      //   content_original: base64Content_original?.base64_original
      //     ? base64Content_original?.base64_original
      //     : '',
      // };

      const inpObj = {
        file_type: item?.type,
        // filename: uuid_id + '_' + item.name,
        filename: selectedStep?.workorder_step_id
          ? selectedStep.workorder_step_id + '_' + item.name
          : selectedStep?.equipmentId
          ? selectedStep.equipmentId + '_' + item.name
          : reference_id + '_' + item.name,
        content: base64Content?.base64 ? base64Content?.base64 : base64Content,
        work_order_id: sono ? sono : wonum,
        reference_id: selectedStep?.workorder_step_id
          ? selectedStep.workorder_step_id
          : selectedStep?.equipmentId
          ? selectedStep.equipmentId
          : reference_id,
        // reference_type: notesTagsTypes.work_order_step ? notesTagsTypes.work_order_step : reference_type,
        reference_type:
          wonum !== undefined && sono === undefined
            ? reference_type
            : selectedStep?.equipmentId
            ? notesTagsTypes.equipment
            : notesTagsTypes.work_order_step,
        content_original: base64Content_original?.base64_original
          ? base64Content_original?.base64_original
          : '',
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: isConnected,
      };

      console.log(inpObj, 'missssssssssssssss9876543');
      let img = {
        thumbnail: `data:${inpObj.file_type};base64,${inpObj.content}`,
        thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content_original}`,
        'thumbnail-name': inpObj.filename,
        filename: inpObj.filename,
        file_path: item.fileCopyUri,
        original_file_path: item.fileCopyUri,
        file_type: inpObj?.file_type,
      };
      // if (internet) {
      //   const res = await PostAttachMediaAsync(inpObj);
      //   if (res.success) {
      mediapicker === 'true' && handleMediaImg(inpObj);
      handleimg(img, {...inpObj, ...img}, selectedStep, localinpObj, companyId);
      setLoading(false);
      handleAttachPickerModal();
      closeModal();
      //   }
      // } else {
      //   mediapicker === 'true' && handleMediaImg(inpObj);
      //   handleimg(
      //     img,
      //     {...inpObj, ...img},
      //     selectedStep,
      //     localinpObj,
      //     companyId,
      //   );
      //   setLoading(false);
      //   handleAttachPickerModal();
      //   closeModal();
      // }
    } catch (error) {}
  };

  return (
    <View>
      <Modal
        visible={
          wonum !== undefined && sono === undefined
            ? attachmentPicker
            : handleAttachPickerCloseModal
        }
        transparent={true}
        animationType={ModalPositions.FADE}>
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          <View style={styles.modalContent}>
            <View>
              {loading ? (
                <View style={styles.loadingStyle}>
                  <Loader />
                </View>
              ) : (
                <View style={styles.mainView}>
                  <TouchableOpacity
                    onPress={() => {
                      openDocumentPicker(PickerTypes.PICKERIMAGE);
                    }}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.CAMERA}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERVIDEO)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.YOUTUBE}
                          color={Colors.PICKERVIDEO}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.VIDEO}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.DOCUMENT)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.GALLERY}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERAUDIO)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.MUSICALNOTE}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles(fontSize)}>
                        {Strings.AUDIO}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              )}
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
    height: 150,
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
    alignItems: 'center',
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
  txtStyles: fontSize => ({
    color: Colors.white,
    textAlign: alignProps.ITEMSCENTER,
  }),
  lstTxtStyle: {
    color: Colors.white,
    textAlign: alignProps.ITEMSCENTER,
    marginLeft: 20,
  },
  IconView: {
    alignItems: 'center',
    width: 100,
    height: 100,
  },
  loadingStyle: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
export default AttachPickerModal;
