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
import { getPdfmapping_fields, handlePdfAttachmentUpload, NO_MASTER_FORM_MESSAGE, NO_MASTER_FORM_REASON } from '../viewFormUtils';
import { tryOpenMappedFormPdf } from '../checkoutForm/generateCheckoutFormPdf';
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
import {theme} from '../../../../theme';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { moderateScale } from '../../../../utils/Responsive';
import { gateStepAction } from '../../components/utils/CompletionUtils/wfCompleteEvaluation';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';
 
 
export default function ViewFormIconButton({
  formItem = [],
  navigation,
  sono,
  completeStepLevel,
  interfacenumber,
  viewFormRequired,
  assignmentId,
  isReadOnly,
  onReadOnlyPress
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
        // ismapping 1/2/3 → mapped form built from local data (same helper as
        // ViewFormButtonComponent); null → fill the master form's PDF template.
        let response = await tryOpenMappedFormPdf({
          sono,
          mappingStep: item,
          formStep: item,
          navigation,
          assignmentId,
        });

        if (!response) {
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

          response = await getPdfmapping_fields(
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
        }

        if (response?.reason === NO_MASTER_FORM_REASON) {
          setShowMessage(NO_MASTER_FORM_MESSAGE);
          setMessageModalVisible(true);
          return;
        }
        if (!response?.success || !response?.data?.[0]) {
          throw new Error('PDF generation failed');
        }

        const pdfData = response.data[0];
        handlePdfAttachmentUpload({
          matchedWorkflowStep: item,
          fileName: pdfData.name,
          filedPath: pdfData.path,
          formSteps: [],
          sono,
          setWorkorderAttachments,
          completeStepLevel
        });
      } catch (err) {
        console.error('Form submission failed:', err);
        setShowMessage('Unable to generate the form. Please try again.');
        setMessageModalVisible(true);
      } finally {
        setLoading(false);
      }
    },
    [interfacenumber, sono, navigation, completeStepLevel, assignmentId, loading, setWorkorderAttachments]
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

  // openMenu is recreated every render (it reads formItem / onFormSubmit) — go
  // through a ref so the memoized handler never runs a stale copy.
  const openMenuRef = useRef(openMenu);
  openMenuRef.current = openMenu;

  const handleViewForm = useCallback(async () => {
    try {
      await gateStepAction({
        specificStep: formItem[0]?.step,
        sono,
        assignmentId,
        onProceed: () => openMenuRef.current(),
      });
    } catch (error) {
      // gateStepAction's workflow-status checks can throw before the form opens
      console.error('Error opening form:', error);
      setShowMessage('Unable to open the form. Please try again.');
      setMessageModalVisible(true);
    }
  }, [formItem, sono, assignmentId]);

 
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

  const viewFormId = formItem[0]?.id ?? formItem[0]?.step?.workorder_step_id;

  return (
    <View style={styles.addquipment}>
 
      <Pressable
        ref={iconRef}
        testID={workflows_test_ids.workflow_view_form_icon(viewFormId)}
        accessible={true}
        accessibilityLabel={workflows_test_ids.workflow_view_form_icon(viewFormId)}
        onPressIn={() => (isReadOnly ? onReadOnlyPress?.() : handleViewForm())}
        disabled={loading}
        hitSlop={styles.hitSlopViewFormbtnStyle}
        style={styles.iconButton}>
        {loading ? (
          <ActivityIndicator size={iconSize} color={Colors.blue7} />
        ) : !viewFormRequired ? (
          <ViewFormIcon width={theme.iconSize.px27} height={theme.iconSize.px27} />
        ) : (
          <ViewFormIconRed width={theme.iconSize.px27} height={theme.iconSize.px27} />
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
        <Pressable
          testID={workflows_test_ids.workflow_view_form_backdrop(viewFormId)}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_view_form_backdrop(viewFormId)}
          style={styles.modalOverlay} onPress={closeMenu}>
          <View
            style={{
              position: 'absolute',
              // Below the icon, which grows with the icon size setting.
              top: iconPosition.y + Math.max(30, iconPosition.height + 3),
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
                <Pressable
                  key={item.id}
                  testID={workflows_test_ids.workflow_view_form_menu_item(item.id)}
                  accessible={true}
                  accessibilityLabel={workflows_test_ids.workflow_view_form_menu_item(item.id)}
                  style={styles.menuItem} onPress={() => handleItemPress(item)}>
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
  menuTitle: { fontSize: theme.fontSize.md, color: '#333' },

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
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: '#333',
  },
 
  divider: {
    height: 1,
    backgroundColor: '#ddd',
    marginHorizontal: 8,
  },
 
  hitSlopViewFormbtnStyle: {top: 10, bottom: 10, left: 5, right: 10 },
});