import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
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
import {storeLocalDeviceAttachments} from '../../../services/LocalDeviceStorage';
import insertattachmentlistFn from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {Image, Video, getVideoMetaData} from 'react-native-compressor';
import RNFetchBlob from 'rn-fetch-blob';
import {compressImagefun} from '../../../components/organisms/CompressFunction';
import Loginstyles from '../../login/LoginStyles';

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
}) => {
  const {sono, custNo} = route.params;
  console.log(selectedStep, 'line42selectedstep');

  const [selectedDocument, setSelectedDocument] = React.useState({});
  const [loading, setLoading] = React.useState(false);

  const openDocumentPicker = async type => {
    const companyId = await getUserFromStorageAsync('companyId');
    const user = await getUserFromStorageAsync(Strings.EMPID);
    try {
      let res;
      switch (type) {
        case PickerTypes.PICKERIMAGE:
          handleNextPageNavigation();
          break;
        case PickerTypes.DOCUMENT:
          setLoading(true);
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.allFiles],
            copyTo: 'documentDirectory',
          });
          console.log(res, 'line58res');

          // const mainmetaData = await getVideoMetaData(res[0].fil);
          // console.log(mainmetaData, 'line358before');

          // handleimg({
          //   thumbnail: inpObj.content,
          //   'thumbnail-name': inpObj.filename,
          //   filename: inpObj.filename,
          // });
          // closeModal();
          PostAttachmentMedia(res[0], companyId);
          break;
        case PickerTypes.PICKERAUDIO:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.audio],
          });
          break;
        case PickerTypes.PICKERVIDEO:
          handleVideoPageNavigation();
          break;
        default:
          break;
      }
    } catch (err) {
      setLoading(false);
    }
  };
  const closeModal = () => {
    if (selectedDocument) {
      handleAttachPickerModal();
    }
  };

  const PostAttachmentMedia = async (item, companyId) => {
    setLoading(true);
    console.log(item, 'line84postapi', selectedStep);
    const user = await getUserFromStorageAsync(Strings.EMPID);

    let base64Content = '';
    let base64Content_original = '';
    let compressedUri = '';
    if (item.type.includes('image/')) {
      compressedUri = await Image.compress(item.fileCopyUri, {
        compressionMethod: 'auto',
      });

      // const storagevideometaData = RNFetchBlob.fs.stat(result);
      base64Content = await RNFS.readFile(compressedUri, 'base64');
      console.log(base64Content, 'compressedphnstgimage');
    } else if (item.type.includes('video/')) {
      compressedUri = await Video.compress(
        item.fileCopyUri,
        {compressionMethod: 'auto'},
        progress => {
          console.log('line145storagevideo', progress);
        },
      );
      const storagevideometaData = await getVideoMetaData(compressedUri);
      console.log(storagevideometaData, 'compressedphnstgvideo');
      base64Content = await RNFS.readFile(compressedUri, 'base64');

      // const mainmetaData = await getVideoMetaData(uri);
    } else {
      base64Content = await RNFS.readFile(item.uri, 'base64');
    }
    base64Content_original = await RNFS.readFile(item.fileCopyUri, 'base64');
    console.log('PostAttachMediaAsync', base64Content, base64Content_original);
    const localinpObj = {
      file_type: item.type,
      filename: selectedStep.workorder_step_id + '_' + item.name,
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
      compressed_uri: compressedUri,
    };

    // console.log(item, inpObj, localfileattachments, conpanyId, 'Line3277');
    const localAttachFun = await insertattachmentlistFn(
      selectedStep,
      localinpObj,
      localinpObj.file_path,
      localinpObj.compressed_uri,
      companyId,
    );
    console.log(localAttachFun, 'line92final');
    const inpObj = {
      file_type: item?.type,
      filename: item?.name,
      content: base64Content,
      technician: JSON.parse(user),
      customer: custNo,
      workorder: sono,
      equipment: 0,
      workorder_workflow: selectedStep?.work_order_workflow_id,
      workorder_step: selectedStep?.workorder_step_id,
      content_original: base64Content_original,
    };
    console.log(inpObj, 'nageshhh');

    //input video compress the content

    const res = await PostAttachMediaAsync(inpObj);
    console.log(res, 'Ressususus');
    if (res.success) {
      mediapicker === 'true' && handleMediaImg(res?.data?.attachment);
      console.log(res.data.attachment, 'line101');
      handleimg({
        thumbnail: `data:${inpObj.file_type};base64,${inpObj.content}`,
        thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content_original}`,
        'thumbnail-name': inpObj.filename,
        filename: inpObj.filename,
        file_path: item.fileCopyUri,
      });
      setLoading(false);
      closeModal();
    }
  };

  return (
    <View>
      {console.log(
        handleAttachPickerCloseModal,
        'handleAttachPickerCloseModal',
        loading,
      )}
      <Modal
        visible={handleAttachPickerCloseModal}
        transparent={true}
        animationType={ModalPositions.FADE}>
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={handleAttachPickerModal}>
          <View style={styles.modalContent}>
            <View>
              {loading ? (
                <View
                  style={{
                    width: '100%',
                    height: '100%',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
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
                          size={IconSizes.LARGE}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles}>{Strings.CAMERA}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERVIDEO)}>
                    <View style={styles.IconView}>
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
                    onPress={() => openDocumentPicker(PickerTypes.DOCUMENT)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={IconSizes.LARGE}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles}>{Strings.GALLERY}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openDocumentPicker(PickerTypes.PICKERAUDIO)}>
                    <View style={styles.IconView}>
                      <View style={styles.viewStyles}>
                        <Icon
                          name={IconNames.MUSICALNOTE}
                          size={IconSizes.LARGE}
                          style={{color: Colors.white}}
                        />
                      </View>
                      <Text style={styles.txtStyles}>{Strings.AUDIO}</Text>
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
  txtStyles: {color: Colors.white, textAlign: alignProps.ITEMSCENTER},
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
});
export default AttachPickerModal;
