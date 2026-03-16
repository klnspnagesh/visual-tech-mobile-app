
import { getFileCategory } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { DOCUMENT_TYPES, PDF_TYPES, PICK_MEDIA, SIGNATURE, SMALLAUDIO, SMALLIMAGE, SMALLVIDEO, TEXT_TYPES, XML_TYPES } from "../../utils/constants";

export const getThumbnailSource = (item, fileType) => {
  if (fileType !== PICK_MEDIA.PDF){
    if (item?.thumbnail) {
      if (item.thumbnail.startsWith("data:")) {
        return { uri: item?.thumbnail };
      }
      return {
        uri: `data:${item?.file_type};base64,${item?.thumbnail}`,
      };
    }
    return { uri: `file://${item?.file_path ? item?.file_path : item?.path_url}` };
  }
};

export const fileTypeMapping = {
    [PICK_MEDIA.IMAGE]: null,
    [PICK_MEDIA.SIGNATURE]: null,
    [PICK_MEDIA.ONLYPNG]: null,
    [PICK_MEDIA.PDF]: require('../../assets/Images/pdfimg.jpg'),
    [PICK_MEDIA.MSWORD]: require('../../assets/Images/word.png'),
    [PICK_MEDIA.EXCEL]: require('../../assets/Images/excel.png'),
    [PICK_MEDIA.VIDEO]: require('../../assets/Images/videoimage.png'),
    [PICK_MEDIA.AUDIO]: require('../../assets/Images/audio.png'),
    [PICK_MEDIA.TEXT]: require('../../assets/Images/Notes.png'),
    [PICK_MEDIA.OCTETSTREAM]: require('../../assets/Images/Notes.png'),
    [PICK_MEDIA.XMLFILES]: require('../../assets/Images/Notes.png'),
     default: require('../../assets/Images/Notes.png'),
};

export const filterAttachmentsByType = (attachments, type) => {
  if (!attachments?.length) return [];

  return attachments.filter(att => {
    const cat = getFileCategory(att?.file_type)?.toLowerCase();

    if (type === "media") {
      return (
        cat?.includes(SMALLIMAGE) ||
        cat?.includes(SMALLVIDEO) ||
        cat?.includes(SMALLAUDIO) ||
        cat?.includes(SIGNATURE)
      );
    }

    if (type === "document") {
      return (
        DOCUMENT_TYPES?.includes(cat) ||
        XML_TYPES?.includes(cat) ||
        TEXT_TYPES?.includes(cat) ||
        PDF_TYPES?.includes(cat)
      );
    }

    return false;
  });
};


export const  resolveImageSource = (item, fileType) => {
  if (item?.file_type === PICK_MEDIA.OCTETSTREAM) {
    return fileTypeMapping[item?.file_type];
  }

  if (fileType?.includes(PICK_MEDIA.IMAGE)) {
    const thumbnailContent = item?.thumbnail?.includes('base64')
      ? item?.thumbnail
      : `data:${item?.file_type};base64,${item?.thumbnail}`;

    return item?.thumbnail
      ? { uri: thumbnailContent }
      : { uri: `file://${item?.file_path ? item?.file_path : item?.path_url}` };
  }

    return fileTypeMapping[fileType] || fileTypeMapping.default;
}





