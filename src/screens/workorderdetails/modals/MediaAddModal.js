import React, {useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
  FlatList,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  LettersSpacing,
  IconSizes,
  FlexProps,
  alignProps,
  ModalPositions,
  JustifyContentProps,
  IconNames,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  DocumentPickerTabs,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  notesTagsTypes,
} from '../../../utils/constants';
import DocumentPicker from 'react-native-document-picker';
import CameraModal from '../../workflow/CameraModal';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {storeLocalDeviceAttachments} from '../../../services/LocalDeviceStorage';
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';

const MediaAddModal = ({mediamodalVisible, handleCloseModal, item}) => {
  const {fontSize, iconSize} = useFontSize();
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [selectedImage, setSelectedImage] = useState([]);
  const [cameraLoading, setcameraLoading] = React.useState(false);

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
  };

  const PostAttachmentMedia = async (data, type) => {
    if (!data?.uri) {
      return;
    }

    const conpanyId = await getUserFromStorageAsync('companyId');
    const fileName = data?.uri ? data?.uri.split('/').pop() : '';
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
    const imageObj = {
      base64: data.base64,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };
    const inpObj = {
      file_type: imageObj.fileType,
      filename: item.workorder_step_id + '_' + imageObj.fileName,
      content: imageObj.base64,
      reference_id: item?.workorder_step_id,
      reference_type: notesTagsTypes.work_order_step,
      uuid: '',
        created_date:`${new Date()}`
      
    };
    const ifFileExists = await checkWorkOrderAttachmentExists(
      inpObj.reference_id,
      inpObj.filename,
    );
    if (ifFileExists) {
      Alert.alert('File Already Exsits!');
      return;
    } else {
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        'original_' + inpObj.filename,
        inpObj.content,
      );
      const localfileattachmentscompressed = await storeLocalDeviceAttachments(
        inpObj.filename,
        data.base64Compressed,
      );
      let attachmentData = {
        ...inpObj,
        thumbnail: `data:${inpObj.file_type};base64,${data.base64Compressed}`,
        'thumbnail-name': inpObj.filename,
        // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
        attachment_name: inpObj.filename,
        file_path: localfileattachmentscompressed,
        original_file_path: localfileattachmentsoriginal,
      };
    }
  };

  const takePicture = async function (camera) {
    const options = {quality: 0.1, base64: true};
    const data = await camera.takePictureAsync(options);
    setcameraModalVisible(false);
    setcameraLoading(false);
    setSelectedImage(prevList => [...prevList, data]);
  };
  const [selectedItem, setSelectedItem] = useState(null);

  const openDocumentPicker = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
      });

      // Do something with the selected document
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        // User cancelled the picker, exit any dialogs or menus and move on
      } else {
        throw err;
      }
    }
  };

  const openDeviceDocuments = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [
          DocumentPicker.types.pdf,
          DocumentPicker.types.doc,
          DocumentPicker.types.docx,
        ],
      });

      // Do something with the selected document
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        // User cancelled the picker, exit any dialogs or menus and move on
      } else {
        throw err;
      }
    }
  };

  const handleSave = selectedItem => {};
  const renderItem = ({item}) => {
    const isSelected = selectedItem && selectedItem.uri === item.uri;

    const handlePress = () => {
      if (isSelected) {
        setSelectedItem(null);
      } else {
        setSelectedItem(item);
      }
    };
    return (
      <TouchableOpacity onPress={handlePress} style={styles.item}>
        <Image
          source={{uri: item.uri}}
          style={{width: 100, height: 100, margin: 5, resizeMode: 'contain'}}
        />
        {isSelected && (
          <Icon
            name="checkmark-circle"
            size={20} // Adjust the size as needed
            color="green" // Adjust the color as needed
            style={styles.checkBox}
          />
        )}
      </TouchableOpacity>
    );
  };
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={mediamodalVisible}>
        <TouchableOpacity style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.statusupdatemodalView}>
              <View style={styles.statusupdatemodalView}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View style={styles.headerTextView}>
                      <CustomText
                        txtStyle={styles.headertext(fontSize)}
                        text={Strings.MEDIAUPLOAD}
                      />
                    </View>
                    <View style={styles.handleModalstyle}>
                      <TouchableOpacity style={{}} onPress={handleCloseModal}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={increaseIconSize(
                            IconSizes.LITTLESMALL,
                            iconSize,
                          )}
                          style={styles.closeIcon}
                          color={Colors.shadow}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      paddingHorizontal: 3,
                      marginTop: 10,
                    }}>
                    <View
                      style={{
                        height: (WINDOWHEIGHT * 15) / 100,
                        width: (WINDOWWIDTH * 30) / 100,
                        backgroundColor: 'gray',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <TouchableOpacity onPress={handleTakeaPhoto}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </TouchableOpacity>
                    </View>
                    <View
                      style={{
                        height: (WINDOWHEIGHT * 15) / 100,
                        width: (WINDOWWIDTH * 30) / 100,
                        backgroundColor: 'gray',
                        marginLeft: 10,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <TouchableOpacity onPress={openDocumentPicker}>
                        <Icon
                          name={IconNames.GALLERYIMAGE}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </TouchableOpacity>
                    </View>
                    <View
                      style={{
                        height: (WINDOWHEIGHT * 15) / 100,
                        width: (WINDOWWIDTH * 30) / 100,
                        backgroundColor: 'gray',
                        marginLeft: 10,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <TouchableOpacity onPress={openDeviceDocuments}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={{marginTop: 5}}>
                    <FlatList
                      numColumns={3}
                      data={selectedImage}
                      renderItem={renderItem}
                      keyExtractor={(item, index) => index.toString()}
                    />
                  </View>
                </View>
                <View style={{alignItems: 'center', justifyContent: 'center'}}>
                  <TouchableOpacity onPress={handleSave(selectedItem)}>
                    <View
                      style={{
                        height: 40,
                        width: 100,
                        backgroundColor: Colors.blue7,
                        borderRadius: 10,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <Text style={{color: 'white'}}> Save</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
        <CameraModal
          handleCameraModal={() => setcameraModalVisible(false)}
          handleCameraCloseModal={cameraModalVisible}
          takePicture={takePicture}
          switchCameraFun={switchCameraFun}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setcameraSwitch}
          loading={cameraLoading}
          setloading={setcameraLoading}
        />
      </Modal>
    </View>
  );
};

export default MediaAddModal;

const styles = StyleSheet.create({
  itemsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  item: {
    borderColor: 'transparent',
    borderWidth: 2,
  },
  selectedItem: {
    borderColor: 'blue',
    borderWidth: 2,
  },

  statusView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginLeft: (WINDOWWIDTH * 10) / 100,
  },

  checkBox: {
    position: 'absolute',
    top: 5,
    right: 5,
  },

  saveButtonContainer: {
    flex: 1,
    bottom: 20, // Adjust as needed
    left: '50%',
    width: '100%',
    alignItems: 'center',
  },

  closeIcon: {borderRadius: 5},

  handleModalstyle: {
    backgroundColor: '#d2d6d3',
    borderRadius: 250,
    width: 22,
    height: 22,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    alignSelf: JustifyContentProps.CONTENTCENTER,
  }),

  settingstxtView: {
    padding: 8,
  },

  statusupdatemodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: WINDOWHEIGHT,
    width: WINDOWWIDTH,
  },

  centeredView: {
    flex: 1,
  },

  text: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 37,
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
  },
  headerTextView: {justifyContent: JustifyContentProps.SPACEBETWEEN},
  filterIcon: iconSize => ({
    marginTop: 3,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
});
