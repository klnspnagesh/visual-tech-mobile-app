import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import { useFontSize } from '../../../components/FontSizeContext';
import { increaseIconSize, FontsFamily, increaseFontSize, FontsValues } from '../../../utils/Values';
import Colors from '../../../utils/Colors';

const GenericActionModal = ({
  modalVisible = false,
  handleModal,
  title = '',
  description = '',
  actions = [],
  onSelectAction,
}) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);

  const handleAction = (actionKey) => {
    onSelectAction?.(actionKey);
    handleModal?.();
  };

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="fade"
      onRequestClose={handleModal}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* ===== Header ===== */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize) }]}>
              {title}
            </Text>
            <Pressable onPress={handleModal} hitSlop={10}>
              <CloseIcon
                width={iconSizeValue}
                height={iconSizeValue}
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
              <Pressable
                key={action.key}
                style={styles.footerBtn}
                onPress={() => handleAction(action.key)}
              >
                <Text style={styles.footerText}>
                  {action.label}
                </Text>
              </Pressable>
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.black,
    flex: 1,
  },

  /* Body */
  body: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.black,
  },

  /* Footer */
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
    borderTopWidth: 1,
    borderColor: '#ddd',
  },
  footerBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#2F80ED',
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
});
