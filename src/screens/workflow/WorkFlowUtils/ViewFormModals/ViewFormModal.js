
import React, { useMemo, useState, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, Modal } from 'react-native';
import { Menu, Divider, TouchableRipple } from 'react-native-paper';
import ViewFormIcon from '../../../../assets/Images/View_Form_Icon.svg';
import ViewFormIconRed from '../../../../assets/Images/ViewFormIconRed.svg';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { checkStepRules } from '../../CheckStepRules';
import { getAllMasterfields } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { getWoCaliculations } from '../../../../services/WorkOrderService';
import { getPdfmapping_fields } from '../viewFormUtils';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import { ContentTypes, notesTagsTypes } from '../../../../utils/constants';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { PostAttachMediaAsync } from '../../../../services/WorkFlowService';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import Colors from '../../../../utils/Colors';

const collectCompleteForms = (steps = [], result = []) => {
  for (const step of steps) {
    if (step.type === 'Complete Form') {
      result.push({
        ...step,
        id: String(step.workorder_step_id),
        label: step.name,
      });
    }
    if (Array.isArray(step.children) && step.children.length) {
      collectCompleteForms(step.children, result);
    }
  }
  return result;
};

export default function ViewFormIconButton({
  formItem = [],
  navigation,
  sono,
  completeStepLevel,
  interfacenumber,
  viewFormRequired,
  replaceWorkflowStep,
}) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false); // NEW: loading state
  const isConnected = useIsConnected();
  const iconSize = 24;

  const FORM_ITEMS = useMemo(() => {
    return collectCompleteForms(formItem?.Workflows_steps || []);
  }, [formItem]);

  // -----------------------------------------------------------------
  // Core: Submit PDF Form (with loading)
  // -----------------------------------------------------------------
  const onFormSubmit = useCallback(
    async (item) => {
      if (!item || loading) return;
      setLoading(true);

      const {
        workflow_step_id: stepId,
        work_order_workflow_id: woworkflowId,
        workflow_id: workFlowId,
        workorder_step_id: wostepid,
      } = item;

      const dataFlag = checkStepRules({ item, flag: true, replaceWorkflowStep, it: formItem, autoCheck: item?.type !== ContentTypes.CHECKBOX, });

      try {
        const masterFieldData = await getAllMasterfields();
        const localFields = masterFieldData?.filter((f) => String(f.field_type) === '1') || [];
        const calculationFields = masterFieldData?.filter((f) => String(f.field_type) === '3') || [];
        const remoteFields = masterFieldData?.filter((f) => String(f.field_type) === '2') || [];

        const formattedCalcFields = [...new Map(
          calculationFields.map((f) => [`[${f.field_name}]`.toLowerCase(), `[${f.field_name}]`])
        ).values()].join(', ');

        let caliculation_data = {};
        if (isConnected) {
          caliculation_data = await getWoCaliculations(Number(interfacenumber), formattedCalcFields);
        }

        const response = await getPdfmapping_fields(
          sono,
          stepId,
          woworkflowId,
          workFlowId,
          wostepid,
          item,
          caliculation_data,
          localFields,
          calculationFields,
          remoteFields,
          navigation,
          '',
          formItem
        );

        if (response?.success && response?.data?.[0]) {
          const pdfData = response.data[0];
          const fileName = pdfData.name;
          const filedPath = pdfData.path;
          const pdfContent = pdfData.pdf || '';

          if (dataFlag && item.step_complete === 0) {
            await completeStepLevel({ ...item, step_complete: 1 });
            await updateStepComplete(wostepid, false);
          }

          const uuid = await generateUuiduuidv4();
          const hasExistingPdf = item.attachment_list?.some((att) =>
            att?.file_path?.includes(filedPath)
          );

          const attachmentPayload = {
            file_type: 'application/pdf',
            filename: fileName,
            content: pdfContent,
            work_order_id: sono,
            reference_id: MathTruncHandler(wostepid),
            reference_type: notesTagsTypes.work_order_step,
            content_original: pdfContent,
            uuid_uuid: uuid,
            id: uuid,
            isConnected,
            pdfExists: hasExistingPdf,
          };

          const mediaPayload = {
            thumbnail: `data:${attachmentPayload.file_type};base64,${pdfContent}`,
            'thumbnail-name': fileName,
            filename: fileName,
            file_path: `file://${filedPath}`,
            original_file_path: `file://${filedPath}`,
            file_type: attachmentPayload.file_type,
          };

          await PostAttachMediaAsync({ ...attachmentPayload, ...mediaPayload });
        }
      } catch (err) {
        console.error('Form submission failed:', err);
      } finally {
        setLoading(false);
      }
    },
    [isConnected, interfacenumber, sono, navigation, formItem, completeStepLevel]
  );

  // -----------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------
  const openMenu = () => {
    if (FORM_ITEMS.length === 1) {
      onFormSubmit(FORM_ITEMS[0]);
    } else if (FORM_ITEMS.length > 1) {
      setVisible(true);
    }
  };

  const closeMenu = () => setVisible(false);

  const handleItemPress = (item) => {
    onFormSubmit(item);
    closeMenu();
  };

  // -----------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------
  if (FORM_ITEMS.length === 0) return null;

  return (
    <View style={styles.addquipment}>
      <Menu
        visible={visible}
        onDismiss={closeMenu}
        anchor={
          <TouchableOpacity
            onPress={openMenu}
            disabled={loading}
            activeOpacity={0.2}
            style={styles.iconButton}>
            {loading ? (
              <ActivityIndicator size={iconSize} color={Colors.blue7} />
            ) : (
              !viewFormRequired
                ? (<ViewFormIcon
                  width={27}
                  height={27}
                  style={[WorkFlowStyles.usericon(iconSize)]}
                />)
                : (<ViewFormIconRed
                  width={27}
                  height={27}
                  style={[WorkFlowStyles.usericon(iconSize)]}
                />)
            ) }
          </TouchableOpacity>
        }
        contentStyle={styles.menuContent}>
        {FORM_ITEMS.map((item, idx) => (
          <React.Fragment key={item.id}>
            <Menu.Item
              onPress={() => handleItemPress(item)}
              title={item.label}
              titleStyle={styles.menuTitle}
            />
            {idx < FORM_ITEMS.length - 1 && <Divider />}
          </React.Fragment>
        ))}
      </Menu>
      {loading && (<Modal
        visible={loading}
        transparent
      >

      </Modal>)}
    </View>
  );
}

// -------------------------------------------------------------------
// STYLES
// -------------------------------------------------------------------
const styles = StyleSheet.create({
  addquipment: {
    right: 10,
  },
  iconButton: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    marginTop: 8,
    borderRadius: 12,
    elevation: 10,
    backgroundColor:'rgba(231, 226, 226, 1)',
    minWidth: 200,
  },
  menuTitle: {
    fontSize: 15,
    color: '#333',
  },
});