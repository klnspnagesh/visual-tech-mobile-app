import React, {useState} from 'react';
import {
  View,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
  FlatList,
  Alert,
  Pressable
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../../theme';
import {
  FlexProps,
  alignProps,
  ModalPositions,
  JustifyContentProps,
  IconNames,
  scaleIconBox,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
// import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
// import {useFontSize} from '../../../components/FontSizeContext';
import {
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import { pick, types, isCancel } from '@react-native-documents/picker';
import CameraModal from '../../workflow/CameraModal';
import { work_order_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const MediaAddModal = ({mediamodalVisible, handleCloseModal, item}) => {
  // const {fontSize} = useFontSize();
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

  const takePicture = async function (camera) {
    const options = {quality: 0.1, base64: false};
    const data = await camera.takePictureAsync(options);
    setcameraModalVisible(false);
    setcameraLoading(false);
    setSelectedImage(prevList => [...prevList, data]);
  };
  const [selectedItem, setSelectedItem] = useState(null);

  const openDocumentPicker = async () => {
    try {
      const result = await pick({
        type: [types.allFiles],
      });

      // Do something with the selected document
    } catch (err) {
      if (isCancel(err)) {
        // User cancelled the picker, exit any dialogs or menus and move on
      } else {
        throw err;
      }
    }
  };

  const openDeviceDocuments = async () => {
    try {
      const result = await pick({
        type: [
          types.pdf,
          types.doc,
          types.docx,
        ],
      });

      // Do something with the selected document
    } catch (err) {
      if (isCancel(err)) {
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
      <Pressable
        testID={work_order_test_ids.work_order_media_add_item(item?.uri)}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_media_add_item(item?.uri)}
        onPress={handlePress} style={styles.item}>
        <Image
          source={{uri: item.uri}}
          style={{width: 100, height: 100, margin: 5, resizeMode: 'contain'}}
        />
        {isSelected && (
          <Icon
            name="checkmark-circle"
            size={theme.iconSize.sm} // Adjust the size as needed
            color="green" // Adjust the color as needed
            style={styles.checkBox}
          />
        )}
      </Pressable>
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
        <Pressable style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.statusupdatemodalView}>
              <View style={styles.statusupdatemodalView}>
                <View style={styles.settingstxtView}>
                  <ModalHeader
                    title={Strings.MEDIAUPLOAD}
                    onClose={handleCloseModal}
                    closeTestID={work_order_test_ids.work_order_media_add_close}
                    closeIcon={
                      <View style={styles.handleModalstyle}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={theme.iconSize.px15}
                          style={styles.closeIcon}
                          color={Colors.shadow}
                        />
                      </View>
                    }
                    inset={8}
                  />
                  {/* <View style={styles.filterIconView}> */}
                    {/* <View style={styles.headerTextView}> */}
                      {/* <CustomText */}
                        {/* txtStyle={styles.headertext(fontSize)} */}
                        {/* text={Strings.MEDIAUPLOAD} */}
                      {/* /> */}
                    {/* </View> */}
                    {/* <View style={styles.handleModalstyle}> */}
                      {/* <Pressable */}
                        {/* testID={work_order_test_ids.work_order_media_add_close} */}
                        {/* accessible={true} */}
                        {/* accessibilityLabel={work_order_test_ids.work_order_media_add_close} */}
                        {/* style={{}} onPress={handleCloseModal}> */}
                        {/* <Icon */}
                          {/* name={IconNames.CLOSE} */}
                          {/* size={theme.iconSize.px15} */}
                          {/* style={styles.closeIcon} */}
                          {/* color={Colors.shadow} */}
                        {/* /> */}
                      {/* </Pressable> */}
                    {/* </View> */}
                  {/* </View> */}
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
                      <Pressable
                        testID={work_order_test_ids.work_order_media_add_camera}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_media_add_camera}
                        onPress={handleTakeaPhoto}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={theme.iconSize.px25}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </Pressable>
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
                      <Pressable
                        testID={work_order_test_ids.work_order_media_add_document}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_media_add_document}
                        onPress={openDocumentPicker}>
                        <Icon
                          name={IconNames.GALLERYIMAGE}
                          size={theme.iconSize.px25}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </Pressable>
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
                      <Pressable
                        testID={work_order_test_ids.work_order_media_add_device_document}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_media_add_device_document}
                        onPress={openDeviceDocuments}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={theme.iconSize.px25}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </Pressable>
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
                  <Pressable
                    testID={work_order_test_ids.work_order_media_add_save}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.work_order_media_add_save}
                    onPress={handleSave(selectedItem)}>
                    <View
                      style={{
                        minHeight: 40,
                        minWidth: 100,
                        backgroundColor: Colors.blue7,
                        borderRadius: 10,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <Text style={{color: 'white'}}> Save</Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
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
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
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
  headerTextView: {justifyContent: JustifyContentProps.SPACEBETWEEN, flexShrink: 1},
  filterIcon: iconSize => ({
    marginTop: 3,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: scaleIconBox(theme.iconSize.sm),
    height: scaleIconBox(theme.iconSize.sm),
  }),
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the settingstxtView padding so the red bar runs edge to edge.
    marginTop: -8,
    marginHorizontal: -8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
