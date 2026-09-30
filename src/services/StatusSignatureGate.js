import { Platform } from 'react-native';
import { EventRegister } from 'react-native-event-listeners';
import { completedStatus, notesTagsTypes } from '../utils/constants';
import { getStatusSignatureSettings } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { MathTruncStringHandler } from '../components/MathTruncHandler';

export const REQUEST_STATUS_SIGNATURE = 'REQUEST_STATUS_SIGNATURE';
export const MODAL_HANDOFF_DELAY = Platform.OS === 'ios' ? 650 : 300;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export const getMissingSignatureStageForStatus = async (sono, targetStatus) => {
  if (!completedStatus.includes(targetStatus)) return null;
  const settings = await getStatusSignatureSettings(targetStatus);
  const stage = settings?.pre_signature_required ? 'pre' : settings?.post_signature_required ? 'post' : null;
  if (!stage) return null;
  const referenceType = stage === 'pre'
    ? notesTagsTypes.work_order_pre_signature
    : notesTagsTypes.work_order_post_signature;
  const attachments = await getAttachmentsByReferenceIdAndType(MathTruncStringHandler(sono), referenceType);
  return attachments?.length ? null : stage;
};

export const ensureSignatureForStatus = async ({ sono, targetStatus, closeCurrentModal }) => {
  let stage;
  try {
    stage = await getMissingSignatureStageForStatus(sono, targetStatus);
  } catch (error) {
    console.error('Status signature check failed:', error);
    return false;
  }
  if (!stage) return true;

  closeCurrentModal?.();
  await wait(MODAL_HANDOFF_DELAY);

  return new Promise(resolve => {
    let handled = false;
    EventRegister.emit(REQUEST_STATUS_SIGNATURE, {
      sono,
      stage,
      onHandled: () => { handled = true; },
      onResult: resolve,
    });
    if (!handled) resolve(false);
  });
};
