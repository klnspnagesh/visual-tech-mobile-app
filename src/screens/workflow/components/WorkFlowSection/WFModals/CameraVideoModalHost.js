import React, { useRef, useCallback, useState } from 'react';
import { Platform, Alert } from 'react-native';
import { EventRegister } from 'react-native-event-listeners';
import CameraModal from '../../../CameraModal';
import VideoModal from '../../../VideoModal';
import AttachPickerModal from '../../../WorkFlowModals/AttachPickerModal';
import { VideoUploadProgressModal } from '../../../../../components/molecules/VideoUploadProgressModal';

import { DocumentPickerTabs } from '../../../../../utils/constants';
import useWorkflowUIStore from '../../../WorkflowStore/stores/WorkflowUIStore';

const CameraVideoModalHost = ({ navigation }) => {
  const cameraModal       = useWorkflowUIStore(s => s.cameraModal);
  const videoModal        = useWorkflowUIStore(s => s.videoModal);
  const attachNoteModal   = useWorkflowUIStore(s => s.attachNoteModal);
  const activeStepData    = useWorkflowUIStore(s => s.activeStepData);
  const closeCameraModal  = useWorkflowUIStore(s => s.closeCameraModal);
  const closeVideoModal   = useWorkflowUIStore(s => s.closeVideoModal);
  const closeAttachNoteModal = useWorkflowUIStore(s => s.closeAttachNoteModal);
  const cameraLoading     = useWorkflowUIStore(s => s.cameraLoading);
  const setCameraLoading  = useWorkflowUIStore(s => s.setCameraLoading);
  const videoUpload       = useWorkflowUIStore(s => s.videoUpload);
  const videoMediaLabel   = videoUpload.mediaLabel ?? 'video';

  const [cameraSwitch, setCameraSwitch] = useState(false);
  const [videoSwitch,  setVideoSwitch]  = useState(false);
  const [RecVideo,     setRecVideo]     = useState(false);

  const recordingTimeoutRef = useRef(null);
  const isRecordingRef      = useRef(false);

  const activeStepId = cameraModal.stepId ?? videoModal.stepId;

  // ── AttachPicker visibility ───────────────────────────────────────────────
  const attachPickerVisible =
    attachNoteModal.visible &&
    attachNoteModal.type === 'attachment' &&
    !!activeStepData;

  // ── Camera handlers ───────────────────────────────────────────────────────
const takePicture = useCallback(async (photos) => {
  const photoArray = Array.isArray(photos) ? photos : (photos ? [photos] : []);
  if (!photoArray.length) return;
  // Close the camera modal first so its iOS native dismiss animation can start.
  // Then wait for the animation to finish before emitting the events that trigger
  // the upload progress modal — presenting a new modal while the previous one is
  // still mid-dismiss freezes iOS touch events.
  closeCameraModal();
  setCameraLoading(false);
  if (Platform.OS === 'ios') {
    await new Promise(resolve => setTimeout(resolve, 450));
  }
  for (let i = 0; i < photoArray.length; i++) {
    // Stagger each event by 25 ms so PostAttachmentMedia's generateUuidGlobal
    // calls land in different milliseconds.  Without the gap every call fires
    // within the same ms, DeviceInfo.getUniqueId() returns the cached value
    // instantly, and all UUIDs end up identical — causing the alreadyExists
    // check to reject every photo after the first.
    if (i > 0) {
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    try {
      EventRegister.emit('CAMERA_PHOTO_TAKEN', {
        photo: {...photoArray[i], uri: photoArray[i].path},
        type:  DocumentPickerTabs.IMAGE,
        stepId: activeStepId,
      });
    } catch (error) {
      console.error(`[takePicture] failed to emit photo ${i + 1}:`, error);
    }
  }
}, [activeStepId, closeCameraModal, setCameraLoading]);

  // ── Video handlers ────────────────────────────────────────────────────────
  const stopRecordingHandler = useCallback(() => setRecVideo(false), []);

  const stopRecording = useCallback((cameraRef) => {
    if (!isRecordingRef.current) return;
    if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
    cameraRef?.current?.stopRecording();
    isRecordingRef.current = false;
    stopRecordingHandler();
  }, [stopRecordingHandler]);

  const handleStartRecording = useCallback(async (cameraRef) => {
    if (!cameraRef.current) return;
    try {
      setRecVideo(true);
      recordingTimeoutRef.current = setTimeout(() => {
        cameraRef.current?.stopRecording();
        Alert.alert('Recording stopped', 'Max 3 minutes reached');
      }, 180000);
      isRecordingRef.current = true;

      await cameraRef.current.startRecording({
        flash: 'off',
        onRecordingError: () => {
          clearTimeout(recordingTimeoutRef.current);
          stopRecordingHandler();
        },
        onRecordingFinished: (video) => {
          clearTimeout(recordingTimeoutRef.current);
          EventRegister.emit('VIDEO_RECORDED', {
            video,
            stepId: activeStepId,
          });
          closeVideoModal();
          stopRecordingHandler();
        },
      });
    } catch (error) {
      clearTimeout(recordingTimeoutRef.current);
      stopRecordingHandler();
    }
  }, [activeStepId, stopRecordingHandler]);

  const noModalOpen = !cameraModal.visible && !videoModal.visible && !attachPickerVisible;
  if (noModalOpen && !videoUpload.isUploading) {
    return null;
  }

  return (
    <>
      {/* AttachPickerModal — reads step data + callbacks from Zustand store */}
      {attachPickerVisible && activeStepData && (
        <AttachPickerModal
          handleAttachPickerModal={closeAttachNoteModal}
          handleAttachPickerCloseModal={attachPickerVisible}
          navigation={navigation}
          route={activeStepData.route}
          selectedStep={activeStepData.item}
          handleimg={activeStepData.handleimgChange}
          handleNextPageNavigation={activeStepData.handleTakeaPhoto}
          handleVideoPageNavigation={activeStepData.handleTakeaVideo}
          reference_id={activeStepData.reference_id}
          reference_type={activeStepData.reference_type}
          isVideoUploading={videoUpload.isUploading}
          uploadProgress={videoUpload.progress}
          uploadSpeed={videoUpload.speed}
          uploadMediaLabel={videoMediaLabel}
        />
      )}

      {/* Standalone progress modal for camera-recorded videos (picker is not open) */}
      {!attachPickerVisible && (
        <VideoUploadProgressModal
          visible={videoUpload.isUploading}
          progress={videoUpload.progress}
          speed={videoUpload.speed}
          mediaLabel={videoMediaLabel}
        />
      )}

      {/* CameraModal */}
      {cameraModal.visible && (
        <CameraModal
          handleCameraModal={closeCameraModal}
          handleCameraCloseModal={cameraModal.visible}
          navigation={navigation}
          route={activeStepData?.route ?? null}
          takePicture={takePicture}
          switchCameraFun={() => setCameraSwitch(p => !p)}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setCameraSwitch}
          loading={cameraLoading}
          setloading={setCameraLoading}
        />
      )}

      {/* VideoModal */}
      {videoModal.visible && (
        <VideoModal
          handleVideoModal={closeVideoModal}
          handleVideoCloseModal={videoModal.visible}
          switchCameraFun={() => setVideoSwitch(p => !p)}
          takeVideo={handleStartRecording}
          stopRecording={stopRecording}
          RecVideo={RecVideo}
          cameraFlip={videoSwitch}
          isSaving={cameraLoading}
        />
      )}
    </>
  );
};

export default React.memo(CameraVideoModalHost);