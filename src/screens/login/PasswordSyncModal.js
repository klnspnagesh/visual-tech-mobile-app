import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { FontsFamily } from '../../utils/Values';
import Colors from '../../utils/Colors';

const PasswordSyncModal = ({ visible, onClose, onConfirm }) => {
  const [selectedOption, setSelectedOption] = useState('Both');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
       <TouchableWithoutFeedback onPress={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Title */}
          <Text style={styles.title}>Password Sync Confirmation</Text>
          <Text style={styles.subtitle}>
            Where would you like to update this new password?
          </Text>

          {/* Radio Options */}
            <View style={styles.radioGroup}>
            <TouchableOpacity
                style={styles.optionRow}
                onPress={() => setSelectedOption('Both')}
            >
                <View style={[styles.radioOuter, selectedOption === 'Both' && styles.radioSelected]}>
                {selectedOption === 'Both' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.optionText}>Both Live and Training</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.optionRow}
                onPress={() => setSelectedOption('Live')}
            >
                <View style={[styles.radioOuter, selectedOption === 'Live' && styles.radioSelected]}>
                {selectedOption === 'Live' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.optionText}>Just Live</Text>
            </TouchableOpacity>
            </View>

          {/* Button */}
          <TouchableOpacity
            style={styles.button}
            onPress={() => onConfirm(selectedOption)}
          >
            <Text style={styles.buttonText}>Change Updates</Text>
          </TouchableOpacity>
        </View>
      </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    elevation: 5,
  },
  title: {
    fontSize: 18,
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  },
  subtitle: {
    fontSize: 14,
     color: Colors.black2,
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#000',
  },
  radioSelected: {
    borderColor: '#000',
  },
  optionText: {
    fontSize: 16,
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  button: {
    backgroundColor: Colors.blue7,
    borderRadius: 25,
    paddingVertical: 13,
    paddingHorizontal: 18,
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PasswordSyncModal;