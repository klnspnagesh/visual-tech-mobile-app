import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, Pressable } from 'react-native';
import { useFontSize } from '../../../../components/FontSizeContext';
import { IconSizes, increaseIconSize } from '../../../../utils/Values';
import { WorkflowLatestStyles } from '../../WorkflowLatestStyles';
import { EventRegister } from 'react-native-event-listeners';
import { useNavigation } from '@react-navigation/native';
import FileViewer from 'react-native-file-viewer';
import { getFileCategory, isDoc, isText } from '../../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { resolveImageSource, AttachmentImage } from '../../../../components/molecules/AttachmentUtils';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { PDFCOMVIEW, PICK_MEDIA } from '../../../../utils/constants';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';

const StepInstruction = ({ item }) => {
  const { fontSize, iconSize } = useFontSize();
  const navigation = useNavigation();
  const [showInstructions, setShowInstructions] = useState(true);

  useEffect(() => {
    const showInst = EventRegister.addEventListener('SHOW_INSTUCTIONS', (value) => {
      setShowInstructions(value);
    });
    return () => EventRegister.removeEventListener(showInst);
  }, []);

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
    if (att?.file_type?.startsWith('application/')) {
      showPdfFun(att);
      return;
    }
    if (isText(att?.file_type) || isDoc(att?.file_type)) {
      FileViewer.open(att?.file_path || att?.path_url)
        .then(() => {})
        .catch(() => {});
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
            const source = resolveImageSource(att, fileType);
            if (!source) return null;
            return (
              <Pressable
                key={att.attachment_id ?? index}
                testID={workflows_test_ids.workflow_step_instruction_attachment(item?.workorder_step_id, att.attachment_id ?? index)}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_step_instruction_attachment(item?.workorder_step_id, att.attachment_id ?? index)}
                onPress={() => navigateToAttachment(att, index)}
                style={fileType === PICK_MEDIA.IMAGE && {
                  backgroundColor: '#fff',
                  borderRadius: 3,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.35,
                  shadowRadius: 2,
                  elevation: 4,
                }}>
                <AttachmentImage
                  source={source}
                  style={{
                    height: increaseIconSize(IconSizes.SIZE44, iconSize),
                    width: increaseIconSize(IconSizes.SIZE44, iconSize),
                    margin: 2,
                    borderRadius: 3,
                  }}
                  resizeMode="cover"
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
