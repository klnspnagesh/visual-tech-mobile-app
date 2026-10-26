import React, {useCallback} from 'react';
import {Image, Pressable, ScrollView, StyleSheet} from 'react-native';
import FileViewer from 'react-native-file-viewer';
import {formColors} from '../../../../components/form';
import {
  getFilePreviewErrorMessage,
  openFilePreview,
  openPdfAttachment,
  resolveImageSource,
} from '../../../../components/molecules/AttachmentUtils';
import {
  getFileCategory,
  isDoc,
  isInAppPreviewFile,
  isPdf,
  isText,
} from '../../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {showGlobalToast} from '../../../../utils/GlobalToast';
import Strings from '../../../../utils/Strings';
import {PICK_MEDIA} from '../../../../utils/constants';
import {theme} from '../../../../theme';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';

const THUMBNAIL_SIZE = 48;

/**
 * Figma "Edit Proposals": the section's media as a row of thumbnails under its
 * line items, with the shared attachment helpers: resolveImageSource for the
 * picture / file icon (PDF, Word, Excel, video, audio...), and the Media
 * Center's opening rules - PDF viewer, in-app preview, FileViewer, or the
 * WoListImageScreen gallery for images and videos.
 * media: attachment objects from useProposalMedia
 */
const ProposalMediaStrip = ({media = [], navigation}) => {
  const openMedia = useCallback(
    (item, index) => {
      const fileName = item?.attachment_name ?? item?.file_name;
      if (isInAppPreviewFile(item?.file_type, fileName)) {
        openFilePreview(navigation, item, reason => showGlobalToast(getFilePreviewErrorMessage(reason)));
      } else if (isPdf(item?.file_type)) {
        openPdfAttachment(navigation, item);
      } else if (isText(item?.file_type) || isDoc(item?.file_type)) {
        FileViewer.open(item?.original_file_path).catch(() =>
          showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG),
        );
      } else {
        navigation.navigate('WoListImageScreen', {
          activeObject: item,
          workOrderAttachments: media,
          Index: index,
          handleImageIndex: () => {},
          deleteAttachment: () => {},
          TotalAttachmentsFilter: () => {},
          screenName: 'FileRoom',
          specificStepItem: null,
        });
      }
    },
    [navigation, media],
  );

  if (media.length === 0) {
    return null;
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      testID={estimate_edit_sections_test_ids.media_strip}>
      {media.map((item, index) => {
        const fileType = getFileCategory(item?.file_type);
        const isPicture = fileType === PICK_MEDIA.IMAGE;
        return (
          <Pressable
            key={item.id ?? index}
            style={styles.tile}
            testID={estimate_edit_sections_test_ids.media_item(item.id ?? index)}
            accessible={true}
            accessibilityLabel={estimate_edit_sections_test_ids.media_item(item.id ?? index)}
            accessibilityRole="imagebutton"
            onPress={() => openMedia(item, index)}>
            <Image
              source={resolveImageSource(item, fileType)}
              style={isPicture ? styles.image : styles.icon}
              resizeMode={isPicture ? 'cover' : 'contain'}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

export default React.memo(ProposalMediaStrip);

const styles = StyleSheet.create({
  row: {
    gap: scale(theme.spacing.xxs),
    paddingVertical: scale(theme.spacing.xxs),
  },
  tile: {
    width: scale(THUMBNAIL_SIZE),
    height: scale(THUMBNAIL_SIZE),
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.sm),
    backgroundColor: '#D9D9D9',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  icon: {
    width: '70%',
    height: '70%',
  },
});
