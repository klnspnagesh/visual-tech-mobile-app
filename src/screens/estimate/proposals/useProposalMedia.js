import {useCallback, useEffect, useRef, useState} from 'react';
import {getProposalMediaAsync} from '../../../services/ProposalService';
import {getAttachmentSasUrlByPathUrl} from '../../../services/AttachmentServices';
import {getFileCategory} from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {PICK_MEDIA} from '../../../utils/constants';

/**
 * Media of one saved proposal: attachments linked with reference_type 111
 * (proposal) and reference_id = proposal_id. Uploading is done by
 * ProposalMediaPicker (the shared AttachPickerModal / CameraModal flow).
 *   media:          attachment objects in the shape the shared attachment
 *                   helpers read (resolveImageSource, openPdfAttachment,
 *                   WoListImageScreen): { id, attachment_id, attachment_name,
 *                   file_name, file_type, path_url, thumbnail_url, original_file_path }
 *   appendUploaded: adds the result of uploadMediaToBlob / uploadVideoToBlob
 * A section not saved yet (no proposalId) has no media.
 */

// Image needs file:// on a bare local path.
const toLocalUri = uri => (uri && uri.startsWith('/') ? `file://${uri}` : uri);

const toMediaItem = (attachment, {thumbnailUri, fileUri}) => {
  const fileName = attachment.file_name ?? attachment.filename ?? attachment.attachment_name;
  return {
    id: attachment.attachment_id ?? attachment.uuid_uuid,
    attachment_id: attachment.attachment_id,
    attachment_name: fileName,
    file_name: fileName,
    filename: fileName,
    file_type: attachment.file_type,
    path_url: attachment.path_url,
    thumbnail_url: thumbnailUri ?? null,
    original_file_path: fileUri ?? null,
  };
};

const isImageType = fileType => getFileCategory(fileType) === PICK_MEDIA.IMAGE;

const useProposalMedia = proposalId => {
  const [media, setMedia] = useState([]);
  // Drops a load that finishes after the user switched to another section.
  const loadIdRef = useRef(0);

  useEffect(() => {
    const loadId = ++loadIdRef.current;
    setMedia([]);
    if (proposalId == null) {
      return;
    }
    (async () => {
      const attachments = await getProposalMediaAsync(proposalId);
      const items = await Promise.all(
        attachments.map(async attachment => {
          const fileUri = await getAttachmentSasUrlByPathUrl(attachment.path_url, attachment.attachment_id);
          // Only images show their own picture; other types get their file icon.
          const thumbnailUri =
            isImageType(attachment.file_type) && attachment.thumbnail_url
              ? await getAttachmentSasUrlByPathUrl(attachment.thumbnail_url, attachment.attachment_id)
              : null;
          return toMediaItem(attachment, {
            thumbnailUri: thumbnailUri || (isImageType(attachment.file_type) ? fileUri : null),
            fileUri,
          });
        }),
      );
      if (loadId === loadIdRef.current) {
        setMedia(items);
      }
    })();
  }, [proposalId]);

  const appendUploaded = useCallback(result => {
    if (!result?.attachmentRecord) {
      return;
    }
    const {attachmentRecord, localPath, sasUrl} = result;
    const fileUri = localPath || sasUrl;
    setMedia(current => [
      ...current,
      toMediaItem(attachmentRecord, {
        thumbnailUri: isImageType(attachmentRecord.file_type) ? toLocalUri(fileUri) : null,
        fileUri,
      }),
    ]);
  }, []);

  return {media, appendUploaded};
};

export default useProposalMedia;
