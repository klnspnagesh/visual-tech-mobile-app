import RNFS from 'react-native-fs';
import { completedStatus, notesTagsTypes } from '../utils/constants';
import { getLocalWorkOrderStatus, getStatusData } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { generateUuidGlobal } from './Uuid';
import { storeLocalDeviceAttachments } from './LocalDeviceStorage';
import { uploadMediaToBlob, sanitizeDisplayName } from './AttachmentServices';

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

// Every stage any of the given status settings require, in stage order.
export const getRequiredSignatureStages = (...settingsList) =>
  SIGNATURE_STAGES
    .filter(stage => settingsList.some(settings => settings?.[stage.settingKey]))
    .map(stage => stage.key);

// The first of `stageKeys` the work order has no signature for.
export const getMissingSignatureStage = async (sono, stageKeys) => {
  const woId = toWoId(sono);
  for (const stageKey of stageKeys) {
    if (!(await getLatestWoSignature(woId, stageKey))) return stageKey;
  }
  return null;
};

// The signature a work order still needs before it can move into `targetStatus`.
// Only a completing status (server complete_status, or the built-in completed
// names) is gated. Both statuses' settings apply: the current one is where a
// post-work signature is configured (the stage being finished), the target may
// add its own.
export const getMissingSignatureStageForStatus = async (sono, targetStatus) => {
  const [target, current] = await Promise.all([
    getStatusSignatureRule(targetStatus),
    getLocalWorkOrderStatus(sono).then(getStatusSignatureRule),
  ]);
  if (!target.isCompletion) return null;
  return getMissingSignatureStage(sono, getRequiredSignatureStages(current.settings, target.settings));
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
  console.log('[SIGDBG] read', { woId, status, latest: SIGNATURE_STAGES.map((stage, i) => ({ stage: stage.key, id: latest[i]?.attachment_id ?? latest[i]?.id, file_name: latest[i]?.file_name, created: latest[i]?.created_date, signer: getSignatureSignerName(latest[i]) })) });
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
  const previousIsRealServerId = /^\d+$/.test(String(latestPreviousAttachment?.attachment_id ?? ''));
  const previousServerId = previousIsRealServerId ? latestPreviousAttachment.attachment_id : null;
  console.log('[SIGDBG] save', { woId, stageKey, signedByName, filename, previousServerId, previous: (previousAttachments || []).map(a => ({ id: a.attachment_id ?? a.id, file_name: a.file_name, created: a.created_date })) });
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
