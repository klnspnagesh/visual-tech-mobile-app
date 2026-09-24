/**
 * One place that answers "are these two entries the same attachment?".
 *
 * The same attachment reaches the app wearing three different shapes:
 *
 *   optimistic placeholder  id: "<client uuid>"   attachment_id: undefined
 *   API upload response     id: 47386             attachment_id: 47386
 *   SQLite row / socket     id: undefined         attachment_id: "47386.0"
 *
 * The API never echoes the client uuid back (confirmed on device: both the upload
 * response and the socket payload carry a null uuid), so a placeholder shares NO
 * key with the server row — nothing can collapse those two. What CAN be collapsed
 * is everything after the upload resolves, when the placeholder has been replaced
 * by the server row and the list holds the same id twice, and the DB-vs-store
 * "47386.0" / 47386 mismatch.
 *
 * This module holds no React or service imports on purpose: stores, components and
 * services all pull from it without creating an import cycle.
 */

/**
 * iOS's SQLite bridge stores an id round-tripped through its local DB as a float,
 * so it reads back as "46260.0" instead of "46260" — every id comparison across
 * the attachment sync path must normalize through this or an Android-formatted id
 * silently fails to match its iOS-formatted counterpart.
 */
export const normalizeAttachmentId = (id) => {
  if (id == null) return null;
  const str = String(id);
  return str.replace(/\.0+$/, '');
};

export const isLocalFilePath = value =>
  typeof value === 'string' &&
  (value.startsWith('file://') || (value.startsWith('/') && !value.startsWith('//')));

/** Fields that can hold either a cached local path or a remote (SAS) URL. */
const ATTACHMENT_PATH_FIELDS = [
  'original_file_path',
  'original_path_url',
  'file_path',
  'thumbnail_url',
  'local_file_path',
];

/**
 * Combine two views of the same attachment.
 *
 * The update wins on freshness (it is what a socket push or a just-finished upload
 * produced), but it is built from the API payload and therefore carries REMOTE
 * urls. The base may be the only thing that knows the file has since been
 * downloaded to this device, so a local path is never overwritten by a remote one.
 */
export const mergeAttachmentPair = (base, update) => {
  if (!base) return update;
  if (!update) return base;

  const merged = { ...base, ...update };
  ATTACHMENT_PATH_FIELDS.forEach(field => {
    if (isLocalFilePath(base[field]) && !isLocalFilePath(update[field])) {
      merged[field] = base[field];
    }
  });
  return merged;
};

/**
 * Collapse entries that are the same attachment, keeping list order.
 *
 * Entries with no id at all (or a client uuid, which is unique per placeholder)
 * are passed through untouched — this only ever merges rows that genuinely share a
 * server id, so it cannot hide a second, distinct attachment.
 *
 * Returns the SAME array reference when nothing changed, so a store write that
 * did not need deduping does not invalidate memoized selectors or re-render lists.
 */
export const dedupeAttachmentList = (list) => {
  if (!Array.isArray(list) || list.length < 2) return list;

  const indexByKey = new Map();
  const out = [];
  let changed = false;

  list.forEach(item => {
    const key = normalizeAttachmentId(item?.attachment_id ?? item?.id);
    if (key == null) {
      out.push(item);
      return;
    }
    if (indexByKey.has(key)) {
      const at = indexByKey.get(key);
      out[at] = mergeAttachmentPair(out[at], item);
      changed = true;
      return;
    }
    indexByKey.set(key, out.length);
    out.push(item);
  });

  return changed ? out : list;
};
