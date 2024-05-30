import React, {useEffect, useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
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
  TOP_TABS_NAVIGATION,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import DocumentPicker from 'react-native-document-picker';
import {PickerTypes} from '../../../utils/constants';
import CameraModal from '../../workflow/CameraModal';
import {compressImagefun} from '../../../components/organisms/CompressFunction';

const MediaAddModal = ({mediamodalVisible, handleCloseModal}) => {
  const {fontSize, iconSize} = useFontSize();
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  //   const [openStatus, setOpenStatus] = useState(false);
  //   const [inProgressStatus, setInProgressStatus] = useState(false);
  //   const [holdStatus, setHoldStatus] = useState(false);
  //   const [completedStatus, setCompletedStatus] = useState(false);
  //   const [prvStatus, setPrvStatus] = useState(status);
  //   const [statusUpdagte, setStatusUpdagte] = useState('');
  //   const [internetConnection, setinternetConnection] = React.useState(true);
  //   const {handleWorkFlowModalOpen, dispatch} = WorkOrderUseContext();
  //   const WFStatus = WorkOrderUseContext();

  //   const handleCloseModal = () => {
  //     handleStatusChange(status);
  //     handleModal();
  //   };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    // setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const takePicture = async function (camera) {
    // setLoading(true);
    const options = {quality: 0.1, base64: true};
    const data = await camera.takePictureAsync(options);
    // const metaDataaa = await RNFetchBlob.fs.stat(data.uri);
    //  let metaDataaa = await getImageMetaData(data.uri);

    const base64Compressed = await compressImagefun(data.uri);

    // const reqBody = {
    //   ...data,
    //   base64Original: data.base64,
    //   base64Compressed: base64Compressed?.base64,
    //   uri: data.uri,
    // };
    // const res = await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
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
                      <TouchableOpacity>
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
                      <TouchableOpacity>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={styles.closeIcon}
                          color={Colors.white}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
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
  statusView: {
    // alignItems: 'flex-end',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginLeft: (WINDOWWIDTH * 10) / 100,
    // alignItems: alignProps.ITEMSCENTER,
    // marginRight: 60,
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
