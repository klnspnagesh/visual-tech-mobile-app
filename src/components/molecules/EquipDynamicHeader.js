import React, { useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Pressable,
  Platform,
  PixelRatio,
} from 'react-native';
import {theme, SvgTint, useThemeColors} from '../../theme';
import {ScaleLimit, applyLimit, useLimitedIconScale, HEADER_SCALE_LIMIT} from '../../theme/ScaleLimit';
import {
  FlexProps,
  SearchDimensions,
  JustifyContentProps,
  scaleIconBox,
} from '../../utils/Values';
import {
  ADDEQUIPMENT,
  CREATEEQUIPMENT,
  notesTagsTypes,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import SoStatusModal from './SoStatusModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {useFontSize} from '../FontSizeContext';
import {getCustomerDataFromDb} from '../../utils/CustomerNameById';
import {HandleModeChange} from '../../utils/OrientationChange';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import TitleTooltipModal from './TitleTooltipModal';
import {uploadMediaToBlob, uploadVideoToBlob} from '../../services/AttachmentServices';
import AttachmentRenameModal from '../../screens/workorder/modals/wolistimagemodal/AttachmentRenameModal';
import CameraModal from '../../screens/workflow/CameraModal';
import VideoModal from '../../screens/workflow/VideoModal';
import useEquipmentAttachmentStore from '../../screens/equipment/library/EquipmentAttachmentStore';
import useIsConnected from '../atoms/useIsConnected';
import RNFS from 'react-native-fs';
import {EventRegister} from 'react-native-event-listeners';
import useEquipInfoStore from '../../screens/equipment/info/EquipInfoStore';

import BlackIcon from '../../assets/Images/EditPencil.svg';
import ShareIcon from '../../assets/Images/share.svg';
import ArrowIcon from '../../assets/Images/arrow.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import AddIcon from '../../assets/Images/plus.svg';
import {MathTruncHandler, MathTruncStringHandler} from '../MathTruncHandler';
import { equipment_test_ids } from '../../utils/AutomationTestId';
import useLabourStore from '../TopDetailLabour/LabourStore';
import Strings from '../../utils/Strings';
import { scale, moderateScale } from '../../utils/Responsive';
import { VideoUploadProgressModal } from './VideoUploadProgressModal';
import { buildShareUrl } from '../../services/WorkOrderService';
import SharingOptionsModal from '../../screens/workorder/workorder/modals/SharingOptionsModal';
import { getRolePermission } from '../../utils/rolePermissions';
import { useWalkthroughTarget } from '../organisms/walkthrough/walkthroughRegistry';
import { useRenamedText } from '../../Hooks/usePageNames';

const EquipDynamicHeader = ({
  route,
  navigation,
  scrName,
  libraryProp,
  navigateToDuplicateScreen,
  // Page tour of the equipment tab on screen; only TopEquipTabsNavigation
  // passes it, so the Equipment list screen sharing this header registers nothing.
  walkthroughTourId = null,
}) => {
  const titleTourRef = useWalkthroughTarget(walkthroughTourId, 'title');
  const customerTourRef = useWalkthroughTarget(walkthroughTourId, 'customer');
  const actionsTourRef = useWalkthroughTarget(walkthroughTourId, 'actions');
  const attachTourRef = useWalkthroughTarget(walkthroughTourId, 'attach');
  const canEditEquipment = getRolePermission('equipment.details.edit');
  // The underline is the tenant's tertiary colour, as on web.
  const themeColors = useThemeColors();
  const statusData = useLabourStore(state => state.statusData);

  const {fontSize} = useFontSize();
  const iconSizeValue = theme.iconSize.px26;
  // Icon scale inside the limited header bar (see HEADER_SCALE_LIMIT).
  const barIconScale = applyLimit(useLimitedIconScale(), HEADER_SCALE_LIMIT);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const [titleBarWidth, setTitleBarWidth] = React.useState(0);
  const rt = useRenamedText();
  const [titleContentWidth, setTitleContentWidth] = React.useState(0);
  const [attachpickerRoute, setattachpickerRoute] = React.useState({
    params: {sono: route?.params?.sono, eqptId: route?.params?.equipmentId},
  });
  const [isInSelection, setIsInSelection] = React.useState(false);
  
const [custNameFromdb, setcustNameFromdb] = React.useState('');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);

  const [RecVideo, setRecVideo] = React.useState(false);

  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadSpeed, setUploadSpeed] = React.useState(0);
  const [compressionProgress, setCompressionProgress] = React.useState(0);
  const [isVideoUploading, setIsVideoUploading] = React.useState(false);
  const [uploadMediaLabel, setUploadMediaLabel] = React.useState('video');
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);
  const [filenameConflict, setFilenameConflict] = React.useState({ visible: false, name: '' });
  const filenameConflictCallbackRef = useRef(null);
  const promptFilenameConflict = (attemptedName) => new Promise((resolve, reject) => {
    filenameConflictCallbackRef.current = { resolve, reject };
    setFilenameConflict({ visible: true, name: attemptedName });
  });

  const isConnected = useIsConnected();

  const orientation = HandleModeChange();

  React.useEffect(() => {
    const routeObj = {
      params: {sono: route?.params?.sono, eqptId: route?.params?.equipmentId},
    };
    setattachpickerRoute(routeObj);
  }, [route]);

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );
    setcustNameFromdb(customerNameFromDb);
  };

  React.useEffect(() => {
    getcustName();
  }, []);

  const refreshnewEquipment = () => {
    navigation.goBack();
  };

  const handleCreateButton = () => {
    const params = route?.route?.params || route?.params;

    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: params?.sono,
        custNo: params?.custNo ? params?.custNo : params?.custnum,
        interfacenumber: params?.interfacenumber,
        customerName: params?.customerName
          ? params?.customerName
          : params?.custName,
        work_order_workflow_id: params?.work_order_workflow_id || 0,
        workorder_step_id: 0,
        equipObj: route?.params?.equipObj,
        pageName: params?.pageName,
        from_screen: params?.from_screen,
        // refreshnewEquipment: refreshnewEquipment,

        type: 'Edit',
      },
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
          onRecordingError: (_err) => {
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
        reference_id:   MathTruncHandler(route?.params?.equipmentId),
        reference_type: notesTagsTypes.equipment,
        work_order_id:  MathTruncHandler(route?.params?.sono),
        display_name:   route?.params?.equipObj?.note,
      },
      {
        onProgress: p => { up.target = p; },
        onSpeed:    s => { currentSpeed = s; },
        onCompressionProgress: p => batchContext ? setCompressionProgress(Math.round(batchBase + batchShare * p)) : setCompressionProgress(p),
      },
    );

    const { attachmentRecord, sasUrl } = result;
    setvideoModalVisible(false);
    setVideoSwitch(false);

    useEquipmentAttachmentStore.getState().addOrUpdateAttachment({
      ...attachmentRecord,
      file_path:          attachmentRecord?.path_url,
      original_file_path: sasUrl,
      attachment_type:    attachmentRecord?.file_type,
      id:                 attachmentRecord.attachment_id,
      uuid_uuid:          attachmentRecord?.uuid_uuid,
    });
  } catch (error) {
    console.error('Video upload failed:', error);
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
        setSelectedDocPickerModalVisible(false);
    stopRecordingHandler()
  };

  // The Share modal, as for a work order: the equipment's web link to copy,
  // Quick Share (the system share sheet) or a QR code. The modal keeps the
  // share sheet up across a rotation itself.
  const [shareUrl, setShareUrl] = React.useState('');
  const [sharingModal, setSharingModal] = React.useState(false);
  const shareEquipObj = route?.params?.equipObj;
  const shareCustId = route?.params?.custNo ?? route?.params?.custNum ?? route?.params?.customer_id;
  const handleShare = async () => {
    const url = await buildShareUrl(route?.params, shareCustId, shareEquipObj);
    if (!url) return;
    setShareUrl(url);
    setSharingModal(true);
  };

  const handleBackButton = () => {
    navigation.goBack();
  };

  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const handleTakeaPhoto = () => {
    setSelectedDocPickerModalVisible(false);
    setcameraLoading(false);
    setTimeout(() => setcameraModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const handleTakeaVideo = () => {
    setSelectedDocPickerModalVisible(false);
    setcameraLoading(false);
    setTimeout(() => setvideoModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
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
  const tempObj = { ...inpObj, local_id, id: local_id, isUploading: true };
  useEquipmentAttachmentStore.getState().addOrUpdateAttachment(tempObj);

  try {
    const ft = inpObj?.file_type || inpObj?.type || '';
    // Only set label and open modal on the first file of a batch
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
    const result = await uploadMediaToBlob(
      inpObj.file_path || inpObj.uri,
      {
        reference_id: inpObj.reference_id,
        reference_type: inpObj.reference_type,
        work_order_id: inpObj.work_order_id,
        uuid_uuid: local_id,
        display_name: route?.params?.equipObj?.note,
      },
      p => setUploadProgress(batchBase + batchShare * p),
    );
    if (result?.attachmentRecord) {
      const { attachmentRecord, sasUrl } = result;
      useEquipmentAttachmentStore.getState().addOrUpdateAttachment({
        ...attachmentRecord,
        file_path: attachmentRecord?.path_url,
        original_file_path: sasUrl,
        id: attachmentRecord?.attachment_id,
        local_id,
        isUploading: false,
      });
    }
  } catch (error) {
    useEquipmentAttachmentStore.getState().removeAttachment(local_id);
    Alert.alert('Upload failed', error.message || 'Please try again.');
  } finally {
    setSelectedDocPickerModalVisible(false);
    // Only dismiss the progress modal after the last file in a batch
    if (!batchContext || batchContext.isLast) {
      resetLoadingStates();
    }
  }
  return true;
};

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
          reference_id: route?.params?.equipmentId,
          reference_type: notesTagsTypes.equipment,
          work_order_id: route?.params?.sono,
          display_name: route?.params?.equipObj?.note,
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
          const local_id = Date.now().toString();
          useEquipmentAttachmentStore.getState().addOrUpdateAttachment({
            ...attachmentRecord,
            file_path: attachmentRecord?.path_url,
            original_file_path: sasUrl,
            id: attachmentRecord?.attachment_id,
            local_id,
            isUploading: false,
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

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };

  const [libraryExpanded, setLibraryExpanded] = React.useState(true);

  const toggleLibraryExpand = useCallback(() => {
    setLibraryExpanded(prev => {
      const newValue = !prev;
      EventRegister.emit('EXPANDED_LIBRARY', newValue);
      return newValue;
    });
  }, []);

  const expandAllEquipmentDetailsHandle = useCallback(() => {
    EventRegister.emit('EXPANDED_ALL_EQUIPMENT_DETAILS', true);
  }, []);

  const isValidReference = value =>
    value !== null && value !== undefined && String(value) !== '0' && String(value).trim() !== '';
  const headerEquipObj = route?.params?.equipObj;

  const getEquipmentReference = equipObj => {
    if (isValidReference(equipObj?.unit_reference)) {
      return equipObj?.unit_reference;
    }
    if (isValidReference(equipObj?.interface_number)) {
      return equipObj?.interface_number;
    }
    return equipObj?.equipment_id;
  };
  const equipmentReference = getEquipmentReference(headerEquipObj);

  const equipmentTitleText = route?.params?.equipObj?.note || rt(Strings.EQUIPMENTINFO);
  const fullEquipmentTitle = isValidReference(equipmentReference)
    ? `${equipmentTitleText} #${String(MathTruncStringHandler(equipmentReference))}`
    : equipmentTitleText;

  const [showTitleTooltip, setShowTitleTooltip] = React.useState(false);

  React.useEffect(() => {
    if (!showTitleTooltip) {
      return undefined;
    }
    const timer = setTimeout(() => setShowTitleTooltip(false), 2500);
    return () => clearTimeout(timer);
  }, [showTitleTooltip]);

  const showFullEquipmentTitle = () => {
    setShowTitleTooltip(true);
  };

  // Sized at the bar's limited icon scale, like the icons they hold.
  const backButtonWidth = barIconBox(iconSizeValue, barIconScale) + 8; // iconBg padding (4 each side)
  // Reserve only the icons the tab shows, so the title gets the rest: Details and
  // the add pages have two, Library one (back-button size), Work Orders none.
  const hasTwoRightIcons =
    scrName || route?.pageName === 'equipmentList' || route?.pageName === 'equipment';
  const rightIconZoneWidth = hasTwoRightIcons
    ? barIconBox(theme.iconSize.px26 + 8, barIconScale) * 2
    : libraryProp
      ? backButtonWidth
      : 0;
  // One rule on every tab, so the title never moves when the tab changes: a title
  // that fits centred between the Details icons (the widest zone) is centred on
  // the bar; a longer one starts right after the back button and runs as far
  // right as the tab's icons allow. Decided from the bar width, which is the same
  // on every tab (the title box isn't, and is measured a frame late on a switch).
  const titleBarPadding = barPadding(orientation);
  const titleBarInner = titleBarWidth - titleBarPadding.left - titleBarPadding.right;
  const widestSide = Math.max(
    backButtonWidth,
    barIconBox(theme.iconSize.px26 + 8, barIconScale) * 2,
  );
  const centredTitleRoom = titleBarInner - widestSide * 2 - 8; // title padding (4 each side)
  const titleMeasured = titleBarWidth > 0 && titleContentWidth > 0;
  const titleFitsCentred = titleContentWidth <= centredTitleRoom;
  // Before measuring, centre without a shift: a long title fills the box either way.
  const titleShift =
    titleMeasured && titleFitsCentred ? (rightIconZoneWidth - backButtonWidth) / 2 : 0;
  const titleJustify = titleMeasured && !titleFitsCentred ? 'flex-start' : 'center';

  return (
    <View style={{width: '100%', position: 'relative'}}>
      <View style={{width: '100%'}}>
        {/* Chrome, not content: the bar grows a little with the text and icon
            settings and then stops, so its title and every action keep their
            place at any size (theme/ScaleLimit). */}
        <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <View
          style={styles.threeViews(orientation)}
          onLayout={e => setTitleBarWidth(e.nativeEvent.layout.width)}>
          <View style={styles.backButtonView}>
            <Pressable
              testID={equipment_test_ids.equipment_icon}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_icon}
              style={styles.iconBg}
              onPress={handleBackButton}>
              <ArrowIcon width={iconSizeValue} height={iconSizeValue} />
            </Pressable>
          </View>
          <Pressable
            ref={titleTourRef}
            testID={equipment_test_ids.equipment_header_title_toggle}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_header_title_toggle}
            style={styles.titleViewFull}
            onPress={libraryProp ? toggleLibraryExpand : expandAllEquipmentDetailsHandle}
            onLongPress={showFullEquipmentTitle}>
            <View
              style={{
                flexDirection: 'row',
                width: '100%',
                paddingHorizontal: 4,
                justifyContent: titleJustify,
                alignItems: 'center',
                flexShrink:1,
                // The right icon zone differs from the back button, so the title box
                // isn't centred on the bar; shift a centred title by the difference
                // without shrinking the box the ellipsis truncation measures against.
                transform: [{translateX: titleShift}],
              }}>
              <View
                style={{flexDirection: 'row', flexShrink: 1, alignItems: 'center'}}
                onLayout={e => setTitleContentWidth(e.nativeEvent.layout.width)}>
              <View style={{flexShrink: isValidReference(equipmentReference) ? 1 : 1}}>
                <Text style={styles.titleColor(fontSize)} numberOfLines={1}>
                   {equipmentTitleText}
                </Text>
              </View>
              <View style={{marginTop: 1, flexShrink: 0}}>
                {isValidReference(equipmentReference) && (
                  <Text
                    numberOfLines={1}
                    style={styles.unitReferenceText(fontSize)}>
                    {' '} #{String(MathTruncStringHandler(equipmentReference))}
                  </Text>
                )}
              </View>
              </View>
            </View>
          </Pressable>
          <View style={styles.cameraIcon(rightIconZoneWidth)}>
            <View>
              {route?.pageName === 'equipmentList' ||
              route?.pageName === 'equipment' ? (
                <View style={styles.Addbutton}>
                  <Pressable
                    testID={equipment_test_ids.equipment_header_add_icon}
                    accessible={true}
                    accessibilityLabel={equipment_test_ids.equipment_header_add_icon}
                    style={styles.iconBg}
                    onPress={() => {
                      if (navigateToDuplicateScreen === true) {
                        SubNavigation({
                          to: ADDEQUIPMENT,
                          navigation: navigation,
                          params: {
                            sono: route?.sono,
                            custNo: route?.custNo,
                            customerName: route?.customerName,
                            interfacenumber:
                              route?.route?.params?.interfacenumber ||
                              route?.interfacenumber,
                            customerDesc:
                              route?.route?.params?.customerDesc ||
                              route?.customerDesc,
                            work_order_workflow_id:
                              route?.route?.params?.work_order_workflow_id || 0,
                            workorder_step_id: 0,
                            pageName: route?.pageName,
                            creation_type: 'Duplicate',
                            // route: route,
                            // from_screen: route?.from_screen,
                          },
                        });
                      } else {
                        SubNavigation({
                          to: CREATEEQUIPMENT,
                          navigation: navigation,
                          params: {
                            equipment_id: 0,
                            sono: route?.sono,
                            custNo: route?.custNo,
                            customerName: route?.customerName,
                            interfacenumber:
                              route?.route?.params?.interfacenumber ||
                              route?.interfacenumber,
                            customerDesc:
                              route?.route?.params?.customerDesc ||
                              route?.customerDesc,
                            work_order_workflow_id:
                              route?.route?.params?.work_order_workflow_id || 0,
                            workorder_step_id: 0,
                            type: 'Add',
                            refreshnewEquipment: refreshnewEquipment,
                            pageName: route?.pageName,
                          },
                        });
                      }
                    }}>
                    <AddIcon height={theme.iconSize.lg} width={theme.iconSize.lg} />
                  </Pressable>
                </View>
              ) : (
                statusData?.complete_status != 1 &&
                scrName && (
                  <View
                    ref={actionsTourRef}
                    collapsable={false}
                    style={{flexDirection: 'row', alignItems: 'center', gap: 0}}>
                    {canEditEquipment && (
                      <Pressable
                        testID={equipment_test_ids.equipment_edit}
                        accessible={true}
                        accessibilityLabel={equipment_test_ids.equipment_edit}
                        onPress={handleCreateButton}
                        style={[styles.iconBg, styles.rightIcon]}>
                        <BlackIcon width={iconSizeValue} height={iconSizeValue} />
                      </Pressable>
                    )}
                    <Pressable
                      testID={equipment_test_ids.equipment_header_share}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_header_share}
                      onPress={isConnected && handleShare}
                      disabled={!isConnected}
                      style={[styles.iconBg, {opacity: isConnected ? 1 : 0.4}]}>
                      <ShareIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
                  </View>
                )
              )}
            </View>
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              {libraryProp && (
                <Pressable
                  ref={attachTourRef}
                  testID={equipment_test_ids.equipment_header_attachment_add_icon}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_header_attachment_add_icon}
                  style={styles.iconBg}
                  onPress={handleAttachModal}>
                  <SvgTint color={themeColors.bodyText} surface={themeColors.body}>
                    <GalleryAddIcon width={iconSizeValue} height={iconSizeValue} />
                  </SvgTint>
                </Pressable>
              )}
            </View>
          </View>
        </View>
        </ScaleLimit>

        <View style={styles.eqinfoDetails}>
          <Pressable
            ref={customerTourRef}
            testID={equipment_test_ids.equipment_header_customer_name}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_header_customer_name}
            onPress={() => {
              let params = route.params ? route?.params : route;
              // params = params.custNo ? params : params?.params;
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: params?.custNo || params?.custId || params?.custItem,
                wonum: params?.sono,
                interfacenumber: params?.interfacenumber,
                custName: params?.customerName || params?.custName,
                from_screen: 'equipment',
              });
            }}>
            <Text
              numberOfLines={1}
              style={[styles.eqinfoDetailsText(fontSize), { color: themeColors.link }]}>
              {route?.customerName ||
                route?.params?.route?.customerName ||
                route?.custName ||
                custNameFromdb?.name ||
                route?.params?.custName}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.bottomLine, {borderBottomColor: themeColors.tertiary}]} />
      </View>
      <TitleTooltipModal visible={showTitleTooltip} text={fullEquipmentTitle} />
        {videoModalVisible && (<VideoModal
          handleVideoModal={() => {
            setvideoModalVisible(false);
            setVideoSwitch(false);
            setSelectedDocPickerModalVisible(false);
          }}
          handleVideoCloseModal={videoModalVisible}
          switchCameraFun={switchVideoFun}
          takeVideo={handleStartRecording}
          stopRecording={stopRecording}
          RecVideo={RecVideo}
          cameraFlip={videoSwitch}
          isSaving={cameraLoading}
        />)}
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        navigation={navigation}
        sono={route?.sono}
        // handleNewStatusPush={handleNewStatusPush}
      />

      {selectedDocPickerModalVisible && (<AttachPickerModal
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={attachpickerRoute}
        selectedStep={route?.params}
        handleimg={handleimgChange}
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
        reference_id={MathTruncHandler(route?.params?.equipmentId)}
        reference_type={notesTagsTypes.equipment}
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

      {cameraModalVisible && (
        <CameraModal
          handleCameraModal={() => {
            setcameraModalVisible(false);
            setSelectedDocPickerModalVisible(false);
          }} // Handle camera modal close
          handleCameraCloseModal={cameraModalVisible} // Directly passing visibility state here
          navigation={navigation}
          route={route}
          takePicture={takePicture}
          switchCameraFun={switchCameraFun}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setcameraSwitch}
          loading={cameraLoading}
          setloading={setcameraLoading}
        />
      )}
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
      {sharingModal ? (
        <SharingOptionsModal
          visible={sharingModal}
          close={() => setSharingModal(false)}
          url={shareUrl}
          item={route?.params}
          custId={shareCustId}
          equipObj={shareEquipObj}
        />
      ) : null}
    </View>
  );
};
export default EquipDynamicHeader;

// scaleIconBox() at the bar's limited icon scale (scaleIconBox is not limited).
const barIconBox = (size, iconScale) =>
  PixelRatio.roundToNearestPixel(size * iconScale);

const barPadding = orientation => ({
  left: scale(4),
  right: orientation?.includes?.('LANDSCAPE') ? scale(4) : moderateScale(12),
});

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
    borderBottomColor: Colors.blue7,
  },
  jobStatusStyle: {
    alignSelf: 'flex-end',
    marginRight: 1,
    marginTop: 8,
  },
  eqinfoDetails: {
    flexDirection: 'row',
    marginLeft: 5,
    // marginTop: 5,
    justifyContent: 'space-between',
  },
  titleViewFull: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
    zIndex: 10,
  },
  // fixed width (icon + background padding) so the title doesn't shift when tabs show a different number of icons
  cameraIcon: width => ({
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'flex-end',
    alignItems: 'center',
    width,
  }),
  eqinfoDetailsText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.LibText,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  eqinfoDetailsText2: {
    fontWeight: theme.fontWeight.bold,
    color: Colors.INBLACK,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    // backgroundColor: 'red',
    // width: (WINDOWWIDTH * 50) / 100,
  }),
  backButtonIcon: iconSize => ({
    marginTop: 2,
    width: scaleIconBox(theme.iconSize.px25),
    height: scaleIconBox(theme.iconSize.px25),
  }),
  headerDetails: {
    marginTop: 40,
  },
  threeViews: orientation => ({
    width: '100%',
    // backgroundColor: 'red',
    alignSelf:'center',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'center',
     paddingLeft: barPadding(orientation).left,
     paddingRight: barPadding(orientation).right,
    //  backgroundColor:'red',
    marginTop: 1,
  }),
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterMainTop: {
    flexDirection: 'row',
  },
  editIconStyle: iconSize => ({
    // marginTop: 2,
    width: scaleIconBox(theme.iconSize.px18),
    height: scaleIconBox(theme.iconSize.px18),
    resizeMode: 'contain',
  }),
  backButtonView: {
    justifyContent: 'center',
  },
  rightIcon: {},
  iconBg: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitReferenceText: (fontSize) => ({
    fontFamily: theme.fontFamily.bold,
    flexShrink: 1,
    color: Colors.black3,
    fontSize: theme.fontSize.px19,
  }),
});
