
import React, {useState, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, Modal, Platform, Pressable } from 'react-native';
import { Menu, Divider } from 'react-native-paper';
import NetInfo from '@react-native-community/netinfo';
import ViewFormIcon from '../../../../assets/Images/View_Form_Icon.svg';
import ViewFormIconRed from '../../../../assets/Images/ViewFormIconRed.svg';
import { WorkFlowStyles } from '../../WorkFlowStyles';
import { getAllMasterfields } from '../../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { getWoCaliculations } from '../../../../services/WorkOrderService';
import { getPdfmapping_fields } from '../viewFormUtils';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import { notesTagsTypes, Varaitions } from '../../../../utils/constants';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { PostAttachMediaAsync } from '../../../../services/WorkFlowService';
import Colors from '../../../../utils/Colors';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import Strings from '../../../../utils/Strings';
import { isTablet } from 'react-native-device-info';
 import {HandleModeChange} from '../../../../utils/OrientationChange';


export default function ViewFormIconButton({
  formItem = [],
  navigation,
  sono,
  completeStepLevel,
  interfacenumber,
  viewFormRequired,
  assignmentId
}) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false); 
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const iconSize = 24;
const orientation = HandleModeChange();
let masterFieldCache = null;

const getCachedMasterFields = async () => {
  if (!masterFieldCache) {
    masterFieldCache = await getAllMasterfields();
  }
  return masterFieldCache;
};

let splitFieldCache = null;

const getCachedSplitFields = async () => {
  if (splitFieldCache?.localFields && splitFieldCache?.calculationFields && splitFieldCache?.remoteFields) return splitFieldCache;

  const fields = await getCachedMasterFields();

  const localFields = [];
  const calculationFields = [];
  const remoteFields = [];

  for (const field of fields) {
    const type = String(field?.field_type);
    if (type === '1') localFields.push(field);
    else if (type === '3') calculationFields.push(field);
    else if (type === '2') remoteFields.push(field);
  }

  splitFieldCache = {
    localFields,
    calculationFields,
    remoteFields,
  };

  return splitFieldCache;
};
  // -----------------------------------------------------------------
  // Core: Submit PDF Form (with loading)
  // -----------------------------------------------------------------
  const onFormSubmit = useCallback(
    async (item) => {
      const isConnected = await NetInfo.fetch().then(state => state.isConnected);
      if (!item || loading){
        setShowMessage('No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.');
        setMessageModalVisible(true);
        return;
      } 
      setLoading(true);

      const {
        workflow_step_id: stepId,
        work_order_workflow_id: woworkflowId,
        workflow_id: workFlowId,
        workorder_step_id: wostepid,
      } = item;

      try {
        const {
          localFields,
          calculationFields,
          remoteFields,
        } = await getCachedSplitFields();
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
          assignmentId
        );

        if (response?.success && response?.data?.[0]) {
          const pdfData = response.data[0];
          const fileName = pdfData.name;
          const filedPath = pdfData.path;
          const pdfContent = pdfData.pdf || '';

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

          const attachResponse = await PostAttachMediaAsync({ ...attachmentPayload, ...mediaPayload });
          const resp = attachResponse?.data?.attachment?.attachResponses;

          if (resp && attachResponse.success) {
            // resp is SINGLE OBJECT → merge it with mediaPayload
            const mergedAttachment = {
              ...resp,
              ...mediaPayload,
            };
            if (item.step_complete === 0) {
              await completeStepLevel({ ...item, step_complete: 1, attachment_list: [...item.attachment_list, mergedAttachment] }, false);
            }
          }


        }
      } catch (err) {
        console.error('Form submission failed:', err);
      } finally {
        setLoading(false);
      }
    },
    [interfacenumber, sono, navigation, completeStepLevel]
  );

  // -----------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------
  const openMenu = () => {
    if (formItem.length === 1) {
      onFormSubmit(formItem[0]?.step);
    } else if (formItem.length > 1) {
      setVisible(true);
    }
  };

  const closeMenu = () => setVisible(false);

  const closeShowMessageModalhandler = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  }

  const handleItemPress = (item) => {
    onFormSubmit(item?.step);
    closeMenu();
  };
  // -----------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------
  if (formItem.length === 0) return null;

  return (
    <View style={styles.addquipment}>
      <Menu
        visible={visible}
        onDismiss={closeMenu}
        anchor={
          <Pressable
            onPressIn={openMenu}
            disabled={loading}
            activeOpacity={0.2}
            hitSlop={styles.hitSlopViewFormbtnStyle}
            style={styles.iconButton}>
            {loading ? (
              <ActivityIndicator size={iconSize} color={Colors.blue7} />
            ) : (
              !viewFormRequired
                ? (<ViewFormIcon
                  width={27}
                  height={27}
                  // style={[WorkFlowStyles.usericon(iconSize)]}
                />)
                : (<ViewFormIconRed
                  width={27}
                  height={27}
                  // style={[WorkFlowStyles.usericon(iconSize)]}
                />)
            ) }
          </Pressable>
        }
         contentStyle={styles.menuContent(orientation)}>
        {formItem.map((item, idx) => (
          <React.Fragment key={item.id}>
            <Menu.Item
              onPress={() => handleItemPress(item)}
              title={item.label}
              titleStyle={styles.menuTitle}
            />
            {idx < formItem.length - 1 && <Divider />}
          </React.Fragment>
        ))}
      </Menu>
      {loading && (<Modal
        visible={loading}
        transparent
      >
        {messageModalVisible && (<ShowMessageModal
          handleMessageModal={closeShowMessageModalhandler}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />)}

      </Modal>)}
    </View>
  );
}

// -------------------------------------------------------------------
// STYLES
// -------------------------------------------------------------------
const styles = StyleSheet.create({
  addquipment: {
    marginRight: Platform.OS === 'android' ? 10 : 7,
  },
  iconButton: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
 menuContent: orientation => ({
     borderRadius: 12,
    elevation: 10,
    backgroundColor:'rgba(231, 226, 226, 1)',
    minWidth: 150,
      right: orientation === Varaitions.LANDSCAPE ? Platform.OS==='ios' ? '-185%':  '10%' : '10%',
    bottom: orientation === Varaitions.LANDSCAPE ? isTablet() ? 0 : 1 :Platform.OS==='ios' ? 20 :0,
    top:orientation === Varaitions.LANDSCAPE ? Platform.OS==='ios' ? isTablet()?'1%':'25%':  '0%' : Platform.OS==='ios'?isTablet()?'10%':'-20%':'0%'
 }),
  menuTitle: {
    fontSize: 15,
    color: '#333',
  },
      hitSlopViewFormbtnStyle: {top: 10, bottom: 10, left: 5, right: 10}
});