import { useEffect, useRef, useState } from 'react';
import { EventRegister } from 'react-native-event-listeners';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import {
  AVATAR_CHANGED,
  avatarUri,
  findStoreAvatar,
  getAvatarRows,
  getPendingAvatar,
  normalizeAvatarKey,
} from '../services/AvatarAttachmentService';

const lastAvatarByKey = new Map();

const cacheKeyFor = (referenceType, referenceKey) =>
  `${useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? ''}|${Number(referenceType)}|${referenceKey}`;

const storeSignatureFor = (referenceType, referenceKey) => state => {
  const match = findStoreAvatar(state.attachmentsById, referenceType, referenceKey);
  return match ? `${match.id ?? match.attachment_id}|${match.thumbnail_url ?? ''}` : '';
};

export const useAttachmentAvatar = (referenceType, referenceId) => {
  const referenceKey = normalizeAvatarKey(referenceId);
  const cacheKey = referenceKey ? cacheKeyFor(referenceType, referenceKey) : null;
  const storeSignature = useWorkOrderListStore(storeSignatureFor(referenceType, referenceKey));
  const [avatar, setAvatar] = useState(() => (cacheKey ? lastAvatarByKey.get(cacheKey) ?? null : null));
  const [version, setVersion] = useState(0);
  const heldPendingRef = useRef(null);

  useEffect(() => {
    if (!referenceKey) return undefined;
    const listener = EventRegister.addEventListener(AVATAR_CHANGED, payload => {
      if (payload?.referenceType === Number(referenceType) && payload?.referenceId === referenceKey) {
        setVersion(v => v + 1);
      }
    });
    return () => EventRegister.removeEventListener(listener);
  }, [referenceType, referenceKey]);

  useEffect(() => {
    let active = true;
    if (!cacheKey) {
      setAvatar(null);
      return undefined;
    }
    setAvatar(lastAvatarByKey.get(cacheKey) ?? null);
    getAvatarRows(referenceType, referenceKey).then(rows => {
      if (!active) return;
      const row =
        rows[0] ??
        findStoreAvatar(useWorkOrderListStore.getState().attachmentsById, referenceType, referenceKey);
      const uri = avatarUri(row);
      const next = uri ? { ...row, uri } : null;
      if (next) {
        lastAvatarByKey.set(cacheKey, next);
      } else {
        lastAvatarByKey.delete(cacheKey);
      }
      if (heldPendingRef.current && !getPendingAvatar(referenceType, referenceKey)) {
        heldPendingRef.current = null;
        setAvatar(next);
        return;
      }
      setAvatar(prev => (prev?.uri === next?.uri ? prev : next));
    });
    return () => {
      active = false;
    };
  }, [cacheKey, referenceType, referenceKey, storeSignature, version]);

  const pending = referenceKey ? getPendingAvatar(referenceType, referenceKey) : null;
  if (pending) {
    heldPendingRef.current = pending;
  }
  const shown = pending || heldPendingRef.current;
  if (shown) {
    return shown.uri ? { uri: shown.uri } : null;
  }
  return avatar;
};
