import { View, Platform, Alert } from 'react-native'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles';
import WorkFlowAttachments from '../../WorkFlowAttachments';
import { checkStepRules } from '../../CheckStepRules';
import { APIMETHODS, ContentTypes, DocumentPickerTabs, notesTagsTypes } from '../../../../utils/constants';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { PostAttachMediaAsync } from '../../../../services/WorkFlowService';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { compressImagefun, originalImageCompressFun } from '../../../../components/organisms/CompressFunction';
import { generateUuidGlobal } from '../../../../services/Uuid';
import { checkWorkOrderAttachmentExists, insertAttachment, insertAttachmentLink } from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { storeLocalDeviceAttachments } from '../../../../services/LocalDeviceStorage';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import RNFS from 'react-native-fs';
import { Video } from 'react-native-compressor';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { EventRegister } from 'react-native-event-listeners';
import { getAttachmentSasUrlByPathUrl, postVideoAttachByUrl, postVideoAttachForBlob, uploadVideoToAzureBlob } from '../../../../services/AttachServices';
import Strings from '../../../../utils/Strings';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import ReactNativeBlobUtil from 'react-native-blob-util';

const RenderWorkFlowAttachments = ({route,
   navigation, sono, item,
  completeStepLevel,  }) => {
    const isConnected = useIsConnected()
    const {setWorkorderAttachments} = useTabData();

  const storeAttachments = useWorkflowDataStore(s => s.stepsById[item.workorder_step_id]?.attachment_list);
  const workflowAttachments = storeAttachments ?? item?.attachment_list ?? [];
  const [showwoListModal, setShowWoListModal]          = useState(false);
  const [activeAttachment, setActiveAttachment]        = useState('');

  // ── Zustand ───────────────────────────────────────────────────────────────
  const closeAttachNoteModal    = useWorkflowUIStore(s => s.closeAttachNoteModal);
  const closeVideoModal         = useWorkflowUIStore(s => s.closeVideoModal);
  const openCameraModal         = useWorkflowUIStore(s => s.openCameraModal);
  const openVideoModal          = useWorkflowUIStore(s => s.openVideoModal);
  const registerStepCallbacks   = useWorkflowUIStore(s => s.registerStepCallbacks);
  const unregisterStepCallbacks = useWorkflowUIStore(s => s.unregisterStepCallbacks);
  const _setVideoUpload         = useWorkflowUIStore(s => s.setVideoUpload);
  const _setVideoUploadProgress = useWorkflowUIStore(s => s.setVideoUploadProgress);
  // ─────────────────────────────────────────────────────────────────────────

  // ── Video upload state — backed by store so CameraVideoModalHost can read it
  const setIsVideoUploading = (val) => _setVideoUpload(!!val, 0);
  const setUploadProgress   = (val, speed = 0) => _setVideoUploadProgress(val, speed);

  // ── Stable refs — always point to latest functions without re-registering
  const itemRef             = useRef(item);
  const completeStepRef     = useRef(completeStepLevel);
  const sonoRef             = useRef(sono);
  const routeRef            = useRef(route);
  const isConnectedRef      = useRef(isConnected);
  const attachmentsRef      = useRef(workflowAttachments);

  // Keep refs up to date on every render
  useEffect(() => { itemRef.current         = item;              });
  useEffect(() => { completeStepRef.current = completeStepLevel; });
  useEffect(() => { sonoRef.current         = sono;              });
  useEffect(() => { routeRef.current        = route;             });
  useEffect(() => { isConnectedRef.current  = isConnected;       });
  useEffect(() => { attachmentsRef.current  = workflowAttachments; });
  // ─────────────────────────────────────────────────────────────────────────
 const expanded   = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  useEffect(() => {
    const { stepsById, updateStep } = useWorkflowDataStore.getState();
    if (!stepsById[item.workorder_step_id]?.attachment_list) {
      updateStep(item.workorder_step_id, { attachment_list: item?.attachment_list ?? [] });
    }
  }, []);

  // ── Stable handlers using refs — never recreated ──────────────────────────
  const handleCloseModal = useCallback(() => {
    closeAttachNoteModal();
  }, []);

  const handleTakeaPhoto = useCallback(() => {
    const stepId = itemRef.current.workorder_step_id;
    if (Platform.OS === 'ios') {
      setTimeout(() => openCameraModal(stepId), 1);
    } else {
      openCameraModal(stepId);
    }
    closeAttachNoteModal();
  }, []);  // ← no deps, uses ref

  const handleTakeaVideo = useCallback(() => {
    const stepId = itemRef.current.workorder_step_id;
    if (Platform.OS === 'ios') {
      setTimeout(() => openVideoModal(stepId), 1);
    } else {
      openVideoModal(stepId);
    }
    closeAttachNoteModal();
  }, []);  // ← no deps, uses ref

  const handleimgChange = useCallback(async (
    img,
    inpObj,
    selectedStep,
    localinpObj,
    companyId,
  ) => {
    const item             = itemRef.current;
    const completeStepLevel = completeStepRef.current;

    if (inpObj?.type?.includes('video/')) {
      await handleMediaCaptured(inpObj, 'video');
      return;
    }

    const stepUpdate = {
      ...item,
      resallowAttachment: true,
      attachment_list: [...(item.attachment_list || []), img],
    };

    useWorkflowDataStore.getState().updateStep(item.workorder_step_id, { attachment_list: stepUpdate.attachment_list });
    setWorkorderAttachments(prev => ([
  ...prev,
  {
    ...img,
    reference_type: notesTagsTypes?.work_order,
  }
]));

    const dataFlag = await checkStepRules({
      item: stepUpdate,
      autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
    });

    if (dataFlag) {
      const { numeric_unit, content_note, workorder_step_id } = stepUpdate;
      const trimmedNote = content_note?.trim() || '';
      let isValid = false;
      if (numeric_unit === 'Phone number input') {
        isValid = await mobileNumberValidation(trimmedNote);
      } else if (numeric_unit === 'Email input') {
        isValid = emailValidation(trimmedNote);
      } else {
        isValid = true;
      }
      if (isValid) {
        const updatedItem = { ...stepUpdate, step_complete: 1 };
        await updateStepComplete(workorder_step_id, false);
        await completeStepLevel(updatedItem);
      }
    } else {
      await completeStepLevel(stepUpdate);
    }

    handleCloseModal();

    const res = item?.type === 'Signature'
      ? await PostAttachMediaAsync({ ...inpObj, ...img })
      : await PostAttachMediaAsync(inpObj);

    if (res?.data) {
      const serverImgObj = res?.data?.attachment?.attachResponses;
      const serverObj    = { ...inpObj, id: serverImgObj?.attachment_id };
      const { stepsById: _sById, updateStep: _updateStep } = useWorkflowDataStore.getState();
      const _curList = _sById[item.workorder_step_id]?.attachment_list ?? [];
      _updateStep(item.workorder_step_id, {
        attachment_list: _curList.map(att =>
          att?.id === inpObj?.id && att?.attachment_name === inpObj?.attachment_name
            ? serverObj : att
        ),
      });
      setWorkorderAttachments(prev =>
        prev.map(att =>
          att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
            ? {
                ...serverObj,
                reference_type: notesTagsTypes?.work_order,
                reference_id:   inpObj?.work_order_id,
              }
            : att
        )
      );
    }
  }, []);  // ← no deps, uses refs

  // ── Register callbacks ONCE on mount only ────────────────────────────────
  useEffect(() => {
    registerStepCallbacks(item.workorder_step_id, {
      handleimgChange,
      handleTakeaPhoto,
      handleTakeaVideo,
    });
    return () => unregisterStepCallbacks(item.workorder_step_id);
  }, []);  // ← empty deps — registers once, never re-registers
  // ─────────────────────────────────────────────────────────────────────────

  // ── Listen for photo/video captured in CameraVideoModalHost ──────────────
  useEffect(() => {
    const photoListener = EventRegister.addEventListener(
      'CAMERA_PHOTO_TAKEN',
      async ({ photo, type, stepId }) => {
        if (stepId !== itemRef.current.workorder_step_id) return;
        await PostAttachmentMedia(photo, type);
      },
    );
    const videoListener = EventRegister.addEventListener(
      'VIDEO_RECORDED',
      async ({ video, stepId }) => {
        if (stepId !== itemRef.current.workorder_step_id) return;
        await handleMediaCaptured(video, 'video');
      },
    );
    return () => {
      EventRegister.removeEventListener(photoListener);
      EventRegister.removeEventListener(videoListener);
    };
  }, []);  // ← empty deps — registers once, uses refs internally
  // ─────────────────────────────────────────────────────────────────────────

const PostAttachmentMedia = async (data, type) => {
  const item        = itemRef.current;
  const sono        = sonoRef.current;
  const isConnected = isConnectedRef.current;

  if (!data || Object.keys(data).length === 0) return;
  try {
    const uuidNo    = await generateUuidGlobal();
    const conpanyId = await getUserFromStorageAsync('companyId');

    // Camera gives path, gallery gives uri — handle both
    const resolvedUri = data.path || data.uri;
    if (!resolvedUri) return;

    const fileName = resolvedUri.split('/').pop();
    const mimeType = resolvedUri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';

    // Compress once here — camera photos arrive raw (no base64)
    // gallery photos already have base64 from AttachPickerModal
    let base64Content           = data.base64 || '';
    let base64CompressedContent = data.base64Compressed || '';

    if (!base64Content) {
      const [compressed, original] = await Promise.all([
        compressImagefun(resolvedUri),
        originalImageCompressFun(resolvedUri),
      ]);
      base64Content           = original?.base64_original || '';
      base64CompressedContent = compressed?.base64 || '';
    }

    if (!base64Content) return;

    const imageObj = {
      base64:   base64Content,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };

    const inpObj = {
      file_type:      imageObj.fileType,
      filename:       MathTruncHandler(item.workorder_step_id) + '_' + imageObj.fileName,
      content:        imageObj.base64,
      work_order_id:  sono,
      reference_id:   MathTruncHandler(item?.workorder_step_id),
      reference_type: notesTagsTypes.work_order_step,
      uuid_uuid:      uuidNo,
      id:             uuidNo,
      isConnected:    isConnected,
      created_date:   `${new Date()}`,
    };

    const ifFileExists = await checkWorkOrderAttachmentExists(
      inpObj.reference_id,
      inpObj.filename,
    );
    if (ifFileExists) return;

    const localfileattachmentsoriginal   = await storeLocalDeviceAttachments(
      'original_' + inpObj.filename,
      inpObj.content,
    );
    const localfileattachmentscompressed = await storeLocalDeviceAttachments(
      inpObj.filename,
      base64CompressedContent,
    );

    const attachmentData = {
      ...inpObj,
      thumbnail:          `data:${inpObj.file_type};base64,${base64CompressedContent}`,
      'thumbnail-name':   inpObj.filename,
      attachment_name:    inpObj.filename,
      file_path:          localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };

    handlenoteImageFun(
      attachmentData,
      item,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );
  } catch (error) {}
};

const handlePostUpdate = async (
  stepUpdate,
  img,
  localfileattachmentscompressed,
  localfileattachmentsoriginal,
  conpanyId
) => {
  const completeStepLevel = completeStepRef.current;

  const checkFlag = await checkStepRules({
    item: stepUpdate,
    autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
  });

  if (checkFlag) {
    const { numeric_unit, content_note, workorder_step_id } = stepUpdate;
    const trimmedNote = content_note?.trim() || '';

    let isValid = true;
    if (numeric_unit === 'Phone number input') {
      isValid = await mobileNumberValidation(trimmedNote);
    } else if (numeric_unit === 'Email input') {
      isValid = emailValidation(trimmedNote);
    }

    if (isValid) {
      const updatedItem = { ...stepUpdate, step_complete: 1 };
      await updateStepComplete(workorder_step_id, false);
      await completeStepLevel(updatedItem);
    }
  } else {
    await completeStepLevel(stepUpdate);
  }

  if (localfileattachmentsoriginal) {
    executeInBackground(
      stepUpdate,
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId
    );
  }
};

const handlenoteImageFun = (
  img,
  item,
  localfileattachmentscompressed,
  localfileattachmentsoriginal,
  conpanyId,
) => {
  const current = attachmentsRef.current;

  const alreadyExists = current.some(att => {
    if (att?.id && img?.id && att.id === img.id) return true;
    if (
      (att?.attachment_name && img?.attachment_name &&
        att.attachment_name === img.attachment_name) ||
      (att?.filename && img?.filename &&
        att.filename === img.filename)
    ) return true;
    return false;
  });
  if (alreadyExists) return;

  const nextAttachments = [...current, img];
  attachmentsRef.current = nextAttachments;  

  const stepUpdate = {
    ...item,
    resallowAttachment: true,
    attachment_list: nextAttachments,
  };

  const { updateStep } = useWorkflowDataStore.getState();
  updateStep(item.workorder_step_id, { attachment_list: nextAttachments });

  setWorkorderAttachments(prevGlobal => [...prevGlobal, {
    ...img,
    reference_type: notesTagsTypes?.work_order,
  }]);

  handlePostUpdate(stepUpdate, img, localfileattachmentscompressed, localfileattachmentsoriginal, conpanyId);
};

  const executeInBackground = async (
    item,
    inpObj,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    try {
      const res = await PostAttachMediaAsync(inpObj);
      if (res.success) {
        const serverImgObj = res?.data?.attachment?.attachResponses;
        const serverObj    = { ...inpObj, id: serverImgObj?.attachment_id };
        const { stepsById: _sBg, updateStep: _updateBg } = useWorkflowDataStore.getState();
        const _bgList = _sBg[item.workorder_step_id]?.attachment_list ?? [];
        _updateBg(item.workorder_step_id, {
          attachment_list: _bgList.map(att =>
            att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
              ? serverObj : att
          ),
        });
        setWorkorderAttachments(prev =>
          prev.map(att =>
            att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
              ? {
                  ...serverObj,
                  reference_type: notesTagsTypes?.work_order,
                  reference_id:   inpObj?.work_order_id,
                }
              : att
          )
        );
        EventRegister.emit('EventListener for Library add', {
          ...serverObj,
          reference_type: notesTagsTypes?.work_order,
          reference_id:   inpObj?.work_order_id,
        });
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  };
  
const handleMediaCaptured = async (video, type) => {
  if (type !== 'video') return;

  setIsVideoUploading(true);

  const resetLoadingStates = () => _setVideoUpload(false, 0);

  // Declared outside try so finally can delete them even on failure
  let originalUri;
  let uploadUri;

  try {
    originalUri = decodeURIComponent(video.path);

    // ── 1. Size check ────────────────────────────────────────────────────
    const stat = await RNFS.stat(originalUri);
    const fileSizeMB = stat.size / (1024 * 1024);

    if (fileSizeMB > 1500) {
      Alert.alert('Video too large', 'Please record shorter video (max ~1.5 GB).');
      resetLoadingStates();
      return;
    }

    // ── 2. Optional compression ──────────────────────────────────────────
    uploadUri = originalUri;
    if (fileSizeMB > 80) {
      uploadUri = await Video.compress(originalUri, {
        compressionMethod: 'auto',
      });
    }

    // ── 3. Generate filename ─────────────────────────────────────────────
    const uuid = await generateUuidGlobal();
    const currentRoute = routeRef.current;
    const woOrRefId = currentRoute.sono || currentRoute?.wonum || currentRoute?.custItem;
    const fileName = `${woOrRefId}_${uuid}_video.mp4`;

    // ── 4. Get SAS upload URL ────────────────────────────────────────────
    const responseData = await postVideoAttachByUrl(fileName, uuid);
    const { upload_url, blob_url, filename } = responseData;

    if (!upload_url) throw new Error('No upload URL returned from server');

 // ── 5. Direct upload to Azure (0 → 90%) ─────────────────────────────
const up = { current: 0, target: 0 };
let speedLastWritten = 0;
let speedLastTime    = Date.now();
let currentSpeed     = 0;

const uploadSmoother = setInterval(() => {
  if (up.current < up.target) {
    const step = Math.min(3, Math.max(0.5, (up.target - up.current) * 0.15));
    up.current = Math.min(up.current + step, up.target);

    // prevent early 100
    setUploadProgress(Math.min(99, Math.round(up.current)), currentSpeed);
  }
}, 80);

try {
  const filePath = uploadUri.startsWith('file://')
    ? uploadUri.replace('file://', '')
    : uploadUri;

  const task = ReactNativeBlobUtil.fetch(
    'PUT',
    upload_url,
    {
      'Content-Type': 'application/octet-stream',
      'x-ms-blob-type': 'BlockBlob',
    },
    ReactNativeBlobUtil.wrap(filePath),
  );

  // 🔥 REAL PROGRESS (mapped to 0–90) + live speed
  task.uploadProgress((written, total) => {
    const now     = Date.now();
    const elapsed = (now - speedLastTime) / 1000;
    const delta   = written - speedLastWritten;
    if (elapsed >= 1 && delta > 0) {
      currentSpeed     = delta / elapsed;   // bytes per second
      speedLastWritten = written;
      speedLastTime    = now;
    }
    if (total > 0) {
      const percent = (written / total) * 90;
      up.target = percent;
    }
  });

  const resp = await task;

  if (resp?.respInfo?.status !== 201) {
    const text = typeof resp?.text === 'function'
      ? await resp.text()
      : '';
    throw new Error(`Upload failed [${resp?.respInfo?.status}]: ${text}`);
  }

  // ensure progress reaches 90 smoothly
  up.target = 90;

} catch (e) {
  console.error('[Step 5] Upload failed:', e);
  throw new Error(`Video upload to storage failed: ${e.message}`);
} finally {
  clearInterval(uploadSmoother);
}

    // ── 6. Register in backend (90 → 96%) ───────────────────────────────
    setUploadProgress(90);
    const attachmentData = {
      file_type: 'video/mp4',
      filename: filename,
      work_order_id: sonoRef.current,
      reference_id: MathTruncHandler(itemRef.current?.workorder_step_id),
      reference_type: notesTagsTypes.work_order_step,
      uuid_uuid: uuid,
      created_date: `${new Date()}`,
      attachment_id: 0,
      path_url: blob_url,
      device_local_db_id: '2',
      action: APIMETHODS.POST,
    };

    // Slowly creep 90 → 99 so the bar doesn't freeze while API call runs
    let fakeP = 90;
    const registerTicker = setInterval(() => {
      fakeP = Math.min(fakeP + Math.max(0.2, (99 - fakeP) * 0.15), 99);
      setUploadProgress(Math.round(fakeP));
    }, 500);

    let res;
    try {
      res = await postVideoAttachForBlob(attachmentData, uuid);
    } finally {
      clearInterval(registerTicker);
    }
    setUploadProgress(100);

    if (!res?.success) {
      throw new Error(res?.message || 'Failed to save attachment record');
    }

    if (res?.success) {
      const attachmentRecord      = res?.data?.attachment;
      const attachmentlinkRecords = res?.data?.attachment_link;

      // ── 7. Duplicate check ─────────────────────────────────────────────
      const ifFileExists = await checkWorkOrderAttachmentExists(
        attachmentRecord.reference_id,
        attachmentRecord.file_name,
      );

      if (ifFileExists) {
        Alert.alert('File Already Exists!');
        resetLoadingStates();
        return;
      }

      // ── 8. Get SAS read URL (96 → 100%) ───────────────────────────────
      let sasUrl = null;
      try {
        sasUrl = await getAttachmentSasUrlByPathUrl(
          attachmentRecord?.path_url,
          attachmentRecord?.attachment_id,
        );
      } catch (e) {
        console.warn(e, 'Failed to get SAS URL....');
      }

      // ── 9. Save locally ────────────────────────────────────────────────
      await insertAttachment(
        attachmentRecord,
        attachmentRecord?.path_url,
        sasUrl,
      );

      if (Array.isArray(attachmentlinkRecords)) {
        for (const attachLink of attachmentlinkRecords) {
          await insertAttachmentLink(attachLink);
        }
      }
      
 if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
            const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
            getWoStatsBasedOnId(attachmentRecord?.work_order_id, { attachment: true });
          }
      // ── 10. handlenoteImageFun ─────────────────────────────────────────
      // Kept your original handlenoteImageFun call with all original args
      handlenoteImageFun(
        Object.assign(attachmentRecord, {
          file_path:          attachmentRecord?.path_url,
          original_file_path: sasUrl,
          thumbnail:          'video',
          attachment_name:    attachmentRecord?.file_name,
        }),
        itemRef.current,  // ← always current, not stale initial-render value
        null,
        null,
        null,
      );

      // ── 11. Close video modal after successful upload ─────────────────
      closeVideoModal();
    }

  } catch (error) {
    console.error('Video upload failed:', error);
    Alert.alert('Upload failed', error.message || 'Please try again.');
  } finally {
    // Always clean up local temp files — even on failure
    if (originalUri) await RNFS.unlink(originalUri).catch(() => {});
    if (uploadUri && uploadUri !== originalUri) await RNFS.unlink(uploadUri).catch(() => {});
    resetLoadingStates();
  }
};

  const deleteAttachment = useCallback(
    async attachName => {
      if (!attachName) return;
      const step = useWorkflowDataStore.getState().stepsById[item.workorder_step_id];
      if (!step) return;

      const normalizedId    = attachName?.toString();
      const afterDeleteNote = attachmentsRef.current.filter(
        AttachItem =>
          !(
            AttachItem?.attachment_name?.toString() === normalizedId ||
            AttachItem?.filename?.toString() === normalizedId
          ),
      );
      const stepUpdate = { ...step, attachment_list: afterDeleteNote };

      const choiceId      = stepUpdate?.choice_result;
      const matchedChoice = stepUpdate?.step_choice.find(c => c.choice_id === choiceId);

      const yesNoReqStatus =
        (stepUpdate?.type === ContentTypes.YESNO ||
          stepUpdate?.type === ContentTypes.MULTIPLECHOICE)
          ? matchedChoice?.image_required ?? stepUpdate?.image_required
          : stepUpdate.image_required;

      const viewFormdeleteAttach =
        step?.type === ContentTypes.COMPLETEFORM && step?.step_complete === 1;

      const needsImageButMissing =
        (stepUpdate?.image_required || stepUpdate?.type === ContentTypes.SIGNATURE) &&
        stepUpdate.attachment_list?.length === 0;

      const isOptionalContentTypeWithoutImage =
        !stepUpdate?.step_required &&
        stepUpdate.type === ContentTypes.CONTENT_TYPE &&
        !stepUpdate?.image_required;

      if (
        needsImageButMissing ||
        isOptionalContentTypeWithoutImage ||
        yesNoReqStatus ||
        viewFormdeleteAttach
      ) {
        const updatedItem = {
          ...stepUpdate,
          step_complete: 0,
          ...(yesNoReqStatus && {
            image_required: matchedChoice?.image_required ?? item?.image_required,
          }),
        };
        await updateStepComplete(item?.workorder_step_id, true);
        await completeStepRef.current(updatedItem);
      } else {
        await completeStepRef.current(stepUpdate);
      }

      setShowWoListModal(false);
      setActiveAttachment(null);
      useWorkflowDataStore.getState().updateStep(item.workorder_step_id, { attachment_list: afterDeleteNote });
      setWorkorderAttachments(prev =>
        prev?.filter(img =>
          !(
            img?.attachment_name?.toString() === normalizedId ||
            img?.filename?.toString() === normalizedId
          )
        )
      );
    },
    [],  // ← no deps, uses refs
  );

  const showWoListFun = flag => setShowWoListModal(!!flag);

  return (
    <>
      {expanded && workflowAttachments.length > 0 && (
        <View style={WorkFlowStyles.attachmentView}>
          <WorkFlowAttachments
            key={`${item.workorder_step_id}_${workflowAttachments?.length}`}
            showwoListModal={showwoListModal}
            media={workflowAttachments}
            route={route}
            showWoListFun={showWoListFun}
            deleteAttachment={deleteAttachment}
            activeAttachment={activeAttachment}
            navigation={navigation}
            sono={sono}
            setShowWoListModal={setShowWoListModal}
          />
        </View>
      )}
    </>
  );
};

export default React.memo(RenderWorkFlowAttachments);