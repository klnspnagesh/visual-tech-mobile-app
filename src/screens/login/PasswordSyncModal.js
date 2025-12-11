import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { FontsFamily } from '../../utils/Values';
import Colors from '../../utils/Colors';
import { appLoginMode } from '../../utils/constants';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';

const PasswordSyncModal = ({ visible, onClose, onConfirm, isSyncing }) => {
  const [selectedOption, setSelectedOption] = useState(appLoginMode.both);
  const {isenabledTraining} = UseAppContext();
  const secondOptionMode = isenabledTraining
  ? appLoginMode.training
  : appLoginMode.live;

  const handleSelectedOption = (type) => {
   setSelectedOption(type);
  };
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

              {/* BOTH OPTION */}
              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => handleSelectedOption(appLoginMode.both)}
              >
                <View
                  style={[
                    styles.radioOuter,
                    selectedOption === appLoginMode.both && styles.radioSelected,
                  ]}
                >
                  {selectedOption === appLoginMode.both && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.optionText}>Both Live and Training</Text>
              </TouchableOpacity>

              {/* SECOND OPTION: LIVE or TRAINING */}
              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => handleSelectedOption(secondOptionMode)}
              >
                <View
                  style={[
                    styles.radioOuter,
                    selectedOption === secondOptionMode && styles.radioSelected,
                  ]}
                >
                  {selectedOption === secondOptionMode && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.optionText}>
                  {isenabledTraining ? "Just Training" : "Just Live"}
                </Text>
              </TouchableOpacity>
            </View>

          {/* Button */}
            {isSyncing ?
              (
                <ActivityIndicator
                  size="large"
                  color={Colors.blue7}
                  style={{ marginTop: 4 }}
                />
              ) :
              (
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => onConfirm(selectedOption)}
                >
                  <Text style={styles.buttonText}>Change Updates</Text>
                </TouchableOpacity>
              )
            }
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