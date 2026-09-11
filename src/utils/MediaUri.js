import { Platform } from 'react-native';
import RNFS from 'react-native-fs';

// iOS hands the app a new Application/<UUID> container on every install/update.
// Documents contents move with it, but absolute paths persisted in SQLite still
// name the old UUID — reading those fails with NSURLErrorNoPermissionsToReadFile
// (-1102). Rewrite the stale container prefix to the current one.
const IOS_CONTAINER_RE = /^\/var\/mobile\/Containers\/Data\/Application\/[^/]+\/Documents/;

const rehomeIosPath = path => {
  if (Platform.OS !== 'ios' || !path) return path;
  const raw = path.startsWith('file://') ? path.slice(7) : path;
  if (!IOS_CONTAINER_RE.test(raw) || raw.startsWith(RNFS.DocumentDirectoryPath)) return path;
  const rehomed = raw.replace(IOS_CONTAINER_RE, RNFS.DocumentDirectoryPath);
  return path.startsWith('file://') ? `file://${rehomed}` : rehomed;
};

// Attachment file names keep the original spaces/commas (see downloadAttachmentToCache),
// and local paths are stored without a scheme. A literal space makes NSURL(string:)
// return nil on iOS, so both local files and remote SAS URLs must be escaped before
// they reach AVFoundation or Image.
export const normalizeMediaUri = uri => {
  if (!uri) return null;
  let out = rehomeIosPath(uri.trim());

  if (out.startsWith('http') || out.startsWith('data:')) return out.replace(/ /g, '%20');

  // A local file URL has an EMPTY authority, so an absolute path keeps its own
  // leading slash: file:// + /var/... = file:///var/... Collapsing to two
  // slashes made AVFoundation read "var" as the host and the file as
  // /mobile/... — it fails with -11800 / -17913 even though the file is there.
  // Normalizing to three slashes also repairs any already-mangled value.
  out = out.replace(/^file:\/+/, 'file:///');
  out = out.replace(/^content:\/+/, 'content://');
  if (out.startsWith('/')) out = `file://${out}`;

  // content:// bodies are opaque provider ids — leave them untouched
  return out.startsWith('content://') ? out : out.replace(/ /g, '%20');
};
