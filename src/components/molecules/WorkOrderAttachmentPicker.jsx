// Adds attachments to a work order through the same chooser, camera and upload
// path as the work order header's attach button (DynamicHeader): Camera with
// several photos per session, Video, Gallery and Files, the upload progress
// ring, and reference_type work_order, which links each file to the work order
// and its customer (insertAttachmentLinksfirsttime).
//
// The behaviour is lifted from DynamicHeader so the two cannot drift in what a
// technician sees. DynamicHeader still carries its own copy; moving it onto this
// component is a follow-up, kept out of this change to avoid touching the header.

import React, {useRef, useState} from 'react';
import {Alert, Platform} from 'react-native';
import RNFS from 'react-native-fs';
import {EventRegister} from 'react-native-event-listeners';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import CameraModal from '../../screens/workflow/CameraModal';
import VideoModal from '../../screens/workflow/VideoModal';
import {uploadMediaToBlob, uploadVideoToBlob} from '../../services/AttachmentServices';
import {generateUuidGlobal} from '../../services/Uuid';
import {useWorkOrderListStore} from '../../screens/workorder/Store/WorkOrderListStore';
import {VideoUploadProgressModal} from './VideoUploadProgressModal';
import {MathTruncStringHandler} from '../MathTruncHandler';
import {notesTagsTypes} from '../../utils/constants';

const WorkOrderAttachmentPicker = ({
  visible,
  onClose,
  navigation,
  workOrderId,
  customerNumber,
  displayName,
  // Called once per file that finished uploading, with the saved record and the
  // local copy of the file (if there is one).
  onUploaded,
  // Photos only, and nothing uploaded: each photo's local file path is handed
  // here instead (paths[]). For an AI conversation with no work order to save
  // them to; workOrderId is not needed then.
  onPicked,
}) => {
  const [cameraModalVisible, setCameraModalVisible] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraSwitch, setCameraSwitch] = useState(false);
  const [RecVideo, setRecVideo] = useState(false);
  const [videoModalVisible, setVideoModalVisible] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMediaLabel, setUploadMediaLabel] = useState('image');
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);

  const route = {sono: workOrderId, custNo: customerNumber};
  const refId = MathTruncStringHandler(workOrderId);

  const resetLoadingStates = () => {
    setCameraLoading(false);
    setIsUploading(false);
    setUploadProgress(0);
    setUploadSpeed(0);
    setCompressionProgress(0);
  };

  const afterUpload = (result, localId) => {
    if (!result?.attachmentRecord) return;
    const {attachmentRecord, sasUrl, localPath} = result;
    EventRegister.emit('EventListener for Library add', {
      ...attachmentRecord,
      file_path: attachmentRecord?.path_url,
      original_file_path: localPath || sasUrl,
      id: attachmentRecord?.attachment_id,
      ...(localId ? {local_id: localId} : {}),
    });
    useWorkOrderListStore
      .getState()
      .getWoStatsBasedOnId(attachmentRecord?.work_order_id, {attachment: true});
    onUploaded?.({attachmentRecord, localPath, sasUrl});
  };

  const handleTakePhoto = () => {
    onClose?.();
    setCameraLoading(false);
    setTimeout(() => setCameraModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const handleTakeVideo = () => {
    onClose?.();
    setCameraLoading(false);
    setTimeout(() => setVideoModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  // CameraModal hands back every photo from the session at once.
  const takePicture = async photos => {
    const photoArray = Array.isArray(photos) ? photos : photos ? [photos] : [];
    if (!photoArray.length) return;
    setCameraModalVisible(false);
    if (onPicked) {
      const paths = photoArray.map(p => String(p?.path || '').replace('file://', '')).filter(Boolean);
      if (paths.length) onPicked(paths);
      return;
    }
    setUploadMediaLabel(photoArray.length > 1 ? 'images' : 'image');
    setIsUploading(true);
    setUploadProgress(0);
    for (let i = 0; i < photoArray.length; i++) {
      const batchBase = (i / photoArray.length) * 100;
      const batchShare = 1 / photoArray.length;
      setUploadProgress(batchBase);
      try {
        const result = await uploadMediaToBlob(
          photoArray[i].path,
          {
            reference_id: refId,
            reference_type: notesTagsTypes.work_order,
            work_order_id: refId,
            display_name: displayName,
          },
          p => setUploadProgress(batchBase + batchShare * p),
        );
        afterUpload(result);
      } catch (photoError) {
        console.error(`[WorkOrderAttachmentPicker] photo ${i + 1} upload failed:`, photoError);
      }
    }
    resetLoadingStates();
  };

  const handleMediaCaptured = async (video, type, batchContext = null) => {
    if (type !== 'video') return;
    setVideoModalVisible(false);
    setVideoSwitch(false);
    if (!batchContext || batchContext.index === 0) {
      setUploadMediaLabel(batchContext && batchContext.total > 1 ? 'files' : 'video');
      setIsUploading(true);
    }
    const batchBase = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
    const batchShare = batchContext ? 1 / batchContext.total : 1;
    setUploadProgress(batchBase);

    const originalUri = decodeURIComponent(video.path);
    const up = {current: 0, target: 0};
    let currentSpeed = 0;
    const smoother = setInterval(() => {
      if (up.current < up.target) {
        const step = Math.min(3, Math.max(0.5, (up.target - up.current) * 0.15));
        up.current = Math.min(up.current + step, up.target);
        setUploadProgress(
          Math.min(batchBase + batchShare * 99, Math.round(batchBase + batchShare * up.current)),
        );
        setUploadSpeed(currentSpeed);
      }
    }, 80);

    try {
      const result = await uploadVideoToBlob(
        originalUri,
        {
          reference_id: refId,
          reference_type: notesTagsTypes.work_order,
          work_order_id: refId,
          maxSizeMB: 1000,
          display_name: displayName,
        },
        {
          onProgress: p => {
            up.target = p;
          },
          onSpeed: s => {
            currentSpeed = s;
          },
          onCompressionProgress: p =>
            setCompressionProgress(
              batchContext ? Math.round(batchBase + batchShare * p) : p,
            ),
        },
      );
      afterUpload(result);
    } catch (error) {
      console.error('[WorkOrderAttachmentPicker] video upload failed:', error);
      Alert.alert('Upload failed', error.message || 'Please try again.');
    } finally {
      clearInterval(smoother);
      await RNFS.unlink(originalUri).catch(() => {});
      if (!batchContext || batchContext.isLast) resetLoadingStates();
    }
  };

  // Gallery and Files picks (AttachPickerModal), one call per file.
  const handleimgChange = async (
    _img,
    inpObj,
    _selectedStep,
    _localinpObj,
    _companyId,
    batchContext = null,
  ) => {
    if (onPicked) {
      // Photos only; a gallery pick can still be a video.
      const ft = inpObj?.file_type || inpObj?.type || '';
      const source = inpObj?.file_path || inpObj?.uri;
      if (!ft.startsWith('image/') || !source) return false;
      // A gallery item can be a content:// URI; the readers need a file.
      const path = `${RNFS.CachesDirectoryPath}/ai_chat_${Date.now()}_${batchContext?.index ?? 0}.jpg`;
      try {
        await RNFS.copyFile(source, path);
      } catch (copyError) {
        console.error('[WorkOrderAttachmentPicker] could not copy the photo:', copyError);
        return false;
      }
      onPicked([path]);
      return true;
    }
    if (inpObj?.type?.includes('video/')) {
      await handleMediaCaptured(inpObj, 'video', batchContext);
      return true;
    }
    const localId = inpObj.uuid_uuid || (await generateUuidGlobal());
    try {
      const ft = inpObj?.file_type || inpObj?.type || '';
      if (!batchContext || batchContext.index === 0) {
        setUploadMediaLabel(
          batchContext && batchContext.total > 1
            ? 'files'
            : ft.startsWith('image/')
            ? 'image'
            : ft.startsWith('video/')
            ? 'video'
            : 'File',
        );
        setIsUploading(true);
      }
      const batchBase = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
      const batchShare = batchContext ? 1 / batchContext.total : 1;
      setUploadProgress(batchBase);
      const result = await uploadMediaToBlob(
        inpObj.file_path || inpObj.uri,
        {
          reference_id: inpObj.reference_id,
          reference_type: inpObj.reference_type,
          work_order_id: inpObj.work_order_id,
          uuid_uuid: localId,
          display_name: displayName,
        },
        p => setUploadProgress(batchBase + batchShare * p),
      );
      afterUpload(result, localId);
    } catch (error) {
      Alert.alert('Upload failed', error.message || 'Please try again.');
    } finally {
      onClose?.();
      if (!batchContext || batchContext.isLast) resetLoadingStates();
    }
    return true;
  };

  const handleStartRecording = async cameraRef => {
    if (!cameraRef.current) return;
    try {
      setRecVideo(true);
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
          setRecVideo(false);
        },
        onRecordingFinished: video => {
          clearTimeout(recordingTimeoutRef.current);
          handleMediaCaptured(video, 'video');
          setRecVideo(false);
        },
      });
    } catch (error) {
      clearTimeout(recordingTimeoutRef.current);
      setRecVideo(false);
    }
  };

  const stopRecording = cameraRef => {
    if (!isRecordingRef.current) return;
    if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
    cameraRef?.current?.stopRecording();
    isRecordingRef.current = false;
    setRecVideo(false);
  };

  return (
    <>
      {visible && (
        <AttachPickerModal
          handleAttachPickerModal={onClose}
          handleAttachPickerCloseModal={visible}
          navigation={navigation}
          route={route}
          selectedStep={''}
          handleimg={handleimgChange}
          photosOnly={!!onPicked}
          handleNextPageNavigation={handleTakePhoto}
          handleVideoPageNavigation={handleTakeVideo}
          reference_id={refId}
          reference_type={notesTagsTypes.work_order}
          wonum={workOrderId}
          attachmentPicker={visible}
          isVideoUploading={isUploading}
          uploadProgress={uploadProgress}
          uploadSpeed={uploadSpeed}
          uploadMediaLabel={uploadMediaLabel}
          compressionProgress={compressionProgress}
          onPrepareVideo={preparing => {
            if (preparing) {
              setUploadMediaLabel('video');
              setIsUploading(true);
              setUploadProgress(0);
              setCompressionProgress(0);
            } else {
              setIsUploading(false);
            }
          }}
        />
      )}
      {cameraModalVisible && (
        <CameraModal
          handleCameraModal={() => setCameraModalVisible(false)}
          handleCameraCloseModal={cameraModalVisible}
          navigation={navigation}
          route={route}
          takePicture={takePicture}
          switchCameraFun={() => setCameraSwitch(!cameraSwitch)}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setCameraSwitch}
          loading={cameraLoading}
          setloading={setCameraLoading}
        />
      )}
      {videoModalVisible && (
        <VideoModal
          handleVideoModal={() => {
            setVideoModalVisible(false);
            setVideoSwitch(false);
          }}
          handleVideoCloseModal={videoModalVisible}
          switchCameraFun={() => setVideoSwitch(!videoSwitch)}
          takeVideo={handleStartRecording}
          stopRecording={stopRecording}
          RecVideo={RecVideo}
          cameraFlip={videoSwitch}
          isSaving={cameraLoading}
        />
      )}
      <VideoUploadProgressModal
        visible={isUploading}
        progress={uploadProgress}
        speed={uploadSpeed}
        mediaLabel={uploadMediaLabel}
        compressionProgress={compressionProgress}
      />
    </>
  );
};

export default WorkOrderAttachmentPicker;
