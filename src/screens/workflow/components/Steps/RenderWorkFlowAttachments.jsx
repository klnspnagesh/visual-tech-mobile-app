import { View, Platform, Alert } from 'react-native'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles';
import WorkFlowAttachments from '../../WorkFlowAttachments';
import { checkStepRules } from '../../CheckStepRules';
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import { getAttachmentsByReferenceIdAndType } from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {
  uploadMediaToBlob,
  uploadVideoToBlob,
} from '../../../../services/AttachmentServices';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import { generateUuidGlobal } from '../../../../services/Uuid';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import RNFS from 'react-native-fs';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { EventRegister } from 'react-native-event-listeners';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { removeSignatureFromThegeneratedPdf } from '../../WorkFlowUtils/viewFormUtils';
import AttachmentDeleteModal from '../../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { gateStepAction } from '../utils/CompletionUtils/wfCompleteEvaluation';
import { normalizeAttachmentId } from '../../../../utils/attachmentIdentity';
import { isPdf, isVideo } from '../../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { isEstimateParent, workflowReferenceTypes } from '../../WorkflowParent';
import { workflowPermission } from '../../WorkflowParent';

const RenderWorkFlowAttachments = ({route,
   navigation, sono, item,
  completeStepLevel, assignmentId,  }) => {
    const isConnected = useIsConnected()
    const {setWorkorderAttachments} = useTabData();

  // Helper function to filter out signature attachments
  const filterOutSignatures = (attachments) => {
    return (attachments || []).filter(att => att?.file_type?.toLowerCase() !== 'signature');
  };

  const storeAttachments = useWorkflowDataStore(s => s.stepsById[item.workorder_step_id]?.attachment_list);
  const rawAttachmentList = storeAttachments ?? item?.attachment_list ?? [];
  const workflowAttachments = filterOutSignatures(rawAttachmentList);
  const signatureAttachment = item?.type === ContentTypes.SIGNATURE
    ? rawAttachmentList.find(att => att?.file_type?.toLowerCase() === 'signature')
    : null;
  const [showwoListModal, setShowWoListModal]          = useState(false);
  const [activeAttachment, setActiveAttachment]        = useState('');
  const [signatureDeleteModal, setSignatureDeleteModal] = useState(false);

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
  const setIsVideoUploading = (val, mediaLabel = 'video') => _setVideoUpload(!!val, 0, mediaLabel);
  const setUploadProgress   = (val, speed = 0) => _setVideoUploadProgress(val, speed);

  // ── Stable refs — always point to latest functions without re-registering
  const itemRef             = useRef(item);
  const completeStepRef     = useRef(completeStepLevel);
  const sonoRef             = useRef(sono);
  const routeRef            = useRef(route);
  const isConnectedRef      = useRef(isConnected);
  const attachmentsRef      = useRef(workflowAttachments);
  const assignmentIdRef     = useRef(assignmentId);

  // Keep refs up to date on every render
  useEffect(() => { itemRef.current         = item;              });
  useEffect(() => { completeStepRef.current = completeStepLevel; });
  useEffect(() => { sonoRef.current         = sono;              });
  useEffect(() => { routeRef.current        = route;             });
  useEffect(() => { isConnectedRef.current  = isConnected;       });
  useEffect(() => { attachmentsRef.current  = workflowAttachments; });
  useEffect(() => { assignmentIdRef.current = assignmentId;      });
  // ─────────────────────────────────────────────────────────────────────────
 const expanded   = useWorkflowUIStore(state => state.expandedSteps[item.workorder_step_id]);
  useEffect(() => {
    const initializeAttachments = async () => {
      const { stepsById, updateStep } = useWorkflowDataStore.getState();
      const storeAttachments = stepsById[item.workorder_step_id]?.attachment_list;

      // Fetch fresh attachments from DB (includes synced attachments)
      try {
        const dbAttachments = await getAttachmentsByReferenceIdAndType(
          item.workorder_step_id,
          workflowReferenceTypes().step
        );

        if (dbAttachments && dbAttachments.length > 0) {
          const filteredDb = filterOutSignatures(dbAttachments);

          // If store has attachments too, merge them (store might have newer ones)
          if (storeAttachments && storeAttachments.length > 0) {
            // filteredDb rows (from getAttachmentsByReferenceIdAndType) only ever carry
            // attachment_id, never id — dedupe on attachment_id on both sides so an
            // already-synced store attachment isn't appended a second time.
            const storeById = new Map(
              storeAttachments.map(a => [normalizeAttachmentId(a.attachment_id ?? a.id), a])
            );
            // For an id present in BOTH, prefer the store's copy — it may carry
            // editTime from a just-completed local edit (updateAttachmentImage
            // stamps it there via updateStep), which filteredDb (a plain DB read)
            // never has. Keeping filteredDb here on every remount of this component
            // silently dropped that editTime, defeating buildEditedImageSource's
            // cache-bust past Android's stale native image cache for an in-place
            // ninepack edit (same path/filename before and after — see
            // feedback_ninepack_filename_stability).
            const merged = filteredDb.map(dbItem => {
              const storeItem = storeById.get(normalizeAttachmentId(dbItem.attachment_id ?? dbItem.id));
              return storeItem ? { ...dbItem, ...storeItem } : dbItem;
            });
            // Both sides go through normalizeAttachmentId: filteredDb rows come out of
            // SQLite as "47375.0" on iOS while the store holds the API's 47375, so the
            // raw Set lookup reported "not present" for a row that was present and
            // re-added it on every remount.
            const dbIds = new Set(filteredDb.map(a => normalizeAttachmentId(a.attachment_id ?? a.id)));
            const toAdd = storeAttachments.filter(
              a => !dbIds.has(normalizeAttachmentId(a.attachment_id ?? a.id)),
            );
            updateStep(item.workorder_step_id, { attachment_list: [...merged, ...toAdd] });
          } else {
            // Only DB attachments
            updateStep(item.workorder_step_id, { attachment_list: filteredDb });
          }
          return;
        }
      } catch (err) {
        console.error('[RenderWorkFlowAttachments] DB query failed:', err);
      }

      // Fallback: if DB is empty or failed, use store or props
      if (!storeAttachments) {
        const filteredAttachments = filterOutSignatures(item?.attachment_list ?? []);
        updateStep(item.workorder_step_id, { attachment_list: filteredAttachments });
      }
    };

    initializeAttachments();
  }, []);

  // ── Stable handlers using refs — never recreated ──────────────────────────
  const handleCloseModal = useCallback(() => {
    closeAttachNoteModal();
  }, []);

  const handleTakeaPhoto = useCallback(() => {
    const stepId = itemRef.current.workorder_step_id;
    if (Platform.OS === 'ios') {
      setTimeout(() => openCameraModal(stepId), 300);
    } else {
      openCameraModal(stepId);
    }
    closeAttachNoteModal();
  }, []);  // ← no deps, uses ref

  const handleTakeaVideo = useCallback(() => {
    const stepId = itemRef.current.workorder_step_id;
    if (Platform.OS === 'ios') {
      setTimeout(() => openVideoModal(stepId), 300);
    } else {
      openVideoModal(stepId);
    }
    closeAttachNoteModal();
  }, []);  // ← no deps, uses ref

  const handleimgChange = useCallback(async (
    img,
    inpObj,
    _selectedStep,
    _localinpObj,
    _companyId,
    batchContext = null,
  ) => {
    const item             = itemRef.current;
    const completeStepLevel = completeStepRef.current;

    if (inpObj?.type?.includes('video/')) {
      await handleMediaCaptured(inpObj, 'video', batchContext);
      return true;
    }

    const newAttachments = filterOutSignatures([...(item.attachment_list || []), img]);
    const stepUpdate = {
      ...item,
      resallowAttachment: true,
      attachment_list: newAttachments,
    };

    useWorkflowDataStore.getState().updateStep(item.workorder_step_id, { attachment_list: stepUpdate.attachment_list });
    // Mirror into Library with its TRUE reference_type/reference_id (work_order_step) —
    // do NOT fake it to work_order here. Faking it used to corrupt edit/rename (the
    // server would create a duplicate attachment instead of updating this one) and
    // broke Library's own delete-sync with the step store. The "can only delete from
    // the step page" rule is now enforced explicitly in AttachmentDeleteModal instead.
    setWorkorderAttachments(prev => [...prev, img]);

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

    if (item?.type === 'Signature') {
      const mergedObj = { ...inpObj, ...img };
      const localUri = mergedObj.file_path || mergedObj.original_file_path;
      if (localUri) {
        const meta = {
          work_order_id:  isEstimateParent() ? null : sonoRef.current,
          reference_id:   MathTruncHandler(item?.workorder_step_id),
          reference_type: workflowReferenceTypes().step,
          uuid_uuid:      mergedObj.uuid_uuid || mergedObj.id,
          display_name:   item.name,
        };
        uploadMediaToBlob(localUri, meta, null).then(result => {
          if (!result) return;
          const { attachmentRecord, sasUrl, localPath } = result;
          const serverObj = Object.assign({}, attachmentRecord, {
            id:                 attachmentRecord?.attachment_id,
            file_path:          attachmentRecord?.path_url,
            original_file_path: localPath || sasUrl,
            thumbnail_url:
  attachmentRecord?.thumbnail_url ||
  sasUrl ||
  attachmentRecord?.path_url,
            attachment_name:    attachmentRecord?.file_name,
          });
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
                ? serverObj
                : att
            )
          );
        });
      }
    } else {
      const localUri = inpObj.file_path || inpObj.uri;
      if (localUri) {
        const meta = {
          work_order_id:  isEstimateParent() ? null : sonoRef.current,
          reference_id:   MathTruncHandler(item?.workorder_step_id),
          reference_type: workflowReferenceTypes().step,
          uuid_uuid:      inpObj.uuid_uuid || inpObj.id,
          display_name:   item?.name,
          starting_suffix: batchContext ? batchContext.index + 1 : 1,
        };
        const mediaLabel = batchContext && batchContext.total > 1 ? 'files' : (inpObj?.type?.startsWith('image/') ? 'image' : inpObj?.type?.startsWith('video/') ? 'video' : 'File');
        // For batch uploads, set label and progress only on first file
        if (!batchContext || batchContext.index === 0) {
          useWorkflowUIStore.getState().setVideoUpload(true, 0, mediaLabel);
        }

        // Seed progress based on batch position
        const batchBase  = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
        const batchShare = batchContext ? 1 / batchContext.total : 1;

        (async () => {
          try {
            let currentMeta = { ...meta };
            let silentRetries = 0;
            let result;
            while (true) {
              try {
                result = await uploadMediaToBlob(localUri, currentMeta, p => useWorkflowUIStore.getState().setVideoUploadProgress(batchBase + batchShare * p, 0));
                break;
              } catch (uploadErr) {
                if (uploadErr.code !== 'FILENAME_EXISTS') throw uploadErr;
                if (silentRetries < 20) {
                  silentRetries++;
                  const attempted = uploadErr.attemptedFileName || currentMeta.file_name || '';
                  const dotIdx = attempted.lastIndexOf('.');
                  const nameNoExt = dotIdx > 0 ? attempted.slice(0, dotIdx) : attempted;
                  const fileExt = dotIdx > 0 ? attempted.slice(dotIdx) : '';
                  const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
                  const autoName = suffixMatch
                    ? suffixMatch[1] + '_' + (parseInt(suffixMatch[2]) + 1) + fileExt
                    : nameNoExt + '_2' + fileExt;
                  currentMeta = { ...currentMeta, file_name: autoName, starting_suffix: undefined };
                } else {
                  throw uploadErr;
                }
              }
            }
            if (!result) {
              // Only reset if this is the last file in batch
              if (!batchContext || batchContext.isLast) {
                useWorkflowUIStore.getState().setVideoUpload(false, 0, mediaLabel);
              }
              return;
            }
            const { attachmentRecord, sasUrl, localPath } = result;
            const serverObj = Object.assign({}, attachmentRecord, {
              id:                 attachmentRecord?.attachment_id,
              file_path:          attachmentRecord?.path_url,
              original_file_path: localPath || sasUrl,
              thumbnail_url:      isVideo(attachmentRecord?.file_type) || isPdf(attachmentRecord?.file_type) ? attachmentRecord?.thumbnail_url ?? null : null,
              local_file_path:    localPath || localUri,
              attachment_name:    attachmentRecord?.file_name,
            });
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
                      reference_type: workflowReferenceTypes().parent,
                      reference_id:   sonoRef.current,
                    }
                  : att
              )
            );
            useWorkOrderListStore.getState().getWoStatsBasedOnId(
              MathTruncStringHandler(attachmentRecord?.work_order_id),
              { attachment: true },
            );
            // Only reset loading after the last file in a batch
            if (!batchContext || batchContext.isLast) {
              setTimeout(() => useWorkflowUIStore.getState().setVideoUpload(false, 0, mediaLabel), 800);
            }
          } catch (e) {
            // Only reset on error if this is the last file
            if (!batchContext || batchContext.isLast) {
              useWorkflowUIStore.getState().setVideoUpload(false, 0, mediaLabel);
            }
            console.error('[handleimgChange] blob upload error:', e);
          }
        })();
      }
    }
  }, []);  // ← no deps, uses refs

  // ── Register callbacks ONCE on mount only ────────────────────────────────
  useEffect(() => {
    registerStepCallbacks(item.workorder_step_id, {
      handleimgChange,
      handleTakeaPhoto,
      handleTakeaVideo,
      // Lets SignatureAttachmentCard (rendered higher up by SignatureComponent,
      // for layout reasons) trigger the same confirm-delete flow used for every
      // other attachment, since `deleteAttachment` and its DB-cleanup modal live here.
      openSignatureDeleteModal: () => gateStepAction({
        specificStep: itemRef.current,
        sono: sonoRef.current,
        assignmentId: assignmentIdRef.current,
        onProceed: () => setSignatureDeleteModal(true),
      }),
    });
    return () => unregisterStepCallbacks(item.workorder_step_id, [
      'handleimgChange', 'handleTakeaPhoto', 'handleTakeaVideo', 'openSignatureDeleteModal',
    ]);
  }, []);  // ← empty deps — registers once, never re-registers

  // ─────────────────────────────────────────────────────────────────────────

  // ── Listen for photo/video captured in CameraVideoModalHost ──────────────
  useEffect(() => {
    const photoListener = EventRegister.addEventListener(
      'CAMERA_PHOTO_TAKEN',
      async ({ photo, type, stepId, batchIndex = 0 }) => {
        if (stepId !== itemRef.current.workorder_step_id) return;
        if (batchIndex > 0) {
          await new Promise(resolve => setTimeout(resolve, batchIndex * 30));
        }
        try {
          await PostAttachmentMedia(photo, type, batchIndex + 1);
        } catch (e) {
          console.error('[CAMERA_PHOTO_TAKEN] unhandled error:', e);
        }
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

const PostAttachmentMedia = async (data, _type, startingSuffix = 1) => {
  const item        = itemRef.current;
  const sono        = sonoRef.current;
  const isConnected = isConnectedRef.current;

  if (!data || Object.keys(data).length === 0) return;
  try {
    const resolvedUri = data.path || data.uri;
    if (!resolvedUri) return;

    const uuid     = await generateUuidGlobal();
    const fileName = resolvedUri.split('/').pop();

    const tempImg = {
      id:              uuid,
      uuid_uuid:       uuid,
      attachment_name: `${MathTruncHandler(item.workorder_step_id)}_${fileName}`,
      filename:        `${MathTruncHandler(item.workorder_step_id)}_${fileName}`,
      file_type:       'image/jpeg',
      file_path:       resolvedUri,
      thumbnail_url: resolvedUri,
      work_order_id:   isEstimateParent() ? null : sono,
      reference_id:    MathTruncHandler(item?.workorder_step_id),
      reference_type:  workflowReferenceTypes().step,
      isConnected,
      created_date:    `${new Date()}`,
    };

    handlenoteImageFun(tempImg, item);

    const meta = {
      work_order_id:  isEstimateParent() ? null : sono,
      reference_id:   MathTruncHandler(item?.workorder_step_id),
      reference_type: workflowReferenceTypes().step,
      uuid_uuid:      uuid,
      display_name:   item?.name,
      starting_suffix: startingSuffix,
    };

    useWorkflowUIStore.getState().setVideoUpload(true, 0, 'image');
    try {
      let currentMeta = { ...meta };
      let silentRetries = 0;
      let result;
      while (true) {
        try {
          result = await uploadMediaToBlob(resolvedUri, currentMeta, p => useWorkflowUIStore.getState().setVideoUploadProgress(p, 0));
          break;
        } catch (uploadErr) {
          if (uploadErr.code !== 'FILENAME_EXISTS') throw uploadErr;
          if (silentRetries < 20) {
            silentRetries++;
            const attempted = uploadErr.attemptedFileName || currentMeta.file_name || '';
            const dotIdx = attempted.lastIndexOf('.');
            const nameNoExt = dotIdx > 0 ? attempted.slice(0, dotIdx) : attempted;
            const fileExt = dotIdx > 0 ? attempted.slice(dotIdx) : '';
            const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
            const autoName = suffixMatch
              ? suffixMatch[1] + '_' + (parseInt(suffixMatch[2]) + 1) + fileExt
              : nameNoExt + '_2' + fileExt;
            currentMeta = { ...currentMeta, file_name: autoName, starting_suffix: undefined };
          } else {
            throw uploadErr;
          }
        }
      }
      if (!result) {
        useWorkflowUIStore.getState().setVideoUpload(false, 0, 'image');
        const { stepsById, updateStep } = useWorkflowDataStore.getState();
        const curList = stepsById[item.workorder_step_id]?.attachment_list ?? [];
        updateStep(item.workorder_step_id, { attachment_list: curList.filter(att => att?.id !== uuid) });
        attachmentsRef.current = attachmentsRef.current.filter(att => att?.id !== uuid);
        setWorkorderAttachments(prev => prev.filter(att => att?.id !== uuid));
      } else {
        const { attachmentRecord, sasUrl, localPath } = result;
        const serverObj = Object.assign({}, attachmentRecord, {
          id:                 attachmentRecord?.attachment_id,
          file_path:          attachmentRecord?.path_url,
          original_file_path: localPath || sasUrl,
          thumbnail_url:      null,
          local_file_path:    resolvedUri,
          attachment_name:    attachmentRecord?.file_name,
        });
        const { stepsById, updateStep } = useWorkflowDataStore.getState();
        const curList = stepsById[item.workorder_step_id]?.attachment_list ?? [];
        updateStep(item.workorder_step_id, {
          attachment_list: curList.map(att =>
            att?.id === uuid || att?.attachment_name === tempImg.attachment_name
              ? serverObj : att
          ),
        });
        setWorkorderAttachments(prev =>
          prev.map(att =>
            att?.id === uuid || att?.attachment_name === tempImg.attachment_name
              ? { ...serverObj, reference_type: workflowReferenceTypes().parent }
              : att
          )
        );
        EventRegister.emit('EventListener for Library add', {
          ...serverObj,
          reference_type: workflowReferenceTypes().parent,
          reference_id:   sono,
        });
        useWorkOrderListStore.getState().getWoStatsBasedOnId(
          MathTruncStringHandler(attachmentRecord?.work_order_id),
          { attachment: true },
        );
        setTimeout(() => useWorkflowUIStore.getState().setVideoUpload(false, 0, 'image'), 800);
      }
    } catch (e) {
      useWorkflowUIStore.getState().setVideoUpload(false, 0, 'image');
      // Remove the optimistic placeholder so a failed upload doesn't leave a broken thumbnail
      const { stepsById, updateStep } = useWorkflowDataStore.getState();
      const curList = stepsById[item.workorder_step_id]?.attachment_list ?? [];
      updateStep(item.workorder_step_id, { attachment_list: curList.filter(att => att?.id !== uuid) });
      attachmentsRef.current = attachmentsRef.current.filter(att => att?.id !== uuid);
      setWorkorderAttachments(prev => prev.filter(att => att?.id !== uuid));
      console.error('[PostAttachmentMedia] blob upload error:', e);
    }
  } catch (error) {
    console.error('[PostAttachmentMedia] error:', error);
  }
};

const handlePostUpdate = async (stepUpdate) => {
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

};

const handlenoteImageFun = (img, item) => {
  // Filter out signature attachments before processing
  if (img?.file_type?.toLowerCase() === 'signature') {
    return;
  }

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

  const nextAttachments = filterOutSignatures([...current, img]);
  attachmentsRef.current = nextAttachments;

  const stepUpdate = {
    ...item,
    resallowAttachment: true,
    attachment_list: nextAttachments,
  };

  const { updateStep } = useWorkflowDataStore.getState();
  updateStep(item.workorder_step_id, { attachment_list: nextAttachments });

  setWorkorderAttachments(prevGlobal => [...prevGlobal, img]);

  handlePostUpdate(stepUpdate);
};

const handleMediaCaptured = async (video, type, batchContext = null) => {
  if (type !== 'video') return;

  // For batch uploads, set label only on first file to avoid flickering
  const mediaLabel = batchContext && batchContext.total > 1 ? 'files' : 'video';
  if (!batchContext || batchContext.index === 0) {
    setIsVideoUploading(true, mediaLabel);
  }
  const resetLoadingStates = () => _setVideoUpload(false, 0, mediaLabel);

  // Seed progress based on batch position
  const batchBase  = batchContext ? (batchContext.index / batchContext.total) * 100 : 0;
  const batchShare = batchContext ? 1 / batchContext.total : 1;

  const originalUri = decodeURIComponent(video.path);

  const up = { current: 0, target: 0 };
  let currentSpeed = 0;
  const smoother = setInterval(() => {
    if (up.current < up.target) {
      const step = Math.min(3, Math.max(0.5, (up.target - up.current) * 0.15));
      up.current = Math.min(up.current + step, up.target);
      setUploadProgress(Math.min(batchBase + batchShare * 99, Math.round(batchBase + batchShare * up.current)), currentSpeed);
    }
  }, 80);

  try {
    const result = await uploadVideoToBlob(
      originalUri,
      {
        reference_id:   MathTruncHandler(itemRef.current?.workorder_step_id),
        reference_type: workflowReferenceTypes().step,
        work_order_id:  isEstimateParent() ? null : sonoRef.current,
        display_name:   itemRef.current?.name,
      },
      {
        onProgress: p => { up.target = p; },
        onSpeed:    s => { currentSpeed = s; },
      },
    );

    const { attachmentRecord, sasUrl, localPath } = result;

    if (
      attachmentRecord?.reference_type === workflowReferenceTypes().step ||
      attachmentRecord?.reference_type === workflowReferenceTypes().parent
    ) {
      useWorkOrderListStore.getState().getWoStatsBasedOnId(
        MathTruncStringHandler(attachmentRecord?.work_order_id),
        { attachment: true },
      );
    }

    handlenoteImageFun(
      Object.assign({}, attachmentRecord, {
        file_path:          attachmentRecord?.path_url,
        original_file_path: localPath || sasUrl,
        thumbnail_url: attachmentRecord?.thumbnail_url ?? null,
        attachment_name:    attachmentRecord?.file_name,
      }),
      itemRef.current,
    );

    closeVideoModal();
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

  const deleteAttachment = useCallback(
    async (attachName, attachmentItem) => {
      if (!getRolePermission(workflowPermission('attachments.delete'))) return;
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
          ? Boolean(stepUpdate?.image_required ? stepUpdate?.image_required : matchedChoice?.image_required ?? stepUpdate?.image_required)
            && stepUpdate.attachment_list?.length === 0
          : false;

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
            image_required: stepUpdate?.image_required
              ? stepUpdate?.image_required
              : matchedChoice?.image_required ?? stepUpdate?.image_required,
          }),
        };
        await updateStepComplete(item?.workorder_step_id, true);
        await completeStepRef.current(updatedItem);
      } else {
        await completeStepRef.current(stepUpdate);
      }
      if (attachmentItem?.file_type?.toLowerCase()?.includes('signature') && step?.signature_attribute?.master_form) {
        await removeSignatureFromThegeneratedPdf(attachmentItem?.work_order_id, step, completeStepLevel, setWorkorderAttachments);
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
      const workOrderId = step?.work_order_id || item?.work_order_id;
      if (workOrderId) {
        useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(workOrderId), { attachment: true });
      }
    },
    [],  // ← no deps, uses refs
  );

  const showWoListFun = flag => setShowWoListModal(!!flag);

  return (
    <>
      {expanded && workflowAttachments.length > 0 && (
        <View style={WorkFlowStyles.attachmentView}>
          <WorkFlowAttachments
            key={`${item.workorder_step_id}`}
            showwoListModal={showwoListModal}
            media={workflowAttachments}
            route={route}
            showWoListFun={showWoListFun}
            deleteAttachment={deleteAttachment}
            activeAttachment={activeAttachment}
            navigation={navigation}
            sono={sono}
            specificStep={item}
            assignmentId={assignmentId}
            setShowWoListModal={setShowWoListModal}
          />
        </View>
      )}

      {signatureDeleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={() => setSignatureDeleteModal(false)}
          deleteModal={signatureDeleteModal}
          attachmentItem={signatureAttachment}
          TotalAttachmentsFilter={() => {}}
          deleteAttachment={deleteAttachment}
          FromLibrary={true}
        />
      )}
    </>
  );
};

export default React.memo(RenderWorkFlowAttachments);