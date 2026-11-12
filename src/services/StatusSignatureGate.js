import { Platform } from 'react-native';
import { EventRegister } from 'react-native-event-listeners';
import { getMissingSignatureStageForStatus } from './WoSignatureService';

export const REQUEST_STATUS_SIGNATURE = 'REQUEST_STATUS_SIGNATURE';
export const MODAL_HANDOFF_DELAY = Platform.OS === 'ios' ? 650 : 300;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export const ensureSignatureForStatus = async ({ sono, targetStatus, closeCurrentModal }) => {
  let stage;
  try {
    stage = await getMissingSignatureStageForStatus(sono, targetStatus);
  } catch (error) {
    console.error('Status signature check failed:', error);
    return { proceed: false, signed: false };
  }
  if (!stage) return { proceed: true, signed: false };

  closeCurrentModal?.();
  await wait(MODAL_HANDOFF_DELAY);

  // WoSignatureHost (mounted with the work order's tabs) opens the pad; with no
  // host for this work order there is nowhere to sign, so the move is refused.
  return new Promise(resolve => {
    let handled = false;
    EventRegister.emit(REQUEST_STATUS_SIGNATURE, {
      sono,
      stage,
      onHandled: () => { handled = true; },
      onResult: saved => resolve({ proceed: !!saved, signed: !!saved }),
    });
    if (!handled) resolve({ proceed: false, signed: false });
  });
};
