import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useFontSize } from '../../../../components/FontSizeContext';
import {theme} from '../../../../theme';
import { scaleIconBox } from '../../../../utils/Values';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { useNavigation } from '@react-navigation/native';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import { getFileCategory, isAudio, isImage, isPdf, isVideo, isViewableDocument } from '../../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Strings from '../../../../utils/Strings';
import { getFilePreviewErrorMessage, openDocumentAttachment, resolveImageSource } from '../../../../components/molecules/AttachmentUtils';
import { showGlobalToast } from '../../../../utils/GlobalToast';
import AttachmentThumbnail from '../../../../components/molecules/AttachmentThumbnail';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { PDFCOMVIEW } from '../../../../utils/constants';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';

const StepInstruction = ({ item }) => {
  const { fontSize } = useFontSize();
  const navigation = useNavigation();
  const showInstructions = useWorkflowUIStore(state => state.showInstructions);

  const hasText = !!item?.step_instructions;
  const instructionAttachments = item?.step_instruction_list ?? [];
  const hasAttachments = instructionAttachments.length > 0;

  if ((!hasText && !hasAttachments) || !showInstructions) return null;

  const showPdfFun = (att) => {
    if (att?.file_type?.includes('application/pdf')) {
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: att.attachment_name || att.file_name || '',
          filePath: att.original_file_path,
          workorder: 0,
          action: 'view',
        },
      });
    }
  };

  const navigateToAttachment = (att, index) => {
    if (isPdf(att?.file_type)) {
      showPdfFun(att);
      return;
    }
    if (isViewableDocument(att?.file_type)) {
      openDocumentAttachment(att, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
      return;
    }
    if (!isImage(att?.file_type) && !isVideo(att?.file_type) && !isAudio(att?.file_type)) {
      showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
      return;
    }
    navigation.navigate('WoListImageScreen', {
      activeObject: att,
      workOrderAttachments: instructionAttachments,
      Index: index,
      handleImageIndex: null,
      deleteAttachment: null,
      screenName: 'StepInstruction',
      FromLibrary: true,
    });
  };

  return (
    <View>
      {hasText && (
        <>
          <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
            Instructions:
          </Text>
          <Text style={WorkflowLatestStyles.descTxt(fontSize)}>
            {item.step_instructions}
          </Text>
        </>
      )}
      {hasAttachments && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: 6 }}>
          {instructionAttachments.map((att, index) => {
            const fileType = getFileCategory(att?.file_type);
            if (!resolveImageSource(att, fileType)) return null;
            return (
              <Pressable
                key={att.attachment_id ?? index}
                testID={workflows_test_ids.workflow_step_instruction_attachment(item?.workorder_step_id, att.attachment_id ?? index)}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_step_instruction_attachment(item?.workorder_step_id, att.attachment_id ?? index)}
                onPress={() => navigateToAttachment(att, index)}>
                <AttachmentThumbnail
                  item={att}
                  fileType={fileType}
                  style={{
                    height: scaleIconBox(theme.iconSize.px44),
                    width: scaleIconBox(theme.iconSize.px44),
                    margin: 2,
                    borderRadius: 3,
                  }}
                  resizeMode="cover"
                  shadowStyle={{
                    backgroundColor: '#fff',
                    borderRadius: 3,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.35,
                    shadowRadius: 2,
                    elevation: 4,
                  }}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

export default React.memo(StepInstruction);
