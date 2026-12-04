import { useEffect, useRef, useState } from 'react';
import { EventRegister } from 'react-native-event-listeners';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import { avatarUri } from '../services/AvatarAttachmentService';
import { getLocalUserAttachmentAsync, getUserSetupAsync, USER_IMAGE_PREFIX } from '../services/UserService';

// The profile screen emits this with the image it shows after each load or save.
export const USER_IMAGE_CHANGED = 'USER_IMAGE_CHANGED';

// Server SAS url / local file / data: URL as-is; anything else is the older base64 value.
const toUri = value => {
  if (!value) return null;
  const text = String(value);
  if (/^(https?:|file:|content:|data:)/.test(text)) return text;
  return text.includes('base64') ? text : `data:image/jpg;base64,${text}`;
};

// user/setup/fetch's user_image - same pick order as the profile Details tab.
const serverImageUri = attachment => {
  if (typeof attachment === 'string') return attachment;
  if (!attachment || attachment.active === false) return null;
  return attachment.attachmentsas || attachment.thumbnail_url || attachment.path_url || null;
};

const userKeyOf = state => `${state?.[Strings.SPONSOR] ?? ''}|${state?.[Strings.USER_ID] ?? ''}`;

// Each fetch signs the same blob with a new SAS query; the file itself only
// changes on a new save (the file name carries a timestamp).
const withoutQuery = uri => (uri ? String(uri).split('?')[0] : uri);
const sameImage = (a, b) => a === b || (!!a && !!b && withoutQuery(a) === withoutQuery(b));

// Looked up once per user per session; the profile screen keeps it current after that.
let cached = { key: null, uri: null };
let inFlight = null;

// A pending offline save, then the server's image, then the last synced local copy.
// final: false when the server couldn't be reached, so a later mount asks again.
const loadUserImage = async () => {
  const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
  if (!userId) return { uri: null, final: false };
  const localRow = await getLocalUserAttachmentAsync(userId, USER_IMAGE_PREFIX);
  if (localRow?.local_file_path) return { uri: avatarUri(localRow), final: true };
  let reached = true;
  const record = await getUserSetupAsync().catch(() => {
    reached = false;
    return null;
  });
  return { uri: toUri(serverImageUri(record?.user_image)) || avatarUri(localRow), final: reached };
};

// The logged-in user's profile photo (Profile > Details), or null.
// enabled: false skips the listener and the lookup (null) - for list rows that are only
// sometimes the logged-in user, so the other rows never ask the server for it.
export const useUserProfileImage = (enabled = true) => {
  const key = useLoginDetailsStore(userKeyOf);
  const [uri, setUri] = useState(() => (enabled && cached.key === key ? cached.uri : null));
  // This caller's photo, for the listener: an updater returning the same value still re-renders once.
  const uriRef = useRef(uri);
  uriRef.current = uri;

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    const listener = EventRegister.addEventListener(USER_IMAGE_CHANGED, value => {
      const next = toUri(value);
      const currentKey = userKeyOf(useLoginDetailsStore.getState());
      // Same file, new signature: keep the loaded URL so the photo doesn't reload.
      // OLD: returned here when the cache already matched - but every mounted caller
      // has a listener and the first one updates the cache, so the rest returned
      // early and kept the old photo. Each now compares against its own state.
      // if (cached.key === key && sameImage(cached.uri, next)) return;
      // cached = { key: userKeyOf(useLoginDetailsStore.getState()), uri: next };
      // if (active) setUri(next);
      if (!(cached.key === currentKey && sameImage(cached.uri, next))) {
        cached = { key: currentKey, uri: next };
      }
      if (active && !sameImage(uriRef.current, cached.uri)) setUri(cached.uri);
    });
    if (cached.key === key) {
      setUri(cached.uri);
    } else {
      setUri(null);
      if (inFlight?.key !== key) {
        const promise = loadUserImage()
          .catch(() => ({ uri: null, final: false }))
          .then(result => {
            if (inFlight?.promise === promise) inFlight = null;
            // A save from the profile screen while this was loading wins.
            if (cached.key === key) return cached.uri;
            if (result.final) cached = { key, uri: result.uri };
            return result.uri;
          });
        inFlight = { key, promise };
      }
      inFlight.promise.then(value => {
        if (active && userKeyOf(useLoginDetailsStore.getState()) === key) {
          setUri(cached.key === key ? cached.uri : value);
        }
      });
    }
    return () => {
      active = false;
      EventRegister.removeEventListener(listener);
    };
  }, [key, enabled]);

  return enabled ? uri : null;
};
