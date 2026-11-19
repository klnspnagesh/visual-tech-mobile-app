
import React, { memo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Platform,
  ScrollView,
} from 'react-native';
import { Varaitions, WINDOWWIDTH } from '../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import { HandleModeChange } from '../../../utils/OrientationChange';
import {theme} from '../../../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../../../utils/Values';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import UndoIcon from '../../../assets/Images/undo.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import { isTablet } from 'react-native-device-info';
import useWorkflowUIStore from '../WorkflowStore/stores/WorkflowUIStore';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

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
  const removedSteps      = useWorkflowUIStore(s => s.radioModal.removedSteps);
  const addedWorkflows    = useWorkflowUIStore(s => s.radioModal.addedWorkflows);
  const addedSteps        = useWorkflowUIStore(s => s.radioModal.addedSteps);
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
    const wfList = removedWorkflows
      ? removedWorkflows.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const stepList = Array.isArray(removedSteps) ? removedSteps.filter(Boolean) : [];
    const hasItems = wfList.length > 0 || stepList.length > 0;

    return (
      <Modal
        visible={isOpen}
        transparent={true}
        onRequestClose={handleUndoPress}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent(orientation)}>
            {/* <View style={styles.confirmHeader}> */}
              {/* <Text style={styles.confirmTitle}>Change Selection?</Text> */}
              {/* <Pressable */}
                {/* testID={workflow_modal_test_ids.workflow_yesno_close} */}
                {/* accessible={true} */}
                {/* accessibilityLabel={workflow_modal_test_ids.workflow_yesno_close} */}
                {/* style={styles.closeMain} onPress={handleUndoPress}> */}
                {/* <CloseIcon width={theme.iconSize.px23} height={theme.iconSize.px23} style={{ marginRight: 5 }} /> */}
              {/* </Pressable> */}
            {/* </View> */}
            <ModalHeader
              title="Change Selection?"
              onClose={handleUndoPress}
              closeTestID={workflow_modal_test_ids.workflow_yesno_close}
              radius={10}
            />

            <Text style={styles.messageText}>
              {'Selecting '}
              <Text style={styles.bold}>{selectedResponse}</Text>
              {hasItems ? ' will remove the following:' : ' will change the workflow selection.'}
            </Text>

            {hasItems && (
              <ScrollView
                style={styles.removalList}
                contentContainerStyle={styles.removalListContent}
                showsVerticalScrollIndicator={true}>
                {wfList.length > 0 && (
                  <>
                    <Text style={styles.sectionLabel}>Workflows</Text>
                    {wfList.map((name, i) => (
                      <View key={`wf-${i}`} style={styles.removalItem}>
                        <Text style={styles.bullet}>{'• '}</Text>
                        <Text style={styles.removalText}>{name}</Text>
                      </View>
                    ))}
                  </>
                )}
                {stepList.length > 0 && (
                  <>
                    <Text style={styles.sectionLabel}>Steps</Text>
                    {stepList.map((name, i) => (
                      <View key={`st-${i}`} style={styles.removalItem}>
                        <Text style={styles.bullet}>{'• '}</Text>
                        <Text style={styles.removalText}>{name}</Text>
                      </View>
                    ))}
                  </>
                )}
              </ScrollView>
            )}

            <View style={styles.confirmButtonRow}>
              <Pressable
                testID={workflow_modal_test_ids.workflow_yesno_undo}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_yesno_undo}
                onPress={handleUndoPress}>
                <View style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Undo</Text>
                  <UndoIcon width={theme.iconSize.px18} height={theme.iconSize.px18} style={{ marginLeft: 6 }} />
                </View>
              </Pressable>
              <Pressable
                testID={workflow_modal_test_ids.workflow_yesno_proceed}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_yesno_proceed}
                onPress={handleProceedPress}>
                <View style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Proceed</Text>
                  <DeleteIcon width={theme.iconSize.px18} height={theme.iconSize.px18} style={{ marginLeft: 5 }} />
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  // ── Loading / done phase ────────────────────────────────────────────────────
  const addedWfList   = wfName ? wfName.split(',').map(s => s.trim()).filter(Boolean) : [];
  const addedStepList = Array.isArray(addedSteps) ? addedSteps.filter(Boolean) : [];
  const hasDoneItems  = addedWfList.length > 0 || addedStepList.length > 0;

  return (
    <Modal visible={isOpen} transparent={true} onRequestClose={closeRadioModal}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent(orientation)}>
          <Text style={styles.modalText}>
            {isLoading ? loadingText : (hasDoneItems ? 'Added:' : doneText)}
          </Text>

          {isLoading ? (
            <ActivityIndicator size={50} color={Colors.blue7} />
          ) : (
            <>
              <Icon
                name="checkmark"
                size={theme.iconSize.px50}
                color={Colors.black}
                style={styles.checkmarkIcon}
              />

              {hasDoneItems && (
                <ScrollView
                  style={styles.removalList}
                  contentContainerStyle={styles.removalListContent}
                  showsVerticalScrollIndicator={true}>
                  {addedWfList.length > 0 && (
                    <>
                      <Text style={styles.sectionLabel}>Workflows</Text>
                      {addedWfList.map((name, i) => (
                        <View key={`awf-${i}`} style={styles.removalItem}>
                          <Text style={styles.bullet}>{'• '}</Text>
                          <Text style={styles.removalText}>{name}</Text>
                        </View>
                      ))}
                    </>
                  )}
                  {addedStepList.length > 0 && (
                    <>
                      <Text style={styles.sectionLabel}>Steps</Text>
                      {addedStepList.map((name, i) => (
                        <View key={`ast-${i}`} style={styles.removalItem}>
                          <Text style={styles.bullet}>{'• '}</Text>
                          <Text style={styles.removalText}>{name}</Text>
                        </View>
                      ))}
                    </>
                  )}
                </ScrollView>
              )}

              <Pressable
                testID={workflow_modal_test_ids.workflow_yesno_done_close}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_yesno_done_close}
                onPress={closeRadioModal}
                style={[styles.actionButton, hasDoneItems && styles.actionButtonAfterList]}>
                <Text style={styles.closeText}>Close</Text>
                <View style={styles.iconWrapper}>
                  <CloseRoundIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
                </View>
              </Pressable>
            </>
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
    fontSize: theme.fontSize.base,
    fontWeight: '300',
    fontFamily: theme.fontFamily.regular,
  },
  closeText: {
    fontSize: theme.fontSize.base,
  },
  actionButton: {
    // A floor rather than a fixed width, so a large "Close" label still fits.
    minWidth: isTablet() ? Platform.OS === 'ios' ? WINDOWWIDTH * 0.10 : WINDOWWIDTH * 0.12 : WINDOWWIDTH * 0.2,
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
    // width: '99%',
    // Full width so the red bar runs edge to edge.
    paddingHorizontal: 4,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  confirmTitle: {
    flexShrink: 1,
    padding: 8,
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    // color: Colors.modalHeaderText,
  },
  closeMain: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  messageText: {
    fontSize: theme.fontSize.sm,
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
    flexWrap: 'wrap',
    rowGap: 8,
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 15,
  },
  confirmBtn: {
    minHeight: 30,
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
    fontFamily: theme.fontFamily.black,
  },
  removalList: {
    maxHeight: 180,
    marginHorizontal: 8,
    marginTop: 6,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
  },
  removalListContent: {
    padding: 8,
    paddingBottom: 6,
  },
  sectionLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    color: Colors.gray4,
    marginTop: 4,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  removalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 2,
  },
  bullet: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    color: Colors.black,
    marginRight: 2,
  },
  removalText: {
    fontSize: theme.fontSize.sm,
    flex: 1,
    lineHeight: 20,
    color: Colors.black,
  },
  checkmarkIcon: {
    alignSelf: 'center',
    marginBottom: 4,
  },
  actionButtonAfterList: {
    marginTop: 8,
  },
});
