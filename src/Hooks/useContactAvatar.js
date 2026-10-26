import { notesTagsTypes } from '../utils/constants';
import { useAttachmentAvatar } from './useAttachmentAvatar';

export const useContactAvatar = contactId => useAttachmentAvatar(notesTagsTypes.contact, contactId);
