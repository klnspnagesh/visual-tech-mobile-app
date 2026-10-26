import { useEffect, useState } from 'react';
import { EventRegister } from 'react-native-event-listeners';
import { notesTagsTypes } from '../utils/constants';
import { normalizeAvatarKey } from '../services/AvatarAttachmentService';
import {
  getTechnicianIdByCode,
  TECHNICIANS_SYNCED,
} from '../sqlDatabase/LocalDbComponents/DbAllTechnicians';
import { useAttachmentAvatar } from './useAttachmentAvatar';

const technicianIdCache = new Map();

export const useTechnicianAvatar = ({ technicianId, technicianCode } = {}) => {
  const directId = normalizeAvatarKey(technicianId);
  const code = directId ? null : technicianCode || null;
  const [resolvedId, setResolvedId] = useState(() => (code ? technicianIdCache.get(code) ?? null : null));

  useEffect(() => {
    if (!code) {
      setResolvedId(null);
      return undefined;
    }
    let active = true;
    const resolve = () =>
      getTechnicianIdByCode(code).then(id => {
        const key = normalizeAvatarKey(id);
        if (key) technicianIdCache.set(code, key);
        if (active) setResolvedId(key);
      });
    if (technicianIdCache.has(code)) {
      setResolvedId(technicianIdCache.get(code));
    } else {
      resolve();
    }
    const listener = EventRegister.addEventListener(TECHNICIANS_SYNCED, resolve);
    return () => {
      active = false;
      EventRegister.removeEventListener(listener);
    };
  }, [code]);

  return useAttachmentAvatar(notesTagsTypes.technician, directId ?? resolvedId);
};
