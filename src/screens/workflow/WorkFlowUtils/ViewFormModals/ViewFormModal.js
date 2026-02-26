import React, {useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  TouchableOpacity,
  Text,
  ScrollView
  
} from 'react-native';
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
import {HandleModeChange} from '../../../../utils/OrientationChange';
import { isTablet } from 'react-native-device-info';
import {Dimensions} from 'react-native';
import {FontsFamily} from '../../../../utils/Values';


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
  const [iconPosition, setIconPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const screenWidth = Dimensions.get('window').width;
  const iconRef = useRef(null); // NEW → required to measure icon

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
  // Handlers → ICON MEASURE FOR DROPDOWN POSITIONING
  // -----------------------------------------------------------------
  const openMenu = () => {
    if (formItem.length === 1) {
      onFormSubmit(formItem[0]?.step);
      return;
    }
    iconRef.current?.measureInWindow((x, y, width, height) => {
      setIconPosition({ x, y, width, height });
      setVisible(true);
    });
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
  useEffect(() => {
    if (visible && iconRef.current) {
      setTimeout(() => {
        iconRef.current?.measureInWindow((x, y, width, height) => {
          setIconPosition({ x, y, width, height });
        });
      }, 50);
    }
  }, [orientation, visible]);

  if (formItem.length === 0) return null;


const getDropdownStyle = () => {
  const windowWidth = Dimensions.get("window").width;
  const windowHeight = Dimensions.get("window").height;

  const isLandscape = orientation === "LANDSCAPE";
  const isTab = isTablet();

  const SAFE_TOP = Platform.OS === "ios" ? 30 : 10;
  const SAFE_SIDE = 10;

  const rowHeight = 44;
  const estimatedHeight = Math.min(
    formItem.length * rowHeight,
    windowHeight * 0.5
  );

  // BASE DROPDOWN WIDTH (Tablet Fix Here)
  let width;

  if (isTab) {
    width = 180; // <<< your desired width
  } else {
    width = isLandscape
      ? Math.min(180, windowWidth * 0.55)
      : Math.min(Math.max(180, windowWidth * 0.45), windowWidth - SAFE_SIDE * 2);
  }

  // Icon Alignment
  let left = iconPosition.x;

  if (isLandscape) {
      const RIGHT_PADDING =  isTab ? 0 : 50 ;
    left = windowWidth - width - RIGHT_PADDING;
    if (left < SAFE_SIDE) left = SAFE_SIDE;
  }

  if (left < SAFE_SIDE) left = SAFE_SIDE;

  if (left + width > windowWidth - SAFE_SIDE) {
    left = windowWidth - width - SAFE_SIDE;
  }

  width = Math.min(width, windowWidth - left - SAFE_SIDE);

  const spaceBelow = windowHeight - (iconPosition.y + iconPosition.height);
  let top =
    spaceBelow < estimatedHeight + SAFE_TOP
      ? iconPosition.y - estimatedHeight - 6
      : iconPosition.y + iconPosition.height + 4;

  top = Math.max(top, SAFE_TOP);
  top = Math.min(top, windowHeight - estimatedHeight - SAFE_TOP);

  return {
    position: "absolute",
    top,
    left,
    width,
    maxWidth: windowWidth - SAFE_SIDE * 2,
    maxHeight: windowHeight - SAFE_TOP * 2,
  };
};

  return (
    <View style={styles.addquipment}>

      <Pressable
        ref={iconRef}
        onPressIn={openMenu}
        disabled={loading}
        hitSlop={styles.hitSlopViewFormbtnStyle}
        style={styles.iconButton}>
        {loading ? (
          <ActivityIndicator size={iconSize} color={Colors.blue7} />
        ) : !viewFormRequired ? (
          <ViewFormIcon width={27} height={27} />
        ) : (
          <ViewFormIconRed width={27} height={27} />
        )}
      </Pressable>

      {/* DROPDOWN MODAL → EXACTLY BELOW ICON */}
      {/* <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
        supportedOrientations={['landscape','portrait']}
      > */}
        {/* FULL SCREEN ABSOLUTE ROOT (fixes center shifting) */}
        {visible && 
          <Pressable style={styles.modalOverlay} onPress={closeMenu}>

            <View
              // style={[styles.dropdownContainer, getDropdownStyle()]}
            >  <ScrollView
              nestedScrollEnabled={true}
              style={{ maxHeight: Dimensions.get("window").height * 0.5 }}
            // contentContainerStyle={{ paddingBottom: 4 }}
            >
                {formItem.map((item, idx) => (
                  <View key={item.id}>
                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={() => handleItemPress(item)}
                    >
                      <Text style={styles.menuTitle}>{item?.label}</Text>
                    </TouchableOpacity>
                    {idx < formItem.length - 1 && <View style={styles.divider} />}
                  </View>
                ))}
              </ScrollView>
            </View>

          </Pressable>
        }
      {/* </Modal> */}

      {/* LOADING MODAL (unchanged) */}
      {loading && (
        <Modal visible={loading} transparent>
          {messageModalVisible && (
            <ShowMessageModal
              handleMessageModal={closeShowMessageModalhandler}
              messageModalVisible={messageModalVisible}
              showMessage={showMessage}
              multipleActions={false}
              primaryResponseButton={Strings.BTNPOSITIVE}
            />
          )}
        </Modal>
      )}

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

modalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0,0,0,0.2)',   // transparent dim background
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  justifyContent: 'flex-start',
  alignItems: 'flex-end',
},
  dropdownContainer: {
    backgroundColor: "white",
    borderRadius: 8,
    paddingVertical: 8,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 5,
    maxWidth:170
  },

  menuItem: {
    paddingVertical: 5,
    paddingHorizontal: 12,
  },

  menuTitle: {
    fontSize: 15,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: '#333',
  },

  divider: {
    height: 1,
    backgroundColor: '#ddd',
    marginHorizontal: 8,
  },

  hitSlopViewFormbtnStyle: {top: 10, bottom: 10, left: 5, right: 10 },
});