import RNFS from 'react-native-fs';
import NetInfo from '@react-native-community/netinfo';
import { completedStatus, notesTagsTypes } from '../utils/constants';
import { getLocalWorkOrderStatus, getStatusData } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { generateUuidGlobal } from './Uuid';
import { storeLocalDeviceAttachments } from './LocalDeviceStorage';
import {
  uploadMediaToBlob,
  sanitizeDisplayName,
  getWoAttachmentsWithLinks,
  insertAttachmentLinks,
  originalWoDownLoadAttachments,
} from './AttachmentServices';

// Emitted when a work order's signature rows change outside the signature flow
// (socket sync, background download, the open WO's socket handler).
export const WO_SIGNATURE_UPDATED = 'WO_SIGNATURE_UPDATED';

// Every work-order signature stage, in the order they are required. A status's
// signature_settings (synced from the server) switch each one on through its
// settingKey; everything else that differs per stage lives here.
export const SIGNATURE_STAGES = [
  {
    key: 'pre',
    settingKey: 'pre_signature_required',
    referenceType: notesTagsTypes.work_order_pre_signature,
    label: 'Pre-work Signature',
    noticeLabel: 'pre-work',
    fileSuffix: 1,
  },
  {
    key: 'post',
    settingKey: 'post_signature_required',
    referenceType: notesTagsTypes.work_order_post_signature,
    label: 'Post work Signature',
    noticeLabel: 'post-work',
    fileSuffix: 2,
  },
];

const STAGES_BY_KEY = Object.fromEntries(SIGNATURE_STAGES.map(stage => [stage.key, stage]));

export const SIGNATURE_REFERENCE_TYPES = SIGNATURE_STAGES.map(stage => stage.referenceType);

export const getSignatureStage = key => STAGES_BY_KEY[key] || null;

export const getSignatureSignerName = attachment =>
  String(attachment?.file_name || '')
    .replace(/\.[A-Za-z0-9]{1,6}$/, '')
    .replace(/_(\d{8}T\d{9}|\d+)$/, '')
    .trim();

export const toWoId = sono => {
  const woId = MathTruncStringHandler(sono);
  return woId ? String(woId) : null;
};

const parseSignatureSettings = raw => {
  if (!raw) return null;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (e) {
    return null;
  }
};

// One status-table read gives both the signature settings and whether the
// status counts as completed.
export const getStatusSignatureRule = async statusName => {
  const statusRow = await getStatusData(statusName);
  return {
    settings: parseSignatureSettings(statusRow?.signature_settings),
    isCompletion: Number(statusRow?.complete_status) === 1 || completedStatus.includes(statusName),
  };
};

export const isStageRequired = (settings, stageKey) =>
  !!settings?.[getSignatureStage(stageKey)?.settingKey];

// The stage a status gates on: the first one its settings require.
export const getRequiredSignatureStage = settings =>
  SIGNATURE_STAGES.find(stage => settings?.[stage.settingKey])?.key || null;

export const getLatestWoSignature = async (woId, stageKey) => {
  const attachments = await getAttachmentsByReferenceIdAndType(woId, getSignatureStage(stageKey).referenceType);
  return [...(attachments || [])].sort(
    (a, b) => new Date(b.created_date) - new Date(a.created_date)
  )[0] || null;
};

// Pulls one stage's signature for a work order from the server into SQLite.
// Logout clears the local DB and the login sync doesn't bring signatures back,
// so without this a signed work order looks unsigned until a pull-to-refresh.
// Returns true when the server had one. Returns null (not checked) when offline.
// isCurrent: false once the session that asked has logged out — nothing is saved then.
export const fetchWoSignatureFromServer = async (woId, stageKey, { isCurrent } = {}) => {
  const stage = getSignatureStage(stageKey);
  if (!woId || !stage) return false;
  const netState = await NetInfo.fetch().catch(() => null);
  if (!netState?.isConnected) return null;

  const result = await getWoAttachmentsWithLinks(woId, stage.referenceType);
  const resultArr = Array.isArray(result) ? result : [];
  const attachments = (resultArr.find(t => t?.tableName === 'attachment')?.objects ?? [])
    .map(attachment => ({ ...attachment, work_order_id: woId }));
  const links = resultArr.find(t => t?.tableName === 'attachment_link')?.objects ?? [];
  if (!attachments.length) return false;
  if (isCurrent && !isCurrent()) return false;

  await insertAttachmentLinks(links);
  await originalWoDownLoadAttachments(attachments);
  return true;
};

// Every stage any of the given status settings require, in stage order.
export const getRequiredSignatureStages = (...settingsList) =>
  SIGNATURE_STAGES
    .filter(stage => settingsList.some(settings => settings?.[stage.settingKey]))
    .map(stage => stage.key);

// The stages the work order's current local status requires (for the login prefetch).
export const getWoRequiredSignatureStages = async sono => {
  const status = await getLocalWorkOrderStatus(sono);
  if (!status) return [];
  const { settings } = await getStatusSignatureRule(status);
  return getRequiredSignatureStages(settings);
};

// The first of `stageKeys` the work order has no signature for.
export const getMissingSignatureStage = async (sono, stageKeys) => {
  const woId = toWoId(sono);
  for (const stageKey of stageKeys) {
    if (!(await getLatestWoSignature(woId, stageKey))) return stageKey;
  }
  return null;
};

// The signature a work order still needs before it can move into `targetStatus`.

// const [target, current] = await Promise.all([
//   getStatusSignatureRule(targetStatus),
//   getLocalWorkOrderStatus(sono).then(getStatusSignatureRule),
// ]);
// if (!target.isCompletion) return null;
// return getMissingSignatureStage(sono, getRequiredSignatureStages(current.settings, target.settings));
export const getMissingSignatureStageForStatus = async (sono, targetStatus) => {
  const target = await getStatusSignatureRule(targetStatus);
  if (!isStageRequired(target.settings, 'post')) return null;
  return getMissingSignatureStage(sono, ['post']);
};

// Image sources for a signature thumbnail, best first. original_file_path holds
// the full signature; thumbnail_url is a separately-generated crop, so last.
const buildSignatureImageUris = async attachment => {
  const candidates = [
    attachment?.original_file_path,
    attachment?.file_path,
    attachment?.local_file_path,
    attachment?.thumbnail_url,
  ]
    .filter(Boolean)
    // Local paths come back bare (e.g. "/data/user/0/..."); Android's Image
    // loader needs an explicit scheme or it silently renders nothing.
    .map(rawUri => (/^(https?:|file:|content:|data:)/.test(rawUri) ? rawUri : `file://${rawUri}`))
    .filter((uri, index, list) => list.indexOf(uri) === index);
  // A re-sign overwrites the same file, so version local uris by mtime to beat the Image cache.
  return Promise.all(candidates.map(async uri => {
    if (!uri.startsWith('file://')) return uri;
    const stat = await RNFS.stat(uri.slice(7).split('?')[0]).catch(() => null);
    return stat?.mtime ? `${uri}?v=${new Date(stat.mtime).getTime()}` : uri;
  }));
};

// Everything the Details page and the gate need about one work order's
// signatures under its current status.
// A working status gates on its first required stage. A completing status
// (reached by a refresh/socket from the ERP or the web, not only through the
// gate) needs every stage it or the status before it (previousSettings, when
// seen this session) requires; requiredStage is then the first one unsigned.
export const readWoSignatures = async (woId, status, previousSettings = null) => {
  const [rule, ...latest] = await Promise.all([
    getStatusSignatureRule(status),
    ...SIGNATURE_STAGES.map(stage => getLatestWoSignature(woId, stage.key)),
  ]);
  const signatures = {};
  await Promise.all(SIGNATURE_STAGES.map(async (stage, i) => {
    const attachment = latest[i];
    signatures[stage.key] = attachment
      ? { attachment, uris: await buildSignatureImageUris(attachment) }
      : null;
  }));

  const requiredStages = rule.isCompletion
    ? getRequiredSignatureStages(rule.settings, previousSettings)
    : getRequiredSignatureStages(rule.settings);
  const requiredStage = rule.isCompletion
    ? requiredStages.find(stageKey => !signatures[stageKey]) || requiredStages[0] || null
    : getRequiredSignatureStage(rule.settings);
  return {
    settings: rule.settings,
    isCompletion: rule.isCompletion,
    requiredStages,
    requiredStage,
    signatures,
  };
};

// Whether the pad may capture `stageKey` now: the current status requires it
// (re-signing included), or the work order reached a completing status without it.
export const canSignStage = (entry, stageKey, isWoCompleted) =>
  (!isWoCompleted && isStageRequired(entry?.settings, stageKey)) ||
  (!!entry?.isCompletion && !!entry?.requiredStages?.includes(stageKey) && !entry?.signatures?.[stageKey]);

// The pad only accepts a data: URL, so a locally cached file or remote blob URL
// both need converting (mirrors ViewFormButtonComponent's resolveSignatureDataUrl).
const readLocalFileAsDataUrl = async rawPath => {
  try {
    const cleanPath = rawPath.split('?')[0].replace('file://', '');
    const base64 = await RNFS.readFile(cleanPath, 'base64');
    return `data:image/png;base64,${base64}`;
  } catch (e) {
    return null;
  }
};

const fetchRemoteAsDataUrl = async url => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
};

export const resolveSignatureDataUrl = async attachment => {
  if (!attachment) return null;

  const candidates = [
    attachment.local_file_path,
    attachment.original_file_path,
    attachment.original_path_url,
    attachment.file_path,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const isRemote = candidate.startsWith('http://') || candidate.startsWith('https://');
    const result = isRemote
      ? await fetchRemoteAsDataUrl(candidate.replace(/ /g, '%20'))
      : await readLocalFileAsDataUrl(candidate);
    if (result) return result;
  }

  return null;
};

export const saveWoSignature = async ({ sono, stageKey, signatureData, signedByName }) => {
  const woId = toWoId(sono);
  const stage = getSignatureStage(stageKey);
  const referenceType = stage.referenceType;

  // Snapshot whatever is already cached for this stage BEFORE uploading the
  // new one — each save inserts its own attachment row, but the OLD local cache
  // file would otherwise be left on device storage after every edit.
  const previousAttachments = await getAttachmentsByReferenceIdAndType(woId, referenceType).catch(() => []);
  const latestPreviousAttachment = [...(previousAttachments || [])].sort(
    (a, b) => new Date(b.created_date) - new Date(a.created_date)
  )[0];

  const uuidNo = await generateUuidGlobal();
  const fileBase = sanitizeDisplayName(signedByName) || String(woId);
  const filename = `${fileBase}_${stage.fileSuffix}.png`;

  const localPath = await storeLocalDeviceAttachments(
    'original_' + filename,
    signatureData.split(',')[1],
  );

  // On an edit, pass the previous signature's real attachment_id so the backend
  // updates that record in place. Only a REAL numeric server id is safe to send —
  // an unsynced offline record's id is a temporary uuid the server doesn't know.
  const previousAttachmentId = MathTruncStringHandler(latestPreviousAttachment?.attachment_id);
  const previousIsRealServerId = /^\d+$/.test(String(previousAttachmentId ?? ''));
  const previousServerId = previousIsRealServerId ? previousAttachmentId : null;
  await uploadMediaToBlob(localPath, {
    reference_id: woId,
    reference_type: referenceType,
    work_order_id: woId,
    uuid_uuid: uuidNo,
    file_type: 'Signature',
    file_name: filename,
    ...(previousServerId ? { attachment_id: previousServerId } : {}),
    existing_attachment_id: previousServerId,
  });

  if (previousAttachments?.length) {
    const toFsPath = p => (p && !p.startsWith('http') ? (p.startsWith('file://') ? p.slice(7) : p).split('?')[0] : null);
    const currentAttachments = await getAttachmentsByReferenceIdAndType(woId, referenceType).catch(() => []);
    const keepPaths = new Set(
      [localPath, ...(currentAttachments || []).flatMap(row => [row.original_path_url, row.thumbnail_url])]
        .map(toFsPath)
        .filter(Boolean),
    );
    await Promise.all(previousAttachments.map(async old => {
      await Promise.all([old.original_path_url, old.thumbnail_url].map(async p => {
        const cleanPath = toFsPath(p);
        if (!cleanPath || keepPaths.has(cleanPath)) return;
        await RNFS.unlink(cleanPath).catch(() => {});
      }));
    }));
  }
};
