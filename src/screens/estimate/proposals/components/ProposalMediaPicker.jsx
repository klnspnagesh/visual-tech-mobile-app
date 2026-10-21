import React, {useCallback, useRef, useState} from 'react';
import {Alert, Platform} from 'react-native';
import RNFS from 'react-native-fs';
import AttachPickerModal from '../../../workflow/WorkFlowModals/AttachPickerModal';
import CameraModal from '../../../workflow/CameraModal';
import VideoModal from '../../../workflow/VideoModal';
import {VideoUploadProgressModal} from '../../../../components/molecules/VideoUploadProgressModal';
import {uploadMediaToBlob, uploadVideoToBlob} from '../../../../services/AttachmentServices';
import {generateUuidGlobal} from '../../../../services/Uuid';
import {LINE_ITEM_REFERENCE_TYPE} from '../../../../services/ProposalService';

const MAX_RECORDING_MS = 180000;

/**
 * "Add media" for a proposal section, on the shared attachment flow the work
 * order header uses (DynamicHeader): AttachPickerModal (Camera / Video /
 * Gallery / Files), CameraModal, VideoModal and VideoUploadProgressModal.
 * Files are uploaded with reference_type 111 (proposal) and reference_id =
 * proposalId - attachment + attachment_link + link, no work order.
 *
 * visible / onClose: the picker sheet
 * referenceType / referenceId: what the files are attached to - default the proposal
 *   (111 / proposalId); the estimate Media tab passes 110 / estimate_id
 * onUploaded(result): each uploaded file (uploadMediaToBlob / uploadVideoToBlob result)
 */
const ProposalMediaPicker = ({
  visible,
  onClose,
  proposalId,
  displayName,
  navigation,
  onUploaded,
  referenceType = LINE_ITEM_REFERENCE_TYPE.PROPOSAL,
  referenceId = proposalId,
}) => {
  const [cameraModalVisible, setCameraModalVisible] = useState(false);
  const [videoModalVisible, setVideoModalVisible] = useState(false);
  const [cameraSwitch, setCameraSwitch] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [recVideo, setRecVideo] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [uploadMediaLabel, setUploadMediaLabel] = useState('image');
  const [compressionProgress, setCompressionProgress] = useState(0);
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);

  const mediaMeta = useCallback(
    extra => ({
      reference_id: referenceId,
      reference_type: referenceType,
      display_name: displayName,
      ...extra,
    }),
    [referenceId, referenceType, displayName],
  );

  const resetLoadingStates = useCallback(() => {
    setCameraLoading(false);
    setIsUploading(false);
    setUploadProgress(0);
    setUploadSpeed(0);
    setCompressionProgress(0);
  }, []);

  // Progress of one file of a batch, as a slice of the whole batch.
  const batchSlice = batchContext => ({
    base: batchContext ? (batchContext.index / batchContext.total) * 100 : 0,
    share: batchContext ? 1 / batchContext.total : 1,
  });

  const startBatch = (batchContext, singleLabel) => {
    if (!batchContext || batchContext.index === 0) {
      setUploadMediaLabel(batchContext && batchContext.total > 1 ? 'files' : singleLabel);
      setIsUploading(true);
    }
  };

  const uploadVideo = useCallback(
    async (video, batchContext = null) => {
      setVideoModalVisible(false);
      setVideoSwitch(false);
      startBatch(batchContext, 'video');
      const {base, share} = batchSlice(batchContext);
      setUploadProgress(base);
      const originalUri = decodeURIComponent(video.path);
      try {
        const result = await uploadVideoToBlob(originalUri, mediaMeta({maxSizeMB: 1000}), {
          onProgress: p => setUploadProgress(Math.min(base + share * 99, Math.round(base + share * p))),
          onSpeed: setUploadSpeed,
          onCompressionProgress: p => setCompressionProgress(Math.round(base + share * p)),
        });
        onUploaded?.(result);
      } catch (error) {
        console.error('Proposal video upload failed:', error);
        Alert.alert('Upload failed', error?.message || 'Please try again.');
      } finally {
        await RNFS.unlink(originalUri).catch(() => {});
        if (!batchContext || batchContext.isLast) {
          resetLoadingStates();
        }
      }
    },
    [mediaMeta, onUploaded, resetLoadingStates],
  );

  // AttachPickerModal's handleimg: gallery / files picks (one call per file).
  const handleImg = useCallback(
    async (_img, inpObj, _selectedStep, _localInpObj, _companyId, batchContext = null) => {
      if (inpObj?.type?.includes('video/')) {
        await uploadVideo(inpObj, batchContext);
        return true;
      }
      const fileType = inpObj?.file_type || inpObj?.type || '';
      startBatch(batchContext, fileType.startsWith('image/') ? 'image' : 'File');
      const {base, share} = batchSlice(batchContext);
      setUploadProgress(base);
      try {
        const result = await uploadMediaToBlob(
          inpObj.file_path || inpObj.uri,
          mediaMeta({uuid_uuid: inpObj.uuid_uuid || (await generateUuidGlobal())}),
          p => setUploadProgress(base + share * p),
        );
        onUploaded?.(result);
      } catch (error) {
        Alert.alert('Upload failed', error?.message || 'Please try again.');
      } finally {
        onClose();
        if (!batchContext || batchContext.isLast) {
          resetLoadingStates();
        }
      }
      return true;
    },
    [mediaMeta, onClose, onUploaded, resetLoadingStates, uploadVideo],
  );

  // CameraModal's takePicture: one or more photos.
  const takePicture = useCallback(
    async photos => {
      const photoArray = Array.isArray(photos) ? photos : photos ? [photos] : [];
      if (!photoArray.length) {
        return;
      }
      setCameraModalVisible(false);
      setUploadMediaLabel(photoArray.length > 1 ? 'images' : 'image');
      setIsUploading(true);
      setUploadProgress(0);
      for (let i = 0; i < photoArray.length; i++) {
        const base = (i / photoArray.length) * 100;
        const share = 1 / photoArray.length;
        try {
          const result = await uploadMediaToBlob(photoArray[i].path, mediaMeta(), p =>
            setUploadProgress(base + share * p),
          );
          onUploaded?.(result);
        } catch (error) {
          console.error(`Proposal photo ${i + 1} upload failed:`, error);
        }
      }
      resetLoadingStates();
    },
    [mediaMeta, onUploaded, resetLoadingStates],
  );

  const openCamera = useCallback(() => {
    onClose();
    setCameraLoading(false);
    setTimeout(() => setCameraModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  }, [onClose]);

  const openVideo = useCallback(() => {
    onClose();
    setCameraLoading(false);
    setTimeout(() => setVideoModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  }, [onClose]);

  const stopRecordingState = () => setRecVideo(false);

  const startRecording = async cameraRef => {
    if (!cameraRef.current) {
      return;
    }
    try {
      setRecVideo(true);
      recordingTimeoutRef.current = setTimeout(() => {
        if (cameraRef.current) {
          cameraRef.current.stopRecording();
          Alert.alert('Recording stopped', 'Max 3 minutes reached');
        }
      }, MAX_RECORDING_MS);
      isRecordingRef.current = true;
      await cameraRef.current.startRecording({
        flash: 'off',
        onRecordingError: () => {
          clearTimeout(recordingTimeoutRef.current);
          stopRecordingState();
        },
        onRecordingFinished: video => {
          clearTimeout(recordingTimeoutRef.current);
          uploadVideo(video);
          stopRecordingState();
        },
      });
    } catch (error) {
      clearTimeout(recordingTimeoutRef.current);
      stopRecordingState();
    }
  };

  const stopRecording = cameraRef => {
    if (!isRecordingRef.current) {
      return;
    }
    clearTimeout(recordingTimeoutRef.current);
    cameraRef?.current?.stopRecording();
    isRecordingRef.current = false;
    stopRecordingState();
  };

  return (
    <>
      {visible ? (
        <AttachPickerModal
          handleAttachPickerModal={onClose}
          handleAttachPickerCloseModal={visible}
          navigation={navigation}
          route={{}}
          selectedStep={''}
          handleimg={handleImg}
          handleNextPageNavigation={openCamera}
          handleVideoPageNavigation={openVideo}
          reference_id={referenceId}
          reference_type={referenceType}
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
      ) : null}

      {cameraModalVisible ? (
        <CameraModal
          handleCameraModal={() => setCameraModalVisible(false)}
          handleCameraCloseModal={cameraModalVisible}
          navigation={navigation}
          route={{}}
          takePicture={takePicture}
          switchCameraFun={() => setCameraSwitch(current => !current)}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setCameraSwitch}
          loading={cameraLoading}
          setloading={setCameraLoading}
        />
      ) : null}

      {videoModalVisible ? (
        <VideoModal
          handleVideoModal={() => {
            setVideoModalVisible(false);
            setVideoSwitch(false);
          }}
          handleVideoCloseModal={videoModalVisible}
          switchCameraFun={() => setVideoSwitch(current => !current)}
          takeVideo={startRecording}
          stopRecording={stopRecording}
          RecVideo={recVideo}
          cameraFlip={videoSwitch}
          isSaving={cameraLoading}
        />
      ) : null}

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

export default ProposalMediaPicker;
