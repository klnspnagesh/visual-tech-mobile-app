import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import TimeLogIcon from '../../../assets/Images/TimeLog.svg';
import DiscardIcon from '../../../assets/Images/Refresh.svg';
import { useFontSize } from '../../../components/FontSizeContext';
import { increaseIconSize, FontsFamily, increaseFontSize, FontsValues } from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import DynamicButton from '../../../components/DynamicButton';
import { ModalActions } from './ModalStrings';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';

const GenericActionModal = ({
  modalVisible = false,
  title = '',
  description = '',
  actions = [],
  onSelectAction,
  onClose,
  handleModal,
  iconMap = {},
}) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const buttonIconSize = increaseIconSize(20, iconSize);

  // Support both onClose and handleModal for backward compatibility
  const closeHandler = onClose || handleModal;

  const getActionIcon = (action) => {
    // Priority: action.icon > iconMap[action.key] > default mapping
    if (action.icon) return action.icon;
    if (iconMap[action.key]) return iconMap[action.key];

    // Default icon mapping
    const defaultIconMap = {
      [ModalActions.CANCEL.key]: CloseRoundIcon,
      [ModalActions.CALCULATE.key]: TimeLogIcon,
      [ModalActions.REOPEN.key]: DiscardIcon,
    };

    return defaultIconMap[action.key] || null;
  };

  const handleAction = (actionKey) => {
    onSelectAction?.(actionKey);
        if (actionKey === ModalActions.CANCEL.key) {
      closeHandler?.();
    }
  };

  const handleClose = () => {
    closeHandler?.();
  };

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* ===== Header ===== */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize) }]}>
              {title}
            </Text>
            <Pressable
              testID={workflow_modal_test_ids.workflow_generic_action_close}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_generic_action_close}
              onPress={handleClose} hitSlop={10}>
              <CloseIcon
                width={iconSizeValue}
                height={iconSizeValue}
                color={Colors.black}
              />
            </Pressable>
          </View>

          {/* ===== Body ===== */}
          {description ? (
            <View style={styles.body}>
              <Text style={[styles.description, { fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize) }]}>
                {description}
              </Text>
            </View>
          ) : null}

          {/* ===== Footer ===== */}
          <View style={styles.footer}>
            {actions?.map((action) => (
              <DynamicButton
                key={action.key}
                testID={workflow_modal_test_ids.workflow_generic_action_button(action.key)}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_generic_action_button(action.key)}
                title={action.label}
                onPress={() => handleAction(action.key)}
                style={styles.footerBtn}
                Icon={getActionIcon(action)}
                btnSizeValue={buttonIconSize}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(GenericActionModal);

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
    marginTop: 6,
    // paddingVertical: 6,
    // borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  headerTitle: {
    fontSize: FontsValues.MEDIUM,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    flex: 1,
  },

  /* Body */
  body: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  description: {
    fontSize: 12,
    lineHeight: 20,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontWeight: '400',
  },

  /* Footer */
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
    justifyContent:'center',
    alignItems:'center',
    // borderTopWidth: 1,
    borderColor: '#ddd',
        alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtn: {
    // paddingHorizontal: 14,
    // paddingVertical: 8,
    borderRadius: 6,
    // backgroundColor: '#2F80ED',
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
});
