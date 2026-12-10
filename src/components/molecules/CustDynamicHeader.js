import React, {useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import RNFS from 'react-native-fs';
import {theme, SvgTint, useThemeColors} from '../../theme';
import {ScaleLimit, HEADER_SCALE_LIMIT} from '../../theme/ScaleLimit';
import {
  FlexProps,
  alignProps,
} from '../../utils/Values';
import {HandleModeChange} from '../../utils/OrientationChange';
import {
  CREATEEQUIPMENT,
  TOP_TABS_NAVIGATION,
  notesTagsTypes,
  ADDEQUIPMENT,
  NOTES,
  Varaitions,
  WINDOWWIDTH,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../FontSizeContext';
import {EventRegister} from 'react-native-event-listeners';
import {useIsFocused} from '@react-navigation/native';
import {uploadMediaToBlob, uploadVideoToBlob} from '../../services/AttachmentServices';
import AttachmentRenameModal from '../../screens/workorder/modals/wolistimagemodal/AttachmentRenameModal';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import VideoModal from '../../screens/workflow/VideoModal';
import CameraModal from '../../screens/workflow/CameraModal';
import useIsConnected from '../atoms/useIsConnected';
import {getCustomerEquipmentCount} from '../../services/EquipmentServices';
import {getRolePermission} from '../../utils/rolePermissions';
import useCustInfoStore from '../../screens/customer/info/CustInfoStore';
import ArrowIcon from '../../assets/Images/arrow.svg';
import AddIcon from '../../assets/Images/AddIcon.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import EditPencilIcon from '../../assets/Images/EditPencil.svg';
import { customer_test_ids } from '../../utils/AutomationTestId';
import { useWindowDimensions } from 'react-native';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../organisms/DataSyncModal';
import {VideoUploadProgressModal} from './VideoUploadProgressModal';
import { scale } from '../../utils/Responsive';
import { useLoginDetailsStore } from '../../store/globalStore';
import TitleTooltipModal from './TitleTooltipModal';
import { useWalkthroughTarget } from '../organisms/walkthrough/walkthroughRegistry';

// walkthroughTourId: the page tour this header's steps ('title', 'action')
// belong to; TopCustTabsNavigation passes the open tab's tour. Null registers nothing.
const CustDynamicHeader = ({route, navigation, title, walkthroughTourId = null}) => {
  const titleTourRef = useWalkthroughTarget(walkthroughTourId, 'title');
  const actionTourRef = useWalkthroughTarget(walkthroughTourId, 'action');
  const canEditCustomer = getRolePermission('customers.details.edit');
  // The underline is the tenant's tertiary colour, as on web.
  const themeColors = useThemeColors();
  const collapseStates = useCustInfoStore(state => state.collapseStates);
  const setAllCollapsesState = useCustInfoStore(state => state.setAllCollapsesState);

  const [customerTotalData, setcustomerTotalData] = useState([]);
  const [RecVideo, setRecVideo] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);
 const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [collapsableValue, setcollapsableValue] = useState(true);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    useState(false);
  const [cameraLoading, setcameraLoading] = useState(false);
  const isFocused = useIsFocused();
  const [cameraModalVisible, setcameraModalVisible] = useState(false);
  const [videoModalVisible, setvideoModalVisible] = useState(false);
  const orientation = HandleModeChange();
  const {fontSize} = useFontSize();
  const [cameraSwitch, setcameraSwitch] = useState(false);
  const [custEquipCount, setCustEquipCount] = useState(0);
  const [libraryExpanded, setLibraryExpanded] = useState(true);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [uploadMediaLabel, setUploadMediaLabel] = useState('video');
  const isConnected = useIsConnected();
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;   // 7" and above
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);
  const [filenameConflict, setFilenameConflict] = useState({ visible: false, name: '' });
  const filenameConflictCallbackRef = useRef(null);
  const promptFilenameConflict = (attemptedName) => new Promise((resolve, reject) => {
    filenameConflictCallbackRef.current = { resolve, reject };
    setFilenameConflict({ visible: true, name: attemptedName });
  });
  const erpSearch = useLoginDetailsStore(state => state.erp_search);
  const [showTitleTooltip, setShowTitleTooltip] = useState(false);
  const [titleTooltipText, setTitleTooltipText] = useState('');

  useEffect(() => {
    if (!showTitleTooltip) {
      return undefined;
    }
    const timer = setTimeout(() => setShowTitleTooltip(false), 2500);
    return () => clearTimeout(timer);
  }, [showTitleTooltip]);

  const showFullCustomerTitle = item => {
    const fullText = item?.interface_number
      ? `${item?.name} #${item?.interface_number}`
      : item?.name;
    setTitleTooltipText(fullText || '');
    setShowTitleTooltip(true);
  };


  const handleIconPress = () => {
    SubNavigation({
      to: 'CustomerEditScreen',
      params: {custNo: route?.custItem, ...route},
      navigation: navigation,
    });
  };
 
 
  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);

        // ⏱ Auto stop after 180 seconds (180000 ms)
        recordingTimeoutRef.current = setTimeout(() => {
          if (cameraRef.current) {
            cameraRef.current.stopRecording();
            Alert.alert('Recording stopped', 'Max 3 minutes reached');
          }
        }, 180000);
        isRecordingRef.current = true;

        await cameraRef.current.startRecording({
          flash: 'off',
          videoCodec: 'h265',
          onRecordingError: () => {
            clearTimeout(recordingTimeoutRef.current);
            stopRecordingHandler();
          },
          onRecordingFinished: video => {
            clearTimeout(recordingTimeoutRef.current); // ✅ important
            handleMediaCaptured(video, 'video');
            stopRecordingHandler();
          },
        });

      } catch (error) {
        clearTimeout(recordingTimeoutRef.current);
        stopRecordingHandler();
      }
    }
  };
 
  const stopRecordingHandler = () => {
    setRecVideo(false)
  }

    // ── helper to reset ALL loading states in one place ──────────────────────
  const resetLoadingStates = () => {
    setcameraLoading(false);
    setIsVideoUploading(false);
    setUploadProgress(0);
    setUploadSpeed(0);
    setCompressionProgress(0);
  };
 
const handleMediaCaptured = async (video, type, batchContext = null) => {
  if (type !== 'video') return;

  setcameraLoading(true);
  // For batch uploads, set label only on first file to avoid flickering
  if (!batchContext || batchContext.index === 0) {
    const batchLabel = batchContext && batchContext.total > 1 ? 'files' : 'video';
    setUploadMediaLabel(batchLabel);
    setIsVideoUploading(true);
  }
  // Seed progress based on batch position
  const batchBase  = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
  const batchShare = batchContext ? 1 / batchContext.total : 1;
  setUploadProgress(batchBase);

  const originalUri = decodeURIComponent(video.path);

  const up = { current: 0, target: 0 };
  let currentSpeed = 0;
  const smoother = setInterval(() => {
    if (up.current < up.target) {
      const step = Math.min(3, Math.max(0.5, (up.target - up.current) * 0.15));
      up.current = Math.min(up.current + step, up.target);
      setUploadProgress(Math.min(batchBase + batchShare * 99, Math.round(batchBase + batchShare * up.current)));
      setUploadSpeed(currentSpeed);
    }
  }, 80);

  try {
    const result = await uploadVideoToBlob(
      originalUri,
      {
        reference_id:   route?.custItem,
        reference_type: notesTagsTypes.customer,
        work_order_id:  0,
        display_name:   route?.custName,
      },
      {
        onProgress: p => { up.target = p; },
        onSpeed:    s => { currentSpeed = s; },
        onCompressionProgress: p => batchContext ? setCompressionProgress(Math.round(batchBase + batchShare * p)) : setCompressionProgress(p),
      },
    );

    const { attachmentRecord, sasUrl } = result;
    EventRegister.emit('EventListener for Customer Library add', {
      ...attachmentRecord,
      file_path:          attachmentRecord?.path_url,
      original_file_path: sasUrl,
      attachment_type:    attachmentRecord?.file_type,
      id:                 attachmentRecord.attachment_id,
      uuid_uuid:          attachmentRecord?.uuid_uuid,
    });

    setvideoModalVisible(false);
    setVideoSwitch(false);
  } catch (error) {
    console.error('❌ Video upload failed:', error.message, error);
    Alert.alert('Upload failed', error.message || 'Please try again.');
  } finally {
    clearInterval(smoother);
    await RNFS.unlink(originalUri).catch(() => {});
    // Only reset loading states after the last file in a batch
    if (!batchContext || batchContext.isLast) {
      resetLoadingStates();
    }
  }
};
 
  const stopRecording = (cameraRef) => {
    if (!isRecordingRef.current) return;
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
    }
    cameraRef?.current?.stopRecording();
    isRecordingRef.current = false;
    setvideoModalVisible(false);
        setDetailsHeaderModalVisable(false);
  setVideoSwitch(false);
    stopRecordingHandler()
  };
  const refreshnewEquipment = () => {
    navigation.goBack();
  };
  const custData = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [Number(route?.custItem)],
        async (_, results) => {
          if (results.rows.length > 0) {
            const customerAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerAllData.push(results.rows.item(i));
            }
            setcustomerTotalData(customerAllData);
          } else {}
        },
        (_, _error) => { },
      );
    });
  };
  const getCustomerEquipmentList = async () => {
    const count = await getCustomerEquipmentCount(route?.custItem);
    setCustEquipCount(count);
  };
  useEffect(() => {
    custData();
    getCustomerEquipmentList();
  }, [route]);
 
  useEffect(() => {
    setDetailsHeaderModalVisable(false);
  }, [isFocused]);
 
  const takePicture = async photos => {
    const photoArray = Array.isArray(photos) ? photos : (photos ? [photos] : []);
    if (!photoArray.length) return;
    setcameraModalVisible(false);
    setUploadMediaLabel(photoArray.length > 1 ? 'images' : 'image');
    setIsVideoUploading(true);
    setUploadProgress(0);
    let batchSuffix = 0;
    for (let i = 0; i < photoArray.length; i++) {
      const photo = photoArray[i];
      const batchBase = (i / photoArray.length) * 100;
      const batchShare = 1 / photoArray.length;
      setUploadProgress(batchBase);
      batchSuffix++;
      try {
        let uploadMeta = {
          reference_id: route?.custItem,
          reference_type: notesTagsTypes.customer,
          work_order_id: 0,
          display_name: route?.custName,
          starting_suffix: batchSuffix,
        };
        let result;
        let silentRetries = 0;
        while (true) {
          try {
            result = await uploadMediaToBlob(photo.path, uploadMeta, p => setUploadProgress(batchBase + batchShare * p));
            break;
          } catch (uploadErr) {
            if (uploadErr.code !== 'FILENAME_EXISTS') throw uploadErr;
            if (silentRetries < 20) {
              silentRetries++;
              const attempted = uploadErr.attemptedFileName || uploadMeta.file_name || '';
              const dotIdx = attempted.lastIndexOf('.');
              const nameNoExt = dotIdx > 0 ? attempted.slice(0, dotIdx) : attempted;
              const fileExt = dotIdx > 0 ? attempted.slice(dotIdx) : '';
              const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
              const autoName = suffixMatch ? `${suffixMatch[1]}_${parseInt(suffixMatch[2]) + 1}${fileExt}` : `${nameNoExt}_2${fileExt}`;
              batchSuffix++;
              uploadMeta = { ...uploadMeta, file_name: autoName, starting_suffix: undefined };
            } else {
              silentRetries = 0;
              const newName = await promptFilenameConflict(uploadErr.attemptedFileName || uploadMeta.file_name || '');
              uploadMeta = { ...uploadMeta, file_name: newName, starting_suffix: undefined };
            }
          }
        }
        if (result?.attachmentRecord) {
          const {attachmentRecord, sasUrl} = result;
          EventRegister.emit('EventListener for Customer Library add', {
            ...attachmentRecord,
            file_path: attachmentRecord?.path_url,
            original_file_path: sasUrl,
            id: attachmentRecord?.attachment_id,
          });
        }
      } catch (photoError) {
        if (photoError?.message !== 'cancelled') {
          console.error(`[takePicture] photo ${i + 1} upload failed:`, photoError);
        }
      }
    }
    resetLoadingStates();
  };
  const handleimgChange = async (
    _img,
    inpObj,
    _selectedStep,
    _localinpObj,
    _companyId,
    batchContext = null,
  ) => {
    if (inpObj?.type?.includes('video/')) {
      await handleMediaCaptured(inpObj, 'video', batchContext);
      return true;
    }
    const local_id = inpObj.uuid_uuid || Date.now().toString();
    try {
      const ft = inpObj?.file_type || inpObj?.type || '';
      // Only set label and open modal on first file of a batch
      if (!batchContext || batchContext.index === 0) {
        const batchLabel = batchContext && batchContext.total > 1
          ? 'files'
          : ft.startsWith('image/') ? 'image' : ft.startsWith('video/') ? 'video' : 'File';
        setUploadMediaLabel(batchLabel);
        setIsVideoUploading(true);
      }
      // Each file gets its own slice of the progress ring
      const batchBase  = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
      const batchShare = batchContext ? 1 / batchContext.total : 1;
      setUploadProgress(batchBase);
      EventRegister.emit('EventListener for Customer Library add', { ...inpObj, local_id });
      const result = await uploadMediaToBlob(
        inpObj.file_path || inpObj.uri,
        {
          reference_id: inpObj.reference_id,
          reference_type: inpObj.reference_type,
          work_order_id: inpObj.work_order_id ?? 0,
          uuid_uuid: local_id,
          display_name: route?.custName,
        },
        p => setUploadProgress(batchBase + batchShare * p),
      );
      if (result?.attachmentRecord) {
        const { attachmentRecord, sasUrl } = result;
        EventRegister.emit('EventListener for Customer Library add', {
          ...attachmentRecord,
          file_path: attachmentRecord?.path_url,
          original_file_path: sasUrl,
          id: attachmentRecord?.attachment_id,
          uuid_uuid: attachmentRecord?.uuid_uuid || attachmentRecord?.uuid_id || inpObj?.uuid_uuid,
          local_id,
        });
      }
    } catch (error) {
      EventRegister.emit('EventListener for Customer Library add', { local_id, _remove: true });
      Alert.alert('Upload failed', error.message || 'Please try again.');
    } finally {
      setDetailsHeaderModalVisable(false);
      // Only dismiss the progress modal after the last file in a batch
      if (!batchContext || batchContext.isLast) {
        resetLoadingStates();
      }
    }
    return true;
  };
 
  const handleTakeaPhoto = () => {
    setDetailsHeaderModalVisable(false);
    setcameraLoading(false);
    setTimeout(() => setcameraModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const handleTakeaVideo = () => {
    setDetailsHeaderModalVisable(false);
    setcameraLoading(false);
    setTimeout(() => setvideoModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const getActionOnHeader = async () => {
    if (title === 'Library') {
      setDetailsHeaderModalVisable(true);
      // setAttachmentPicker(!attachmentPicker);
    }
  };
 
  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
 
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };

const toggleLibraryExpand = useCallback(() => {
  setLibraryExpanded(prev => {
    const newValue = !prev;
    EventRegister.emit('EXPANDED_LIBRARY', newValue);
    return newValue;
  });
}, []);

const expandAllCustomersHandle = useCallback(() => {
  EventRegister.emit('EXPANDED_ALL_CUSTOMERS', true);
}, []);

  const handleBackPress = () => {
    const {
      from_screen,
      woName,
      wonum,
      interfacenumber,
      custItem,
      custName,
      customerDesc,
      params,
      assignmentId
    } = route || {};
 
    const fromScreen = from_screen || params?.from_screen || '';
 
    switch (fromScreen) {
      case Strings.WORKORDERLIST:
        navigation.goBack();
        return;
 
      case Strings.FILEROOM:
        navigation.navigate('BottomtabsNavigation', {
          screen: Strings.MEDIACENTER,
        });
        return;
 
      case 'equipment':
        navigation.goBack();
        return;
      case 'GlobalSearch':
        navigation.goBack();
        return;
      case 'Notes':
        SubNavigation({
          to: NOTES,
          params: {
            sono: wonum,
            custNo: custItem,
            customerName: custName,
            action: Strings.WORKORDERNOTE,
            navFalsey: true,
            isDetailsNotes: true,
            interface_number: interfacenumber || wonum,
            on_Press: Strings.WONOTES,
            assignmentId: assignmentId,
          },
          navigation: navigation,
        });
        return;
      default:
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          screen: Strings.DETAILS,
          params: {
            sono: wonum,
            interfacenumber,
            custNo: custItem,
            customerName: custName,
            customerDesc,
            woObject: custItem,
            woName: params?.woName || woName || '',
            assignmentId: assignmentId,
          },
          navigation,
        });
        return;
    }
  };
 
 
 
 
  const handleItemPress = useCallback(() => {
    if (title === 'Library') {
      toggleLibraryExpand();
    } else {
      expandAllCustomersHandle();
    }
  }, [title, toggleLibraryExpand, expandAllCustomersHandle]);

const showCustomerDetailsHandle = useCallback((newStatus) => {
  setAllCollapsesState(newStatus);
}, [setAllCollapsesState]);
 
 
const renderNameView = useCallback(
  (item) => {
    return (
      <View style={[styles.nameView, { width: '100%' }]}>
     <View style={styles.nameSubView}>
  {/* Header title, capped like the work order header's (DynamicHeader):
      past 1.2x the number alone filled the row and squeezed the name to "..". */}
  <Text
    numberOfLines={1}
    ellipsizeMode="tail"
    maxFontSizeMultiplier={1.2}
    style={styles.title1(fontSize, orientation)}
  >
    {item?.name}
  </Text>

  {item?.interface_number && (
    <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.title2(fontSize)}>
      {' '}#{item?.interface_number}
    </Text>
  )}
</View>
</View>
    );
  },
  [orientation, fontSize, isTablet]
);
 
 
 
 
 
  const handleAddEquipmentPress = () => {
    if (custEquipCount > 0 || (erpSearch && isConnected)) {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          sono: 0,
          custNo: route?.custItem,
          customerName: route?.custName,
          interfacenumber: route?.interfacenumber,
          customerDesc: route?.customerDesc,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          pageName: 'Customer',
          creation_type: 'Duplicate',
          route: route,
          from_screen: route?.from_screen,
        },
      });
    } else {
      SubNavigation({
        to: CREATEEQUIPMENT,
        navigation: navigation,
        params: {
          equipment_id: 0,
          sono: 0,
          custNo: route?.custItem,
          customerName: route?.custName,
          interfacenumber: route?.interfacenumber,
          customerDesc: route?.customerDesc,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          type: 'Add',
          refreshnewEquipment: refreshnewEquipment,
          pageName: 'Customer',
          route: route,
          from_screen: route?.from_screen,
        },
      });
    }
  };
 
 
  const GetHeaderAction = ({
    title,
    routeStatus,
    actionRef,
  }) => {
    if (routeStatus === 'COMPL') return null;
 
    switch (title) {
      case Strings.TITLECUSTINFO:
        return canEditCustomer ? (
          <Pressable
            ref={actionRef}
            testID={customer_test_ids.customer_info_edit}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_info_edit}
            onPress={handleIconPress}>
            <EditPencilIcon width={theme.iconSize.base} height={theme.iconSize.base}  style={{marginRight:scale(4)}}/>
          </Pressable>
        ) : null;
 
      case 'Library':
        return (
          <Pressable
            ref={actionRef}
            testID={customer_test_ids.customer_library_add}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_library_add}
            onPress={getActionOnHeader}>
            <SvgTint color={themeColors.bodyText} surface={themeColors.body}>
              <GalleryAddIcon width={theme.iconSize.base} height={theme.iconSize.base}  style={{marginRight:scale(4)}}/>
            </SvgTint>
          </Pressable>
        );
 
      case Strings.TITLECUSTSETTINGS:
        return (
        <View style={styles.custSettingsView}></View>
        );
 
      case Strings.TITLECUSTEQUIPMENTS:
        return (
          <Pressable
            ref={actionRef}
            testID={customer_test_ids.customer_equipment_add}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_equipment_add}
            onPress={handleAddEquipmentPress}>
            <AddIcon width={theme.iconSize.base} height={theme.iconSize.base}  style={{marginRight:scale(4)}}/>
          </Pressable>
        );
 
      default:
        return null;
    }
  };
   const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}
  return (
    <>
      {/* Chrome, not content: the bar grows a little with the text and icon
          settings and then stops, so its title and every action keep their
          place at any size (theme/ScaleLimit). */}
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
      <View style={styles.subView}>
 
        {/* LEFT SECTION */}
        <View style={styles.leftSection}>
          <Pressable
            testID={customer_test_ids.customer_header_back_button}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_header_back_button}
            style={styles.backButtonView}
            onPress={handleBackPress}>
            <ArrowIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
          </Pressable>

          {!isConnected && (
            <CommonSyncIcon SyncErrorMsgModal={handleSyncPress} />
          )}
        </View>  

        {/* CENTER TITLE */}
        <View ref={titleTourRef} collapsable={false} style={styles.centerContainer}>
          {customerTotalData?.map((item, index) => {
            const content = renderNameView(item);
            const isEquipmentOrSettings =
              title === Strings.TITLECUSTEQUIPMENTS ||
              title === Strings.TITLECUSTSETTINGS;

            return (
              <Pressable
                key={index}
                testID={customer_test_ids.customer_header_name_toggle(index)}
                accessible={true}
                accessibilityLabel={customer_test_ids.customer_header_name_toggle(index)}
                accessibilityState={{ disabled: isEquipmentOrSettings }}
                onPress={isEquipmentOrSettings ? undefined : () => handleItemPress(item)}
                onLongPress={() => showFullCustomerTitle(item)}
                style={{ width: '100%' }}
              >
                {content}
              </Pressable>
            );
          })}
        </View>

 
        <View style={styles.iconsView}>
          <GetHeaderAction
            title={title}
            routeStatus={route?.status}
            actionRef={actionTourRef}
          />
        </View>
 
</View>
      </ScaleLimit>
 
        <View style={[styles.borderLine, {backgroundColor: themeColors.tertiary}]} />

        <TitleTooltipModal visible={showTitleTooltip} text={titleTooltipText} />

        {detailsHeaderModalVisable && (<AttachPickerModal
          handleAttachPickerModal={() => setDetailsHeaderModalVisable(false)}
          handleAttachPickerCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={{
            ...route,
            sono: route?.wonum,
            wonum: undefined,
          }}
          selectedStep={''}
          handleimg={handleimgChange}
          handleNextPageNavigation={handleTakeaPhoto}
          handleVideoPageNavigation={handleTakeaVideo}
          reference_id={route?.custItem}
          reference_type={notesTagsTypes.customer}
          isVideoUploading={isVideoUploading}
          uploadProgress={uploadProgress}
          uploadSpeed={uploadSpeed}
          uploadMediaLabel={uploadMediaLabel}
          compressionProgress={compressionProgress}
          onPrepareVideo={preparing => {
            if (preparing) {
              setUploadMediaLabel('video');
              setIsVideoUploading(true);
              setUploadProgress(0);
              setCompressionProgress(0);
            } else {
              setIsVideoUploading(false);
            }
          }}
        />)}
 
        <CameraModal
          handleCameraModal={() => setcameraModalVisible(false)}
          handleCameraCloseModal={cameraModalVisible}
          navigation={navigation}
          route={route}
          takePicture={takePicture}
          switchCameraFun={switchCameraFun}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setcameraSwitch}
          loading={cameraLoading}
          setloading={setcameraLoading}
        />
        <VideoModal
          handleVideoModal={() =>{
            setvideoModalVisible(false);
            setVideoSwitch(false);
          }}
          handleVideoCloseModal={videoModalVisible}
          switchCameraFun={switchVideoFun}
          takeVideo={handleStartRecording}
          stopRecording={stopRecording}
          RecVideo={RecVideo}
          cameraFlip={videoSwitch}
          isSaving={cameraLoading}
        />
          {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
      <VideoUploadProgressModal
  visible={isVideoUploading}
  progress={uploadProgress}
  speed={uploadSpeed}
  mediaLabel={uploadMediaLabel}
  compressionProgress={compressionProgress}
/>
      <AttachmentRenameModal
        visible={filenameConflict.visible}
        currentName={filenameConflict.name}
        isNameConflict
        onClose={() => {
          setFilenameConflict({ visible: false, name: '' });
          filenameConflictCallbackRef.current?.reject?.(new Error('cancelled'));
          filenameConflictCallbackRef.current = null;
        }}
        onSave={(newName) => {
          setFilenameConflict({ visible: false, name: '' });
          filenameConflictCallbackRef.current?.resolve?.(newName);
          filenameConflictCallbackRef.current = null;
        }}
      />

    </>
  );
};
export default CustDynamicHeader;

 
const styles = StyleSheet.create({
nameView: {
  alignItems: 'center',
  justifyContent: 'center',
},

nameSubView: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',   // ✅ center both together
  alignSelf: 'center',        // ✅ prevent stretching
},
title1: (fontSize, orientation) => ({
  fontSize: theme.fontSize.lg,
  fontFamily: theme.fontFamily.bold,
  color: Colors.black3,

  flexShrink: orientation === Varaitions.LANDSCAPE ? 0 : 1,
  minWidth: 0,
}),

title2: (fontSize) => ({
  fontSize: theme.fontSize.px19,
  fontFamily: theme.fontFamily.bold,
  color: Colors.black3,

  flexShrink: 0,   // ✅ always visible
}),
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    minHeight: 30,
    width: '100%',
    // alignSelf:'center'
  },
 
  borderLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    // marginVertical: 5,
  },
  backButtonView: {
    alignSelf:'center',
    justifyContent:'center',
    padding:4,
    // paddingHorizontal:scale(4),
  },

centerContainer: {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  // min, not fixed: the title still grows a little inside the header limit.
  minHeight: 30,
},
custSettingsView: {
    height: 24,
    width: 24,
  },
  titleView:{
    // marginRight: 10,
  },
// The sides hold one or two icons, so they take what those need (at least
// 15% each, equal so the title stays centred) and the title gets the rest -
// a fixed quarter each left the name and number half the row.
leftSection: {
  minWidth: '15%',
  flexDirection: 'row',
  alignItems: 'center',
},

iconsView: {
  minWidth: '15%',
  alignItems: 'flex-end',
  justifyContent: 'center',
},
   mainNameView: {
  maxWidth: '70%',
  alignItems: 'center',
},

  
});
 
 
