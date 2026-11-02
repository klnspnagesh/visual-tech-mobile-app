// Thumbnail readers: real previews for attachments that have no image
// thumbnail. Each reader says which attachments it can read and returns a
// preview ({ kind, ... }) that ThumbnailPreview knows how to draw. Add a
// reader here to give another file type a preview; anything no reader handles
// keeps its static file icon.
//
// Previews are cached by attachment, so a list re-rendering or scrolling does
// not read the same file again.

import { useEffect, useState } from 'react';
import useIsConnected from '../../atoms/useIsConnected';
import { canReadText, readTextPreview } from './TextThumbnailReader';

const READERS = [{ canRead: canReadText, read: readTextPreview }];

const MAX_CACHED = 300;
const cache = new Map(); // key -> preview | null
const inFlight = new Map(); // key -> Promise

const cacheKey = item => {
  const id = item?.attachment_id || item?.id;
  if (!id) return null;
  // A replaced file keeps its id but gets a new path; include it so the
  // preview follows the file.
  return `${id}|${item?.path_url || item?.file_path || ''}`;
};

const remember = (key, preview) => {
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value);
  cache.set(key, preview);
};

export const findThumbnailReader = (item, fileType) =>
  READERS.find(reader => reader.canRead(item, fileType)) || null;

const loadPreview = (key, reader, item) => {
  if (!inFlight.has(key)) {
    inFlight.set(
      key,
      reader
        .read(item)
        .then(preview => {
          remember(key, preview);
          return preview;
        })
        .catch(() => null)
        .finally(() => inFlight.delete(key)),
    );
  }
  return inFlight.get(key);
};

// The preview for an attachment, or null while it loads, when no reader
// handles it, or when it cannot be read.
export const useThumbnailPreview = (item, fileType) => {
  const reader = findThumbnailReader(item, fileType);
  const key = reader ? cacheKey(item) : null;
  const [preview, setPreview] = useState(() => (key ? cache.get(key) ?? null : null));
  const isConnected = useIsConnected();

  useEffect(() => {
    if (!reader || !key) {
      setPreview(null);
      return undefined;
    }
    if (cache.has(key)) {
      setPreview(cache.get(key));
      return undefined;
    }
    let active = true;
    loadPreview(key, reader, item).then(p => {
      if (active) setPreview(p);
    });
    return () => {
      active = false;
    };
    // `item` is read only on a cache miss; the key identifies the file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reader, key, isConnected]);

  return preview;
};

export { default as ThumbnailPreview, FileBadge } from './ThumbnailPreview';
export { iconBadgeFor } from './textPreview';
