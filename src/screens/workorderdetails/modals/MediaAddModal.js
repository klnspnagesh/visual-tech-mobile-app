import React, {useEffect, useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
  Alert,
  FlatList,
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
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import {wostatusasync} from '../../../services/WorkOrderService';
const FilterMain = '../../../assets/Images/FilterAltFill.png';
import {EventRegister} from 'react-native-event-listeners';
import {updateOfflineStatus} from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  DocumentPickerTabs,
  TOP_TABS_NAVIGATION,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  notesTagsTypes,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import DocumentPicker from 'react-native-document-picker';
import {PickerTypes} from '../../../utils/constants';
import CameraModal from '../../workflow/CameraModal';
import {compressImagefun} from '../../../components/organisms/CompressFunction';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {storeLocalDeviceAttachments} from '../../../services/LocalDeviceStorage';

const MediaAddModal = ({mediamodalVisible, handleCloseModal, item}) => {
  const {fontSize, iconSize} = useFontSize();
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [selectedImage, setSelectedImage] = useState([]);

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    // setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const PostAttachmentMedia = async (data, type) => {
    console.log(data, type, 'line287');
    // const user = await getUserFromStorageAsync(Strings.EMPID);

    const conpanyId = await getUserFromStorageAsync('companyId');
    const fileName = data.uri.split('/').pop();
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
      // work_order_id: sono,
      reference_id: item?.workorder_step_id,
      reference_type: notesTagsTypes.work_order_step,
      uuid: '',
    };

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
      thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
      attachment_name: inpObj.filename,
      file_path: localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };
    // handlenoteImageFun(
    //   attachmentData,
    //   item,
    //   localfileattachmentscompressed,
    //   localfileattachmentsoriginal,
    //   conpanyId,
    // );
    // Execute in background
  };

  const takePicture = async function (camera) {
    // setLoading(true);
    const options = {quality: 0.1, base64: true};
    const data = await camera.takePictureAsync(options);
    setcameraModalVisible(false);
    Alert.alert('captured');
    setSelectedImage(prevList => [...prevList, data]);
    // console.log(data, 'line3456');
    // const base64Compressed = await compressImagefun(data.uri);
    // console.log(base64Compressed, 'line348787');
    // const reqBody = {
    //   ...data,
    //   base64Original: data.base64,
    //   base64Compressed: base64Compressed?.base64,
    //   uri: data.uri,
    // };
    // const res = await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
    // console.log(res, 'apicall');
  };
  const [selectedItem, setSelectedItem] = useState(null);

  const openDocumentPicker = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
      });
      console.log(result);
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

  const handleSave = selectedItem => {
    // Alert.alert('called image');
    console.log(selectedItem, 'onitem');
    // Alert.alert('selected clicked');
  };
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
                  {/* <View style={{flex: 1, padding: 10}}> */}
                  <View style={{marginTop: 5}}>
                    <FlatList
                      numColumns={3}
                      data={selectedImage}
                      renderItem={renderItem}
                      keyExtractor={(item, index) => index.toString()}
                      // horizontal={true}
                    />
                  </View>
                  {/* </View> */}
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
      </Modal>
      <CameraModal
        handleCameraModal={() => setcameraModalVisible(false)}
        handleCameraCloseModal={cameraModalVisible}
        // navigation={navigation}
        // route={route}
        takePicture={takePicture}
        switchCameraFun={switchCameraFun}
        cameraFlip={cameraSwitch}
      />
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
    // alignItems: 'flex-end',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginLeft: (WINDOWWIDTH * 10) / 100,
    // alignItems: alignProps.ITEMSCENTER,
    // marginRight: 60,
  },

  checkBox: {
    position: 'absolute',
    top: 5,
    right: 5,
  },

  saveButtonContainer: {
    flex: 1,
    // position: 'absolute',
    bottom: 20, // Adjust as needed
    left: '50%',

    // transform: [{translateX: '-50%'}],
    width: '100%',
    alignItems: 'center',
  },

  closeIcon: {borderRadius: 5},

  handleModalstyle: {
    // marginRight: 40,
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
    // paddingHorizontal: 18,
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
    // borderRadius: 5,
  },

  centeredView: {
    flex: 1,
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    // alignItems: JustifyContentProps.CONTENTCENTER,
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
    // alignItems: alignProps.ITEMSCENTER,
  },
});
