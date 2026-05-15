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
  ScrollView,
  findNodeHandle,
  UIManager
  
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
import { uploadMediaToBlob } from '../../../../services/AttachmentServices';
import Colors from '../../../../utils/Colors';
import ShowMessageModal from '../../WorkFlowModals/ShowMessageModal';
import Strings from '../../../../utils/Strings';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import { isTablet } from 'react-native-device-info';
import {Dimensions} from 'react-native';
import {FontsFamily} from '../../../../utils/Values';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { moderateScale } from '../../../../utils/Responsive';
 
 
export default function ViewFormIconButton({
  formItem = [],
  navigation,
  sono,
  completeStepLevel,
  interfacenumber,
  viewFormRequired,
  assignmentId
}) {
  const {setWorkorderAttachments} = useTabData();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });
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

        const hasExistingPdf = item.attachment_list?.some((att) =>
            att?.file_type?.includes('application/pdf')
          );
 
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
 
        console.log('[ViewForm] getPdfmapping_fields response:', JSON.stringify({ success: response?.success, hasData: !!response?.data?.[0] }));
        if (response?.success && response?.data?.[0]) {
          const pdfData = response.data[0];
          const fileName = pdfData.name;
          const filedPath = pdfData.path;
          const _pdfContent = pdfData.pdf || '';
          console.log('[ViewForm] PDF generated — fileName:', fileName, '| filePath:', filedPath);

          const uuid = await generateUuiduuidv4();
          const meta = {
            work_order_id:  sono,
            reference_id:   MathTruncHandler(wostepid),
            reference_type: notesTagsTypes.work_order_step,
            uuid_uuid:      uuid,
            file_type:      'application/pdf',
            file_name: fileName,
            pdf_exists: hasExistingPdf,
          };
          console.log('[ViewForm] Uploading PDF — meta:', JSON.stringify(meta), '| localUri:', `file://${filedPath}`);
          const result = await uploadMediaToBlob(`file://${filedPath}`, meta, null);
          console.log('[ViewForm] uploadMediaToBlob result:', JSON.stringify({ hasResult: !!result, attachment_id: result?.attachmentRecord?.attachment_id, sasUrl: result?.sasUrl?.substring(0, 60) }));
          if (result) {
            const { attachmentRecord, sasUrl } = result;
            const mergedAttachment = Object.assign({}, attachmentRecord, {
              id:                 attachmentRecord?.attachment_id,
              file_path:          `file://${filedPath}`,
              original_file_path: sasUrl,
              thumbnail:          sasUrl || `file://${filedPath}`,
              'thumbnail-name':   fileName,
              filename:           fileName,
              file_type:          'application/pdf',
            });
            console.log('[ViewForm] mergedAttachment — file_type:', mergedAttachment.file_type, '| filename:', mergedAttachment.filename, '| id:', mergedAttachment.id);
            setWorkorderAttachments(prev => {
              const index = prev?.findIndex(
                attachment =>
                  (attachment?.filename || attachment?.attachment_name) === mergedAttachment.filename
              );
              if (index !== -1) {
                const updated = [...prev];
                updated[index] = mergedAttachment;
                return updated;
              } else {
                return [...prev, mergedAttachment];
              }
            });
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
    setIconPosition({
      x: x,              // align with icon
      y: y + height + 5, // show below icon
      width,
      height
    });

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
 


//  const [iconPosition, setIconPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });
//   const iconRef = useRef(null);

  const DROPDOWN_WIDTH = 130;
  const SCREEN_HEIGHT = Dimensions.get('window').height;
  const SCROLL_MAX_HEIGHT = SCREEN_HEIGHT * 0.5;

  const measureIcon = () => {
    if (!iconRef.current) return;
    const handle = findNodeHandle(iconRef.current);
    if (!handle) return;

    UIManager.measureInWindow(handle, (x, y, width, height) => {
      let left = x + width - DROPDOWN_WIDTH;
      if (left < 5) left = 5;

      let top = y + height + 4;
      if (top + SCROLL_MAX_HEIGHT > SCREEN_HEIGHT - 5) {
        top = SCREEN_HEIGHT - SCROLL_MAX_HEIGHT - 5;
      }

      setIconPosition({ x: left, y: top, width, height });
    });
  };



  if (!formItem.length) return null;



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
       
      <Modal visible={visible} transparent animationType="fade" onRequestClose={closeMenu} supportedOrientations={["landscape", "portrait"]}>
        <Pressable style={styles.modalOverlay} onPress={closeMenu}>
          <View
            style={{
              position: 'absolute',
              top: iconPosition.y + 30,
              left: iconPosition.x - 20,
              width: orientation === 'LANDSCAPE' ?DROPDOWN_WIDTH : DROPDOWN_WIDTH - 20,
              maxHeight: SCROLL_MAX_HEIGHT,
              backgroundColor: 'white',
              borderRadius: 8,
              elevation: 12,
              
            }}
          >
            <ScrollView style={{ maxHeight: SCROLL_MAX_HEIGHT }} nestedScrollEnabled>
              {formItem.map((item) => (
                <Pressable key={item.id} style={styles.menuItem} onPress={() => handleItemPress(item)}>
                  <Text style={styles.menuTitle}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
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
    marginRight: Platform.OS === 'android' ? 10 : 0,
     justifyContent: "center",
    alignItems: "center",
    // padding: 4, // reduced padding
  },
  iconButton: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius:moderateScale(8),
  },
  // modalOverlay: {
  //   flex: 1,
  //   backgroundColor: Colors.modalbgColor,
  //   position: 'absolute',
  //   // top: 0,
  //   // left: 0,
  //   right: 0,
  //   marginTop:24,
  //   // zIndex:9999,
  //   // bottom: 0,
  //   // height: 200,
  //   width: 150,
  //       // zIndex: 999999,          // important!
  //   elevation: 10,       // required for Android
  //   backgroundColor: 'white',
  // },
modalOverlay: {
  flex: 1,
  backgroundColor: Colors.modalbgColor
},
  menuItem: { paddingVertical: 5, paddingHorizontal: 12 },
  menuTitle: { fontSize: 15, color: '#333' },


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