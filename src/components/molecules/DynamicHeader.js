import React, {useState,useEffect, useMemo, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
  PixelRatio,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme, SvgTint, useThemeColors} from '../../theme';
import {ScaleLimit, applyLimit, useLimitedIconScale, HEADER_SCALE_LIMIT} from '../../theme/ScaleLimit';
import {
  paddingValues,
  alignProps,
  FlexProps,
  JustifyContentProps,
  IconNames,
  AttachmentDimensions,
  scaleIconBox,
} from '../../utils/Values';

import RNFS from 'react-native-fs';
import {
  ADD_WORKFLOW_PAGE,
  DYNAMICHEADER,
  WINDOWWIDTH,
  Status,
  notesTagsTypes,
  TOP_CUST_TABS_NAVIGATION,
  WORK_ORDER_DETAILS,
  APIMETHODS,
  CONTENT_TYPE,
  ACCEPT,
  TERMINAL_ASSIGNMENT_STATUSES,
  APPLY_COLLECT_PAYMENTS,
  PAYMENT_PROCESS_SCREEN,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import {StackActions, useIsFocused} from '@react-navigation/native';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomerModal from '../../screens/workorder/modals/customermodal/CustomerModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../FontSizeContext';
import {
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import CameraModal from '../../screens/workflow/CameraModal';
import VideoModal from '../../screens/workflow/VideoModal';
import {insertAttachmentLinks, uploadMediaToBlob, uploadVideoToBlob} from '../../services/AttachmentServices';
import {checkWorkOrderAttachmentExists, insertAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import ArrowIcon from '../../assets/Images/arrow.svg';
import useIsConnected from '../atoms/useIsConnected';
import AddIcon from '../../assets/Images/plus.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import { generateUuidGlobal } from '../../services/Uuid';
import { workflows_test_ids, work_order_test_ids } from '../../utils/AutomationTestId';
import { useWalkthroughTarget } from '../organisms/walkthrough/walkthroughRegistry';
import { getWoName } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import useRegistryStore from '../../store/RegistryStore';
import usePartsStore from '../../store/PartsStore';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../organisms/DataSyncModal';
import useLabourStore, { useIsLabourHalted } from '../TopDetailLabour/LabourStore';
import { useAuthStore, useLoginDetailsStore } from '../../store/globalStore';
import Environment from '../../config/Environment';
import { shallow, useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { moderateScale, scale } from '../../utils/Responsive';
import useWorkOrderDetailsStore from '../../screens/workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../screens/workorderdetails/WoDetailsStyles';
import { VideoUploadProgressModal } from './VideoUploadProgressModal';
import PartsCancelDiscardModal from '../../screens/Parts/modal/PartsCancelDiscardModal';
import { MathTruncStringHandler } from '../MathTruncHandler';
import AttachmentRenameModal from '../../screens/workorder/modals/wolistimagemodal/AttachmentRenameModal';
import { getRolePermission } from '../../utils/rolePermissions';
import { useRenamedText } from '../../Hooks/usePageNames';
import useWorkflowUIStore from '../../screens/workflow/WorkflowStore/stores/WorkflowUIStore';
import TitleTooltipModal from './TitleTooltipModal';
import WoStatusSyncIcon from './WoStatusSyncIcon';

const formatSpeed = (bps) => {
  if (!bps || bps <= 0) return null;
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  if (bps >= 1024)        return `${Math.round(bps / 1024)} KB/s`;
  return '< 1 KB/s';
};

const DynamicHeader = ({
  route,
  navigation,
  title,
  assignmentId,
  customerNameField,
  isReadOnly,
  isWorkflowLocked,
  onReadOnlyPress,
  onGoToWorkflow,
  hideRightIcons,
  onClose,
  // Page tour that points at this header; only work order details passes it,
  // so the other screens sharing this header register nothing.
  walkthroughTourId = null,
}) => {
  const {fontSize} = useFontSize();
  const themeColors = useThemeColors();
  const titleTourRef = useWalkthroughTarget(walkthroughTourId, 'title');
  const customerTourRef = useWalkthroughTarget(walkthroughTourId, 'customer');
  const statusTourRef = useWalkthroughTarget(walkthroughTourId, 'status');
  const actionsTourRef = useWalkthroughTarget(walkthroughTourId, 'actions');
  // Icon scale inside the limited header bar (see HEADER_SCALE_LIMIT).
  const barIconScale = applyLimit(useLimitedIconScale(), HEADER_SCALE_LIMIT);
  const woStatus = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId]?.status,
    shallow
  );
  const canEditWorkOrder = getRolePermission('workOrders.details.edit');
  const canCreateWorkflow = getRolePermission('workOrders.details.tabs.workflows.create');

  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
  const setStatusData = useLabourStore(state => state.setStatusData);
  const statusData = useLabourStore(state => state.statusData);
  const [isInSelection, setIsInSelection] = useState(false);
  // Measured for the title recentring below (title row width, title width).
  const [titleRowWidth, setTitleRowWidth] = useState(0);
  // Built-in title text with the sponsor's page names (display only).
  const rt = useRenamedText();
  const [titleWidth, setTitleWidth] = useState(0);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] = useState(false);
  // Width of the icons on the right; the centred title is inset by it so it
  // never runs underneath them - they grow with the device font size.
  const [workFlowsHeaderModalVisable, setWorkFlowsHeaderModalVisable] = useState(false);
  const [custAttachmentsModal, setCustAttachmentsModal] = useState('');
  const [CustomerModalVisible, setCustomerModalVisible] = useState(false);
  const [cameraModalVisible, setcameraModalVisible] = useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] = useState(false);
  const [cameraLoading, setcameraLoading] = useState(false);
  const [cameraSwitch, setcameraSwitch] = useState(false);
  const [RecVideo, setRecVideo] = useState(false);
  const [videoModalVisible, setvideoModalVisible] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [uploadMediaLabel, setUploadMediaLabel] = useState('video');
  const [workOrderName, setWorkOrderName] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [showTitleTooltip, setShowTitleTooltip] = useState(false);
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);
  const pendingNavRef = useRef(null);
  const [filenameConflict, setFilenameConflict] = useState({ visible: false, name: '' });
  const filenameConflictCallbackRef = useRef(null);

  const promptFilenameConflict = (attemptedName) => new Promise((resolve, reject) => {
    filenameConflictCallbackRef.current = { resolve, reject };
    setFilenameConflict({ visible: true, name: attemptedName });
  });
  const RegistrycartCounter = useRegistryStore(state => state.RegistrycartCounter);
  const RegistryHandleBulkDataCartCounter = useRegistryStore(state => state.RegistryHandleBulkDataCartCounter);
  const { handleBulkDataCartCounter } = usePartsStore();
  const { workOrdersById, removeAssignmentById, assignmentFilterMode, hasAdHocDownloads } = useWorkOrderListStore.getState();

  const HeaderName = () => {
    
  if (!customerNameField?.view) { 
    return route?.woName;
  }
  return route?.customerName ?? route?.woObject?.Customer?.name;
};
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const isLunchTask = useMemo(() => {
    return Boolean(
      route?.woObject?.isTaskLunch ??
      route?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );
  }, [route?.woObject]);

 
  const orientation = HandleModeChange();

  // Fixed reservation for the right-hand icon zone (context action icon +
  // ellipsis menu, the max the row ever shows), recomputed with the icon scale so
  // the title's padding never depends on a post-mount measurement and stays
  // put when a screen shows fewer icons. Held to the bar's limit, like the
  // icons it reserves room for.
  const rightZoneWidth = barIconBox(theme.iconSize.px25 + 8, barIconScale) * 2 + 10;
  // Offline, the sync icon sits beside the back button, so the left zone
  // reserves its width too and the title never runs under it.
  const isConnected = useIsConnected();
  const leftZoneWidth = BACK_BUTTON_WIDTH + (isConnected ? 0 : SYNC_ICON_WIDTH);
  // Shift that centres the title on the screen, capped at the free space on
  // either side of it inside the padded row, so a long title never moves under
  // the right-hand icons - nor, offline, where the left zone (back + sync) can
  // be the wider one and the shift is leftward, under the sync icon.
  const titleCenterOffset = (rightZoneWidth - leftZoneWidth) / 2;
  const titleFreeRight = Math.max(
    0,
    (titleRowWidth - leftZoneWidth - rightZoneWidth - titleWidth) / 2,
  );
  const titleShift = Math.max(
    -titleFreeRight,
    Math.min(titleCenterOffset, titleFreeRight),
  );

  useEffect(() => {
    if (!showTitleTooltip) {
      return undefined;
    }
    const timer = setTimeout(() => setShowTitleTooltip(false), 2500);
    return () => clearTimeout(timer);
  }, [showTitleTooltip]);

  const showFullTitle = () => {
    setShowTitleTooltip(true);
  };

  const handleNewStatusPush = newStatus => {
    const updateWorkOrderFields = useWorkOrderListStore.getState().updateWorkOrderField;

    updateWorkOrderFields(assignmentId, 'status', newStatus?.data?.status);
    saveUserInLocalStorageAsync(newStatus?.data?.status, 'PrevS');
  };

  const getStatusData = newStatus => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM status where status = ?',
        [newStatus],
        async (_, results) => {
          if (results.rows.length > 0) {
            const statusData = [];
            for (let i = 0; i < results.rows.length; i++) {
              statusData.push(results.rows.item(i));
            }
            setStatusData(statusData[0]);
          } else {
            setStatusData({});
          }
        },
        (_, error) => {
          console.error('Error fetching status:', error);
          return true;
        },
      );
    });
  };
  useEffect(() => {
   getStatusData(woStatus);
  }, [woStatus]);

  useEffect(() => {
    const listener = EventRegister.addEventListener(
      'Wo status change',
      (updatedStatus) => {
        getStatusData(updatedStatus);
      }
    );
    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [route]);

  const getActionOnHeader = () => {
    if (title === Strings.WODETAIL) {
      setDetailsHeaderModalVisable(true);
    }
    else if (title === Strings.WORKFLOW) {
      setWorkFlowsHeaderModalVisable(true);
    }
    else if (title === Strings.MEDIACENTER2) {
      setDetailsHeaderModalVisable(true);
    }
    else if (title === Strings.REGISTRY) {
      const hasChange = Object.values(RegistrycartCounter || {}).some(
        item => item?.isChange === true
      );
      if (hasChange) {
        EventRegister.emit('REGISTRY_SHOW_ADD_MODAL', true);
      } else {
        setDetailsHeaderModalVisable(true);
      }
    }
  };

  const handleCloseDetailHeaderModal = () => {
    setDetailsHeaderModalVisable(false);
  };

  const handleCloseWorkflowModal = () => {
    setWorkFlowsHeaderModalVisable(false);
  };

  const expandAllWorkflowsHandle = async () => {
    useWorkflowUIStore.getState().toggleAllWorkflowSections();
  };

  const expandAllWorkOrderDetailsHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_WORKORDER_DETAILS', true);
  };
    const expandAllMediaHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_MEDIA', true);
  };

  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    setCustAttachmentsModal(!custAttachmentsModal);
  };

  const handleTakeaPhoto = () => {
    setSelectedDocPickerModalVisible(false);
    setCustAttachmentsModal(false);
    setcameraLoading(false);
    setTimeout(() => setcameraModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const handleTakeaVideo = () => {
    setSelectedDocPickerModalVisible(false);
    setCustAttachmentsModal(false);
    setcameraLoading(false);
    setTimeout(() => setvideoModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const takePicture = async photos => {
    const photoArray = Array.isArray(photos) ? photos : (photos ? [photos] : []);
    if (!photoArray.length) return;
    setcameraModalVisible(false);
    setUploadMediaLabel(photoArray.length > 1 ? 'images' : 'image');
    setIsVideoUploading(true);
    setUploadProgress(0);
    const woOrRefId = route.sono || route?.wonum || route?.custItem;
    let batchSuffix = 0;
    for (let i = 0; i < photoArray.length; i++) {
      const photo = photoArray[i];
      const batchBase = (i / photoArray.length) * 100;
      const batchShare = 1 / photoArray.length;
      setUploadProgress(batchBase);
      batchSuffix++;
      try {
        const uploadPath = photo.uploadPath || photo.path;
        let uploadMeta = {
          reference_id: woOrRefId,
          reference_type: route?.custItem ? 10 : 100,
          work_order_id: woOrRefId,
          display_name: route?.woName,
          starting_suffix: batchSuffix,
        };
        let result;
        let silentRetries = 0;
        while (true) {
          try {
            result = await uploadMediaToBlob(uploadPath, uploadMeta, p => setUploadProgress(batchBase + batchShare * p));
            break;
          } catch (uploadErr) {
            if (uploadErr.code !== 'FILENAME_EXISTS') throw uploadErr;
            if (silentRetries < 20) {
              // Silently keep incrementing suffix until a free slot is found
              silentRetries++;
              const attempted = uploadErr.attemptedFileName || '';
              const dotIdx = attempted.lastIndexOf('.');
              const nameNoExt = dotIdx > 0 ? attempted.slice(0, dotIdx) : attempted;
              const fileExt = dotIdx > 0 ? attempted.slice(dotIdx) : '';
              const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
              const autoName = suffixMatch
                ? `${suffixMatch[1]}_${parseInt(suffixMatch[2]) + 1}${fileExt}`
                : `${nameNoExt}_2${fileExt}`;
              batchSuffix++;
              uploadMeta = { ...uploadMeta, file_name: autoName, starting_suffix: undefined };
            } else {
              // 20 silent attempts exhausted — ask user to rename
              silentRetries = 0;
              const newName = await promptFilenameConflict(uploadErr.attemptedFileName || uploadMeta.file_name || '');
              uploadMeta = { ...uploadMeta, file_name: newName, starting_suffix: undefined };
            }
          }
        }
        if (result?.attachmentRecord) {
          const {attachmentRecord, sasUrl, localPath} = result;
          EventRegister.emit('EventListener for Library add', {
            ...attachmentRecord,
            file_path: attachmentRecord?.path_url,
            original_file_path: localPath || sasUrl,
            id: attachmentRecord?.attachment_id,
          });
          if (
            attachmentRecord?.reference_type === notesTagsTypes.work_order_step ||
            attachmentRecord?.reference_type === notesTagsTypes.work_order
          ) {
            useWorkOrderListStore.getState().getWoStatsBasedOnId(
              attachmentRecord?.work_order_id, {attachment: true});
          }
        }
      } catch (photoError) {
        if (photoError?.message === 'cancelled') {
          // User dismissed the rename modal — skip this photo silently
        } else {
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

  
  const resetLoadingStates = () => {
    setcameraLoading(false);
    setIsVideoUploading(false);
    setUploadProgress(0);
    setUploadSpeed(0);
    setCompressionProgress(0);
  };

  const handleMediaCaptured = async (video, type, batchContext = null) => {
    if (type !== 'video') return;

    setvideoModalVisible(false);
    setVideoSwitch(false);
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
    const woOrRefId = route.sono || route?.wonum || route?.custItem;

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
          reference_id:   MathTruncStringHandler(woOrRefId),
          reference_type: route?.custItem ? notesTagsTypes.customer : notesTagsTypes.work_order,
          work_order_id:  MathTruncStringHandler(woOrRefId),
          maxSizeMB: 1000,
          display_name: route?.woName,
        },
        {
          onProgress: p => { up.target = p; },
          onSpeed:    s => { currentSpeed = s; },
          onCompressionProgress: p => batchContext ? setCompressionProgress(Math.round(batchBase + batchShare * p)) : setCompressionProgress(p),
        },
      );

      const { attachmentRecord, sasUrl, localPath } = result;
      EventRegister.emit('EventListener for Library add', {
        ...attachmentRecord,
        file_path:          attachmentRecord?.path_url,
        original_file_path: localPath || sasUrl,
        id:                 attachmentRecord?.attachment_id,
      });

      if (
        attachmentRecord?.reference_type === notesTagsTypes.work_order_step ||
        attachmentRecord?.reference_type === notesTagsTypes.work_order
      ) {
        useWorkOrderListStore.getState().getWoStatsBasedOnId(
          attachmentRecord?.work_order_id,
          { attachment: true },
        );
      }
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
    stopRecordingHandler()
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
    const local_id = inpObj.uuid_uuid || await generateUuidGlobal();
    try {
      const ft = inpObj?.file_type || inpObj?.type || '';
      // For a batch, set the label and open the modal once on the first file only.
      // Using "files" as the label for multi-file batches avoids the label
      // flickering between "image" / "File" / etc. as each file uploads.
      if (!batchContext || batchContext.index === 0) {
        const batchLabel = batchContext && batchContext.total > 1
          ? 'files'
          : ft.startsWith('image/') ? 'image' : ft.startsWith('video/') ? 'video' : 'File';
        setUploadMediaLabel(batchLabel);
        setIsVideoUploading(true);
      }
      // Seed progress at the start of each file's slice so the ring never jumps back to 0.
      // e.g. file 1 of 3 starts at 0%, file 2 of 3 starts at 33%, file 3 starts at 66%.
      const batchBase  = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
      const batchShare = batchContext ? 1 / batchContext.total : 1;
      setUploadProgress(batchBase);
      // EventRegister.emit('EventListener for Library add', { ...inpObj, local_id, uuid_uuid: local_id });
      const result = await uploadMediaToBlob(
        inpObj.file_path || inpObj.uri,
        {
          reference_id: inpObj.reference_id,
          reference_type: inpObj.reference_type,
          work_order_id: inpObj.work_order_id,
          uuid_uuid: local_id,
          display_name: route?.woName,
        },
        p => setUploadProgress(batchBase + batchShare * p),
      );
      if (result?.attachmentRecord) {
        const { attachmentRecord, sasUrl, localPath } = result;
        EventRegister.emit('EventListener for Library add', {
          ...attachmentRecord,
          file_path: attachmentRecord?.path_url,
          original_file_path: localPath || sasUrl,
          id: attachmentRecord?.attachment_id,
          local_id,
        });
        if (
          attachmentRecord?.reference_type === notesTagsTypes.work_order_step ||
          attachmentRecord?.reference_type === notesTagsTypes.work_order
        ) {
          useWorkOrderListStore.getState().getWoStatsBasedOnId(
            attachmentRecord?.work_order_id, { attachment: true });
        }
      }
    } catch (error) {
      Alert.alert('Upload failed', error.message || 'Please try again.');
    } finally {
      setSelectedDocPickerModalVisible(false);
      setCustAttachmentsModal(false);
      // For a batch upload, only dismiss the modal after the last file.
      if (!batchContext || batchContext.isLast) {
        resetLoadingStates();
      }
    }
    return true;
  };

const getTitleConfig = () => {
  const interfaceNumber = `${route?.interfacenumber ? route?.interfacenumber : route?.sono}`;
  const woName = HeaderName() ?? '';
  let onPressHandler = null;

  switch (title) {
    case Strings.WORKFLOW:
      onPressHandler = expandAllWorkflowsHandle;
      break;
    case Strings.WODETAIL:
      onPressHandler = expandAllWorkOrderDetailsHandle;
      break;
    case Strings.MEDIACENTER2:
      onPressHandler = expandAllMediaHandle;
      break;
    case Strings.REGISTRY:
      onPressHandler = ()=>{};
      break;
    case APPLY_COLLECT_PAYMENTS:
      onPressHandler = () => {};
      break;
    case PAYMENT_PROCESS_SCREEN:
      onPressHandler = () => {};
      break;
    default:
      return null;
  }

  if (title === APPLY_COLLECT_PAYMENTS) {
    return {
      onPress: onPressHandler,
      // labelPrefix: APPLY_COLLECT_PAYMENTS,
      labelPrefix: 'Collect Payment',
      labelSuffix: '',
      fullWidth: true,
    };
  }

  if (title === PAYMENT_PROCESS_SCREEN) {
    return {
      onPress: onPressHandler,
      labelPrefix: 'Payment',
      labelSuffix: '',
      fullWidth: true,
    };
  }

  // Build prefix: use woName if available, else fallback
  const rawPrefix =  woName;
  const headerNumber = (!interfaceNumber || interfaceNumber == '0') ? route?.sono : interfaceNumber;
  return {
    onPress: onPressHandler,
    labelPrefix: ` ${route?.woName ?? route?.customerName ?? rt('Work Order')}`,
    labelSuffix: `#${headerNumber}`,
  };
};

const config = getTitleConfig();

  const navigateToEditWorkOrderHandler = () => {
    if (!canEditWorkOrder) return;
    if (isReadOnly) { onReadOnlyPress?.(); return; }
    SubNavigation({
      to: 'CreateWorkOrderUi',
      params: { ...route, type: 'Edit', from_screen: WORK_ORDER_DETAILS, uuid_id: route?.sono, woName: route?.woName || '', assignmentId },
      navigation: navigation,
    });
  };

  const navigateToAddWorkflowScreen = () => {
    if (!canCreateWorkflow) return;
    if (isReadOnly || isWorkflowLocked) { onReadOnlyPress?.(); return; }
    SubNavigation({
      to: ADD_WORKFLOW_PAGE,
      params: route,
      navigation: navigation,
    });
  };

const navigateToCustomerScreen = () => {
  const hasChange = title === Strings.REGISTRY && Object.values(RegistrycartCounter || {}).some(
    item => item?.isChange === true
  );
  const customerNavTarget = () => navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
    screen: 'INFO_CUSTOMER',
    custItem: route?.custNo || route?.custId,
    wonum: route?.sono,
    interfacenumber: route?.interfacenumber,
    custName: route?.customerName,
    woName: route?.woName ?? '',
    assignmentId: assignmentId,
  });
  if (hasChange) {
    pendingNavRef.current = customerNavTarget;
    setMessageModalVisible(true);
  } else {
    customerNavTarget();
  }
};

  const RenderTitleAction = () => {

    if (statusData?.complete_status == 1) return <View />;

    switch (title) {
      case Strings.WODETAIL:
        return (
          <View style={styles.buttonContainerStyle}>
            {canEditWorkOrder && (
            <Pressable
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
            testID={work_order_test_ids.work_order_edit}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_edit}
             onPress={navigateToEditWorkOrderHandler}
             >
              <Icon name={IconNames.PENCIL} size={theme.iconSize.px25}
               />
            </Pressable>
            )}
          </View>
        );

      case Strings.MEDIACENTER2:
        return (
          <View style={styles.buttonContainerStyle}>
            <Pressable
             hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
             testID={work_order_test_ids.work_order_header_attachment_add_icon}
             accessible={true}
             accessibilityLabel={work_order_test_ids.work_order_header_attachment_add_icon}
              onPress={handleAttachModal}>
              <SvgTint color={themeColors.bodyText} surface={themeColors.body}>
                <GalleryAddIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />
              </SvgTint>
            </Pressable>
          </View>
        );
      
      case Strings.WORKFLOW:
        return (
           <View
              pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}
              style={{ opacity: statusData?.complete_status == 1 ? 0.5 : 1 }}>
              {canCreateWorkflow && (
              <Pressable
                testID={workflows_test_ids.add_workflows_button}
                accessible={true}
                accessibilityLabel={workflows_test_ids.add_workflows_button}
                onPress={navigateToAddWorkflowScreen}
                style={{ paddingRight: 7 }}>
                <AddIcon
                  width={theme.iconSize.px25}
                  height={theme.iconSize.px25}
                  color={Colors.shadow}
                  style={styles.filterMain(
                    barIconScale,
                    statusData?.complete_status == 1
                  )}
                />
              </Pressable>
              )}
            </View>
        )

      default:
        return <View />;
    }
  };

const pruneAssignmentIfTerminal = () => {

  if (assignmentFilterMode === 'all' || hasAdHocDownloads) return;

  Object.keys(workOrdersById).forEach(id => {
    if (workOrdersById[id]?.isRemotePreview) return;
    const assignStatus = workOrdersById[id]?.assignStatus;
    if (assignStatus && TERMINAL_ASSIGNMENT_STATUSES.includes(String(assignStatus).toUpperCase())) {
      removeAssignmentById(id);
    }
  });
};

const backNavigationHandler = () => {
  const hasChange = Object.values(RegistrycartCounter || {}).some(
    item => item?.isChange === true
  );

  if (hasChange) {
    pendingNavRef.current = () => navigation.dispatch(StackActions.popToTop());
    setMessageModalVisible(true);
  } else {
    pruneAssignmentIfTerminal();
    if(Object.hasOwn(route,"isRemoveAssignment") && route?.isRemoveAssignment && route?.assignmentId){
         removeAssignmentById(route?.assignmentId);
    }
    navigation.dispatch(StackActions.popToTop());
  }
};
  const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}

  const handleDiscard = () => {
    setMessageModalVisible(false);
    RegistryHandleBulkDataCartCounter({ type: 'RESET_CART' });
    pruneAssignmentIfTerminal();
    if (pendingNavRef.current) {
      pendingNavRef.current();
      pendingNavRef.current = null;
    } else {
      navigation.goBack();
    }
  };

    const handleCancel = () =>{
    setMessageModalVisible(false);
  }

  return (
    <>
    <View style={styles.headerRoot}>
      {/* Chrome, not content: the bar grows a little with the text and icon
          settings and then stops, so its title and every action keep their
          place at any size (theme/ScaleLimit). */}
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
      <View style={styles.threeViews(orientation)}>
        <View style={styles.backButtonView}>
            <Pressable
              testID={work_order_test_ids.work_order_details}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_details}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={onClose ?? backNavigationHandler}
              style={({ pressed }) => [
                {
                  opacity: pressed ? 0.5 : 1,
                }
              ]}
            >
              {/* {onClose && title !== APPLY_COLLECT_PAYMENTS */}
              {onClose
                ? <Icon name="close" size={theme.iconSize.base} color={Colors.black3} />
                : <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
              }
            </Pressable>
            {!isConnected && <CommonSyncIcon
              SyncErrorMsgModal={handleSyncPress}
            />}   
        </View>
         
        <View
          style={[
            styles.titileView,
            hideRightIcons
              ? { paddingHorizontal: leftZoneWidth }
              : { paddingLeft: leftZoneWidth, paddingRight: rightZoneWidth },
          ]}
          pointerEvents={isReadOnly ? 'none' : 'auto'}
          onLayout={e => setTitleRowWidth(e.nativeEvent.layout.width)}>

   {config && (
  <Pressable
    ref={titleTourRef}
    testID={work_order_test_ids.work_order_name_on_header}
    accessible={true}
    accessibilityLabel={work_order_test_ids.work_order_name_on_header}
    onPress={config.onPress}
    onLongPress={showFullTitle}
    onLayout={e => setTitleWidth(e.nativeEvent.layout.width)}
    style={[
      styles.mainNameView,
      orientation === Strings.LANDSCAPE && { width: '85%', maxWidth: '85%' },
      // Left/right zones differ in width (back button vs icon cluster); the
      // padding above is sized to each side rather than the larger of the
      // two, so recentre the rendered title by the difference - but only by
      // the room beside it: a long title shifted the full amount ran under
      // the right-hand icons.
      !hideRightIcons && { transform: [{translateX: titleShift}] },
    ]}
  >
    <View
      style={[styles.prefixView, orientation === Strings.LANDSCAPE && { width: '100%', justifyContent: 'center' }]}
    >
      {/* The title floats (absolute) over the back/action row, so it adds
          no height to it: past a point a larger device font size would spill
          onto the customer row below. Both parts are capped alike. */}
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        maxFontSizeMultiplier={1.2}
        // The prefix (name) is what shrinks; the #number suffix keeps its
        // full width online and offline.
        style={[
          styles.titleColor(fontSize, orientation),
          { flexShrink: 1 },
        ]}
      >
        {isLunchTask ? Strings.LUNCH : config.labelPrefix}
      </Text>

      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        maxFontSizeMultiplier={1.2}
        style={[
          styles.titleColor(fontSize, orientation),
           { flexShrink: 0, marginRight: scale(15) }
        ]}
      >
         {' '}{config.labelSuffix}
      </Text>
    </View>
  </Pressable>
)}

        </View>
        
        {!isLunchTask && !hideRightIcons && <View
          ref={actionsTourRef}
          collapsable={false}
          style={styles.filterMainTop}>
        <View pointerEvents={isReadOnly ? Status.NONE : Status.AUTO}>
          {RenderTitleAction()}
        </View>
          <Pressable
           hitSlop={{ top: 10, bottom: 10, left: 0, right: 10 }}
          onPress={getActionOnHeader}
          testID={workflows_test_ids.workflow_action_header_dots}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_action_header_dots}>
            <Icon
              name={IconNames.ELLIPSISVERTICAL}
              size={theme.iconSize.px25}
              style={{color: Colors.black}}
            />
          </Pressable>
        </View>}
      </View>
      </ScaleLimit>

      <View style={styles.woView}>
        <View style={styles.direction}>
          <Pressable
          ref={customerTourRef}
          hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }}
          testID={work_order_test_ids.work_order_header_customer_name}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_header_customer_name}
          onPress={navigateToCustomerScreen}>
            <Text
              numberOfLines={1}
              style={[styles.custName(orientation, fontSize), { color: themeColors.link }]}>
              {route?.customerName || route?.custName}
            </Text>
          </Pressable>
        </View>
        <View ref={statusTourRef} collapsable={false} style={{ flexDirection: 'row', alignItems: alignProps.ITEMSCENTER, alignSelf: alignProps.FLEXEND }}>
          <Text
            style={{
              alignSelf: alignProps.FLEXEND,
              marginRight: 1,
              marginTop: 3,
              fontSize: theme.fontSize.md,
              color: statusData?.color?.length > 0  ? statusData?.color : Colors.STATUS_DEFAULT_COLOR,
            }}>
            {woStatus || statusData?.status}
          </Text>
          {/* yellow / green / red: the last status change sending, synced, refused by the ERP */}
          <WoStatusSyncIcon
            workOrderId={route?.sono}
            testID={work_order_test_ids.work_order_header_status_sync}
            style={{ marginTop: 3 }}
          />
        </View>
      </View>
      <View style={[styles.bottomLine(orientation,statusData?.color)]} />
      </View>
      {config && (() => {
        const titleTooltipText = isLunchTask
          ? Strings.LUNCH
          : `${config.labelPrefix ?? ''} ${config.labelSuffix ?? ''}`.trim();
        return (
          <TitleTooltipModal
            visible={showTitleTooltip && titleTooltipText.length > 0}
            text={titleTooltipText}
          />
        );
      })()}
      {isInSelection && (<SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />)}
      {CustomerModalVisible && (<CustomerModal
        closeCustomerModal={() => setCustomerModalVisible(false)}
        custModalVisible={CustomerModalVisible}
        custItem={route?.woObject}
        customerName={route?.customerName}
        custNo={route?.custNo}
        params={DYNAMICHEADER}

        />)}
      <WorkFlowHeaderModal
        handleWorkFlowHeaderModal={handleCloseWorkflowModal}
        handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
        navigation={navigation}
        route={route}
        status={statusData}
        sono={route?.sono}
        title={title}
        handleNewStatusPush={handleNewStatusPush}
        showHideFields={showHideFields}
        assignmentId={assignmentId}
      />
      <DetailHeaderModal
        handleWorkFlowHeaderModal={handleCloseDetailHeaderModal}
        handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
        navigation={navigation}
        route={route}
        isSearch={Strings.GLOBALSEARCH}
        handleNewStatusPush={handleNewStatusPush}
        title={title}
        reference_type={notesTagsTypes.work_order}
        reference_id={route?.sono}
        status={statusData}
        showHideFields={showHideFields}
        assignmentId={assignmentId}
        onGoToWorkflow={onGoToWorkflow}
      />

      {(selectedDocPickerModalVisible || custAttachmentsModal) && (<AttachPickerModal
        handleAttachPickerModal={() => {
          setSelectedDocPickerModalVisible(false),
            setCustAttachmentsModal(false);
        }}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={route}
        selectedStep={''}
        handleimg={handleimgChange}
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
        reference_id={route?.sono}
        reference_type={notesTagsTypes?.work_order}
        wonum={route?.sono}
        attachmentPicker={custAttachmentsModal}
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

      {cameraModalVisible && (<CameraModal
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
      />)}
      {videoModalVisible && (<VideoModal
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
      />)}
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
 {messageModalVisible &&
             <PartsCancelDiscardModal
            visible={messageModalVisible}
            onDiscard={handleDiscard}
            onCancel={handleCancel}
          />}
    </>
  );
}
export default React.memo(DynamicHeader);

const BACK_BUTTON_WIDTH = 50;
// CommonSyncIcon's fixed width, shown beside the back button when offline.
const SYNC_ICON_WIDTH = 30;
// scaleIconBox() at the bar's limited icon scale (scaleIconBox is not limited).
const barIconBox = (size, iconScale) =>
  PixelRatio.roundToNearestPixel(size * iconScale);

const styles = StyleSheet.create({
  ellipsStyle: iconSize => ({
    color: Colors.black,
    width: scaleIconBox(theme.iconSize.sm),
    height: scaleIconBox(theme.iconSize.sm),
  }),
  bottomLine: (orientation, lineColor) => ({
    borderBottomWidth: 2,
    width: '100%',
    borderBottomColor: lineColor?.length > 0 ? lineColor :Colors.STATUS_DEFAULT_COLOR,
  }),

  custName: (orientation, fontSize) => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: Colors.LibText,
    flexShrink: 1,
    paddingHorizontal:scale(2)
  }),
  headerRoot: {
    zIndex: 10,
    elevation: 10,
  },
  woView: {
    zIndex: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: scale(6),
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width:'100%'
  },
  titleColor: (fontSize, _orientation) => ({
    color: Colors.black3,
    fontSize: theme.fontSize.px19,
    fontFamily: theme.fontFamily.bold,

  }),
  direction: {
    flexDirection: FlexProps.DIRECTIONROW,
    flex: 1,
    minWidth: 0,
  },

  threeViews: orientation => ({
  flexDirection: 'row',
  alignItems: 'center',
  width: '100%',
  justifyContent: 'space-between', // important
}),
  filterMain: (iconScale, flag) => ({
    marginRight: scale(3),
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: barIconBox(theme.iconSize.px15, iconScale),
    height: barIconBox(theme.iconSize.px15, iconScale),
    tintColor: flag && Colors.G979797,
  }),
filterMainTop: {
    minWidth: scale(50),
    paddingRight: scale(4),
    flexDirection: 'row',
  justifyContent: 'flex-end',
  alignItems: 'center',
},

  backButtonView: {
  width: BACK_BUTTON_WIDTH,
  paddingLeft: scale(4),
  flexDirection: 'row',
  alignItems: 'center',
},

titileView: {
  position: 'absolute',
  left: 0,
  right: 0,
  alignItems: 'center',
  justifyContent: 'center',
},
  buttonContainerStyle: {
    flexDirection: 'row',
    marginRight: scale(4),
    // backgroundColor:'orange'
  },
  prefixView: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
  },
  // Bounded by the title row's inset (both sides' widths) rather than a fixed
  // 70% that let a long title run under the right-hand icons.
  mainNameView: {
  maxWidth: '100%',
  alignItems: 'center',
},
});

