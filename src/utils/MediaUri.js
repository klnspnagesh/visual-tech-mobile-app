import { Platform } from 'react-native';
import RNFS from 'react-native-fs';

// iOS hands the app a new Application/<UUID> container on every install/update.
// Documents contents move with it, but absolute paths persisted in SQLite still
// name the old UUID — reading those fails with NSURLErrorNoPermissionsToReadFile
// (-1102). Rewrite the stale container prefix to the current one.
const IOS_CONTAINER_RE = /^\/var\/mobile\/Containers\/Data\/Application\/[^/]+\/Documents/;

export const rehomeIosPath = path => {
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

// Image MIME type from a base64 payload's leading bytes, or null if unknown.
// The company logo is always saved as CompanyLogo.jpg whatever its real format
// (the API often sends an SVG), so a type guessed from the file extension
// mislabels it and a WebView then refuses to decode the data URL.
const BASE64_IMAGE_SIGNATURES = [
  ['iVBORw0KGgo', 'image/png'],
  ['/9j/', 'image/jpeg'],
  ['R0lGOD', 'image/gif'],
  ['UklGR', 'image/webp'],
  ['Qk', 'image/bmp'],
  ['PHN2Zy', 'image/svg+xml'], // "<svg"
  ['PD94bW', 'image/svg+xml'], // "<?xml"
  ['77u/PHN2Zy', 'image/svg+xml'], // BOM + "<svg"
  ['77u/PD94bW', 'image/svg+xml'], // BOM + "<?xml"
];

// An SVG can open with whitespace, a comment (e.g. "<!-- Generator: Adobe
// Illustrator -->") or a DOCTYPE before <svg>, none of which the signatures
// above catch; decode the first few hundred bytes and accept <svg only when
// nothing but those (plus a BOM and an <?xml ?> declaration) comes before it,
// so an HTML page with an inline <svg> isn't taken for one. Each part can
// match only one way (a comment can't run past its first "-->", a DOCTYPE's
// [ ] past its first "]"): with overlapping parts, a run of comments and no
// <svg> backtracks exponentially and freezes the JS thread.
const SVG_SNIFF_BASE64_CHARS = 1024; // multiple of 4, ~768 bytes
const SVG_PROLOG_RE =
  /^(?:\xEF\xBB\xBF)?\s*(?:(?:<\?xml[^>]*\?>|<!--(?:[^-]|-(?!->))*-->|<!DOCTYPE[^>[]*(?:\[[^\]]*\]\s*)?>)\s*)*<svg[\s>/]/i;
const looksLikeSvg = base64 => {
  if (typeof global.atob !== 'function') return false;
  try {
    // Slice before stripping whitespace: callers pass whole attachments.
    const head = base64
      .slice(0, SVG_SNIFF_BASE64_CHARS * 2)
      .replace(/\s/g, '')
      .slice(0, SVG_SNIFF_BASE64_CHARS);
    return SVG_PROLOG_RE.test(global.atob(head.slice(0, head.length - (head.length % 4))));
  } catch {
    return false;
  }
};

export const sniffImageMime = base64 => {
  if (typeof base64 !== 'string') return null;
  const head = base64.slice(0, 16).trimStart();
  const match = BASE64_IMAGE_SIGNATURES.find(([prefix]) => head.startsWith(prefix));
  if (match) return match[1];
  return looksLikeSvg(base64) ? 'image/svg+xml' : null;
};
