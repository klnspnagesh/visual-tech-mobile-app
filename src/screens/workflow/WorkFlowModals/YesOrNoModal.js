
import React, { memo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Platform,
} from 'react-native';
import { Varaitions, WINDOWWIDTH } from '../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { alignProps, FlexProps, FontsFamily, JustifyContentProps } from '../../../utils/Values';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import UndoIcon from '../../../assets/Images/undo.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import { isTablet } from 'react-native-device-info';
import useWorkflowUIStore from '../WorkflowStore/stores/WorkflowUIStore';

// Read each field independently so a callback reference change (onProceed/onCancel)
// doesn't trigger a re-render. Callbacks are read via getState() at invocation time.
const YesOrNoModal = memo(() => {
  const orientation = HandleModeChange();

  const isOpen            = useWorkflowUIStore(s => s.radioModal.isOpen);
  const phase             = useWorkflowUIStore(s => s.radioModal.phase);
  const isLoading         = useWorkflowUIStore(s => s.radioModal.isLoading);
  const isAddOrRemoveText = useWorkflowUIStore(s => s.radioModal.isAddOrRemoveText);
  const workFlowAdding    = useWorkflowUIStore(s => s.radioModal.workFlowAdding);
  const selectedResponse  = useWorkflowUIStore(s => s.radioModal.selectedResponse);
  const removedWorkflows  = useWorkflowUIStore(s => s.radioModal.removedWorkflows);
  const addedWorkflows    = useWorkflowUIStore(s => s.radioModal.addedWorkflows);
  const closeRadioModal   = useWorkflowUIStore(s => s.closeRadioModal);
  const updateRadioModal  = useWorkflowUIStore(s => s.updateRadioModal);

  // workFlowAdding may be an array (workflows_name from server) or a string
  const wfName = Array.isArray(workFlowAdding)
    ? workFlowAdding.join(', ')
    : (workFlowAdding || '');

  // Determine the operation context for loading/done text
  const isReplacing    = isAddOrRemoveText && !!wfName;  // removing old + adding new
  const isOnlyRemoving = isAddOrRemoveText && !wfName;   // removing, no new WF
  const isOnlyAdding   = !isAddOrRemoveText && !!wfName; // adding, nothing to remove

  const loadingText = isReplacing
    ? 'Updating Workflow...'
    : isOnlyRemoving
      ? 'Removing Workflow...'
      : isOnlyAdding
        ? `Setting up ${wfName}...`
        : 'Processing...';

  const doneText = isReplacing
    ? `${wfName} updated`
    : isOnlyRemoving
      ? 'Workflow removed'
      : isOnlyAdding
        ? `${wfName} ready`
        : 'Done';

  const handleUndoPress = () => {
    useWorkflowUIStore.getState().radioModal.onCancel?.();
    closeRadioModal();
  };

  const handleProceedPress = () => {
    updateRadioModal({ phase: null, isLoading: true, workFlowAdding: '' });
    useWorkflowUIStore.getState().radioModal.onProceed?.();
  };

  // ── Confirm phase ───────────────────────────────────────────────────────────
  if (phase === 'confirm') {
    return (
      <Modal
        visible={isOpen}
        transparent={true}
        onRequestClose={handleUndoPress}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent(orientation)}>
            <View style={styles.confirmHeader}>
              <Text style={styles.confirmTitle}>Change Selection?</Text>
              <Pressable style={styles.closeMain} onPress={handleUndoPress}>
                <CloseIcon width={23} height={23} style={{ marginRight: 5 }} />
              </Pressable>
            </View>

            <Text style={styles.messageText}>
              {'Selecting '}
              <Text style={styles.bold}>{selectedResponse}</Text>
              {removedWorkflows
                ? <Text>{' will remove the '}<Text style={styles.bold}>{removedWorkflows}</Text>{' workflow'}</Text>
                : <Text>{' will change the workflow selection'}</Text>
              }
              {'. Proceed?'}
            </Text>

            <View style={styles.confirmButtonRow}>
              <Pressable onPress={handleUndoPress}>
                <View style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Undo</Text>
                  <UndoIcon width={18} height={18} style={{ marginLeft: 6 }} />
                </View>
              </Pressable>
              <Pressable onPress={handleProceedPress}>
                <View style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Proceed</Text>
                  <DeleteIcon width={18} height={18} style={{ marginLeft: 5 }} />
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  // ── Loading / done phase ────────────────────────────────────────────────────
  return (
    <Modal visible={isOpen} transparent={true} onRequestClose={closeRadioModal}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent(orientation)}>
          <Text style={styles.modalText}>
            {isLoading ? loadingText : doneText}
          </Text>

          {isLoading ? (
            <ActivityIndicator size={50} color={Colors.blue7} />
          ) : (
            <View>
              <Icon
                name="checkmark"
                size={50}
                color={Colors.black}
                style={{ alignSelf: 'center' }}
              />
              <Pressable onPress={closeRadioModal} style={styles.actionButton}>
                <Text style={styles.closeText}>Close</Text>
                <View style={styles.iconWrapper}>
                  <CloseRoundIcon width={18} height={18} />
                </View>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
});

export default YesOrNoModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: orientation => ({
    backgroundColor: '#fff',
    height: 'auto',
    minHeight: '15%',
    borderRadius: 10,
    width: orientation === Varaitions.LANDSCAPE ? '50%' : '90%',
  }),
  modalText: {
    padding: 10,
    fontSize: 16,
    fontWeight: '300',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  closeText: {
    fontSize: 16,
  },
  actionButton: {
    width: isTablet() ? Platform.OS === 'ios' ? WINDOWWIDTH * 0.10 : WINDOWWIDTH * 0.12 : WINDOWWIDTH * 0.2,
    alignSelf: 'flex-end',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginHorizontal: 10,
    backgroundColor: Colors.white,
    marginTop: isTablet()
      ? Platform.OS === 'ios' ? '7%' : '9%'
      : Platform.OS === 'ios' ? '-5%' : '-7%',
    marginBottom: 10,
    flexDirection: 'row',
  },
  iconWrapper: {
    height: 28,
    width: 28,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 2,
  },
  // ── Confirm phase ───────────────────────────────────────────────────────────
  confirmHeader: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: '99%',
  },
  confirmTitle: {
    padding: 8,
    fontSize: 18,
    fontWeight: '600',
  },
  closeMain: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: 0.5,
    textAlign: 'left',
    flexShrink: 1,
    paddingLeft: 8,
    paddingRight: 8,
  },
  bold: {
    fontWeight: 'bold',
  },
  confirmButtonRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 15,
  },
  confirmBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
    borderBottomWidth: 3,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  confirmBtnText: {
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  },
});
