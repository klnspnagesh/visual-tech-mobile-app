import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import Colors from '../../utils/Colors';
import { FontsFamily } from '../../utils/Values';
import { isTablet, responsiveFont } from '../../utils/Responsive';
import DynamicButton from '../../components/DynamicButton';
 
/**
 * buttons: Array<{ text: string, style?: 'cancel' | 'confirm', onPress: () => void, disabled?: boolean, loading?: boolean }>
 */
const OutofStockModal = ({ visible, title, message, buttons = [], onRequestClose }) => {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onRequestClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttonRow}>
            {buttons.map((btn, index) => (
              <DynamicButton
                key={index}
                title={btn.text}
                onPress={btn.onPress}
                disabled={btn.disabled}
                loading={btn.loading}
                style={styles.confirmButton}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};
 
export default OutofStockModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: Colors.white ?? '#fff',
    borderRadius: 12,
    padding: 24,
    width: isTablet() ? '50%' : '85%',
    alignSelf: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: isTablet() ? responsiveFont(9) : responsiveFont(16),
    color: '#222',
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontFamily: FontsFamily.SOFIAPROREGULAR ?? FontsFamily.SOFIAPROMEDIUM,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(13),
    color: '#555',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#ccc',
  },
  confirmButton: {
    flex: 1,
  },
});