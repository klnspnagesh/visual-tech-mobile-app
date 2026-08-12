import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import IonIcon from 'react-native-vector-icons/Ionicons';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CancelButton from '../../../assets/Images/CloseMain.svg';
import { useFontSize } from '../../../components/FontSizeContext';
import { FontsFamily, FontsValues, increaseIconSize } from '../../../utils/Values';
import { update_modal_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import DynamicButton from '../../../components/DynamicButton';

const CancelIcon = ({ width }) => <CancelButton width={width} height={width} />;
const SuspendIcon = ({ width }) => <IonIcon name="pause-circle" size={width} color="#000" />;
const DoneIcon = ({ width }) => <IonIcon name="checkmark-circle" size={width} color="#000" />;

const ACTION_ICONS = {
  SUSPEND: SuspendIcon,
  DONE: DoneIcon,
};

const LunchUpdateModal = ({
  modalVisible,
  handleModal,
  onSelectStatus,
  title,
  actions = [],
  isPrevAssignment
}) => {
  const { iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const [loadingKey, setLoadingKey] = useState(null);

  const handleAction = async (actionKey) => {
    if (loadingKey !== null) return;
    setLoadingKey(actionKey);
    try {
      await onSelectStatus?.(actionKey);
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={loadingKey !== null ? undefined : handleModal}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>

          {/* ===== Header ===== */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{title}</Text>
            <Pressable
              testID={workflow_modal_test_ids.workflow_lunch_close}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_lunch_close}
              onPress={loadingKey !== null ? undefined : handleModal} hitSlop={10} disabled={loadingKey !== null}>
              <CloseIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable>
          </View>
          {/* ===== Body ===== */}
          <View style={styles.body}>
            <Text style={styles.description}>
              {!isPrevAssignment
                ? `You currently have an active task in progress.
To start Lunch, you must first suspend the task or mark it as Done.

Please choose an action to continue.

Choosing either action will automatically start your lunch break.`
                : `You have an assignment in this Work Order - ${isPrevAssignment?.assignment_id} that is currently in progress.

To continue with this Work Order - ${isPrevAssignment?.currentWoId},

please complete the assignment that is already in progress.`}
            </Text>
          </View>

          {/* ===== Footer ===== */}
          <View style={styles.footer}>
            <DynamicButton
              testID={workflow_modal_test_ids.workflow_lunch_cancel}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_lunch_cancel}
              title="Cancel"
              Icon={CancelIcon}
              onPress={handleModal}
              disabled={loadingKey !== null}
              style={[styles.footerBtn, styles.cancel]}
            />

            {actions?.map((action) => (
              <DynamicButton
                key={action.key}
                testID={update_modal_test_ids[action.key.toLowerCase()] ?? update_modal_test_ids.navigate_to}
                title={isPrevAssignment ? `${action.label} - ${isPrevAssignment?.interfaceNumber ?? 'assignment'}` : action.label}
                Icon={ACTION_ICONS[action.key]}
                onPress={() => handleAction(isPrevAssignment ? isPrevAssignment : action.key)}
                loading={loadingKey === action.key}
                disabled={loadingKey !== null}
                style={styles.footerBtn}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};


export default React.memo(LunchUpdateModal);



const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  container: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderColor: '#ddd',
  },
  headerTitle: {
    fontSize: FontsValues.SMALLMEDIUM,
    FontsFamily:FontsFamily.SOFIAPROMEDIUM,
    fontWeight:'600'
  },

  /* Body */
  body: {
    padding: 16,
  },
  description: {
    fontSize: FontsValues.SMALLSEMI,
    fontFamily:FontsFamily.SOFIAPROREGULAR,
    lineHeight: 20,
  },

  /* Footer */
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 12,
    gap: 10,
    // borderTopWidth: 1,
    borderColor: '#ddd',
  },
  footerBtn: {
    width: 'auto',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    height: 44,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },

  /* semantic only – colors optional */
  cancel: {},
  suspend: {},
  done: {},
});
