import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { EventRegister } from 'react-native-event-listeners';
import CustomerSignatureModal from './CustomerSignatureModal';
import ShowMessageModal from '../../screens/workflow/WorkFlowModals/ShowMessageModal';
import StatusUpdateFailedModal from '../../screens/workflow/WorkFlowModals/StatusUpdateFailedModal';
import SignatureIcon from '../../assets/Images/signature.svg';
import Strings from '../../utils/Strings';
import { MODAL_HANDOFF_DELAY, REQUEST_STATUS_SIGNATURE } from '../../services/StatusSignatureGate';
import { canSignStage, getSignatureSignerName, getSignatureStage, saveWoSignature, toWoId } from '../../services/WoSignatureService';
import { selectCompletionSignatureMissing, selectSignatureMissing, useWoSignatureStore } from '../../store/WoSignatureStore';

const IOS_MODAL_HANDOFF_DELAY = 650;
// Store actions never change identity.
const { loadWoSignatures, openWoSignature, closeWoSignature, clearStatusRejection } = useWoSignatureStore.getState();

// Pre-work / post-work signature flow for one open work order: keeps its
// signatures loaded for the current status, auto-prompts when the required one
// is missing, answers the status-change gate, and renders the notice and the pad.
// Lives apart from the tabs so pad state never re-renders them.
const WoSignatureHost = ({ sono, status, customerName, isGeneralLockdown, isWoCompleted, isPreviewPending }) => {
  const woId = toWoId(sono);
  const entry = useWoSignatureStore(state => state.byWoId[woId]);
  const request = useWoSignatureStore(state => (state.request?.woId === woId ? state.request : null));
  const statusRejection = useWoSignatureStore(state => (state.statusRejection?.woId === woId ? state.statusRejection : null));
  const [isSaving, setIsSaving] = useState(false);
  const [nameError, setNameError] = useState('');
  const requestStage = request?.stage;
  const requestOpen = !!request;
  useEffect(() => setNameError(''), [requestStage, requestOpen]);

  // A preview has no work_order_id yet; this runs again once the downloaded ids are in.
  useEffect(() => {
    if (isPreviewPending || !woId) return;
    loadWoSignatures(woId, status);
  }, [woId, status, isPreviewPending]);

  // First arrival on this WO (or on a new status of it) while a required signature
  // is missing: open the pad instead of waiting for a tap. Closing it unsigned leaves
  // the passive tap-anywhere gate (the tabs' read-only press) in charge. Lockdown
  // skips it — except a completed WO still owing its completion signature
  // (e.g. COMPL arrived through a refresh from the ERP).
  const autoPromptedKeyRef = useRef(null);
  const autoPromptTimerRef = useRef(null);
  const signatureMissing = selectSignatureMissing(entry);
  const completionSignatureMissing = selectCompletionSignatureMissing(entry);
  const requiredStage = entry?.requiredStage;
  const entryStatus = entry?.status;
  useEffect(() => {
    if (isPreviewPending || signatureMissing !== true) return;
    if (isGeneralLockdown && !completionSignatureMissing) return;
    const autoPromptKey = `${woId}:${entryStatus}:${requiredStage}`;
    if (autoPromptedKeyRef.current === autoPromptKey) return;
    autoPromptedKeyRef.current = autoPromptKey;
    // Lists that open this screen (Customer/Equipment → Workorders) keep their
    // "Fetching data..." Modal up until after navigating, so on iOS it is still
    // fading out when we land here — presenting the pad then gets dropped and
    // leaves an invisible Modal swallowing every touch.
    if (Platform.OS === 'ios') {
      autoPromptTimerRef.current = setTimeout(() => openWoSignature(woId, requiredStage), IOS_MODAL_HANDOFF_DELAY);
    } else {
      openWoSignature(woId, requiredStage);
    }
  }, [woId, entryStatus, requiredStage, signatureMissing, completionSignatureMissing, isGeneralLockdown, isPreviewPending]);
  useEffect(() => () => clearTimeout(autoPromptTimerRef.current), [woId]);

  // Status changes that need a signature first (StatusSignatureGate).
  useEffect(() => {
    if (!woId) return undefined;
    const listener = EventRegister.addEventListener(REQUEST_STATUS_SIGNATURE, payload => {
      if (toWoId(payload?.sono) !== woId) return;
      payload.onHandled?.();
      openWoSignature(woId, payload.stage, { onResult: payload.onResult, editable: true });
    });
    return () => {
      EventRegister.removeEventListener(listener);
      if (useWoSignatureStore.getState().request?.woId === woId) closeWoSignature(false);
    };
  }, [woId]);

  const handleSave = useCallback(async (signatureData, signedByName) => {
    let saved = false;
    let keepOpen = false;
    console.log('[SIGDBG] host save', { woId, stage: request?.stage, typed: signedByName, customerName });
    try {
      setIsSaving(true);
      await saveWoSignature({
        sono: woId,
        stageKey: request?.stage,
        signatureData,
        signedByName: signedByName || customerName,
      });
      await loadWoSignatures(woId);
      saved = true;
    } catch (error) {
      console.log('[SIGDBG] host save error', { code: error?.code, message: error?.message });
      if (error?.code === 'FILENAME_EXISTS') {
        keepOpen = true;
        setNameError(Strings.SIGNED_BY_EXISTS);
      } else {
        console.error('Error saving customer signature:', error);
      }
    } finally {
      setIsSaving(false);
      if (!keepOpen) closeWoSignature(saved);
    }
  }, [woId, request?.stage, customerName]);

  const handleNoticeSign = useCallback(() => {
    const stage = request?.stage;
    closeWoSignature(false);
    // Opening a second native Modal in the same tick as closing the first can
    // leave the first stuck on screen (RN Modal teardown race on Android) — wait
    // for its close animation to finish before opening the next one.
    setTimeout(() => openWoSignature(woId, stage), MODAL_HANDOFF_DELAY);
  }, [woId, request?.stage]);

  if (statusRejection) {
    return (
      <StatusUpdateFailedModal
        rejection={statusRejection.rejection}
        onClose={clearStatusRejection}
      />
    );
  }

  if (!request) return null;
  const stage = getSignatureStage(request.stage);
  const savedSignerName = getSignatureSignerName(entry?.signatures?.[request.stage]?.attachment);

  if (request.mode === 'notice') {
    return (
      <ShowMessageModal
        messageModalVisible
        showMessage={`This work order does not have a ${stage?.noticeLabel} signature. Please add it first.`}
        multipleActions={true}
        primaryResponseButton="Sign"
        primaryButtonIcon={SignatureIcon}
        handleMessageModal={handleNoticeSign}
        secondaryResponseButton={Strings.CANCEL}
        closeModal={() => closeWoSignature(false)}
      />
    );
  }

  return (
    <CustomerSignatureModal
      isVisible
      onClose={() => closeWoSignature(false)}
      onSave={handleSave}
      isLoading={isSaving}
      fieldLabel={stage?.label}
      signedByName={savedSignerName || customerName || ''}
      existingSignatureUri={request.existingUri}
      viewOnly={!(request.editable || canSignStage(entry, request.stage, isWoCompleted))}
      nameError={nameError}
      onNameChange={() => setNameError('')}
    />
  );
};

export default WoSignatureHost;
