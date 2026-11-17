import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import { appLoginMode } from '../../utils/constants';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { useLoginDetailsStore } from '../../store/globalStore';
import { reset_password_test_ids } from '../../utils/AutomationTestId';
import ModalHeader from '../../components/molecules/ModalHeader';

const PasswordSyncModal = ({ visible, onClose, onConfirm, isSyncing }) => {
  const [selectedOption, setSelectedOption] = useState(appLoginMode.both);
  const enabledTraining = useLoginDetailsStore(
    state => state.enabled_training
  );
  const secondOptionMode = enabledTraining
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
       <TouchableWithoutFeedback
         testID={reset_password_test_ids.password_sync_backdrop}
         // Not accessible: it wraps the whole dialog, and an accessible
         // container hides the options and buttons from iOS automation.
         accessible={false}
         accessibilityLabel={reset_password_test_ids.password_sync_backdrop}
         onPress={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Title */}
          {/* <Text style={styles.title}>Password Sync Confirmation</Text> */}
          {/* <View style={styles.header}> */}
            {/* <Text style={[styles.title, styles.headerText]}> */}
              {/* Password Sync Confirmation */}
            {/* </Text> */}
          {/* </View> */}
          <ModalHeader
            title="Password Sync Confirmation"
            centerTitle
            numberOfLines={2}
            inset={20}
            radius={12}
            style={styles.modalHeaderBar}
          />
          <Text style={styles.subtitle}>
            Where would you like to update this new password?
          </Text>

          {/* Radio Options */}
            <View style={styles.radioGroup}>

              {/* BOTH OPTION */}
              <Pressable
                testID={reset_password_test_ids.password_sync_option(appLoginMode.both)}
                accessible={true}
                accessibilityLabel={reset_password_test_ids.password_sync_option(appLoginMode.both)}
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
              </Pressable>

              {/* SECOND OPTION: LIVE or TRAINING */}
              <Pressable
                testID={reset_password_test_ids.password_sync_option(secondOptionMode)}
                accessible={true}
                accessibilityLabel={reset_password_test_ids.password_sync_option(secondOptionMode)}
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
                  {enabledTraining ? "Just Training" : "Just Live"}
                </Text>
              </Pressable>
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
                <Pressable
                  testID={reset_password_test_ids.password_sync_confirm}
                  accessible={true}
                  accessibilityLabel={reset_password_test_ids.password_sync_confirm}
                  style={styles.button}
                  onPress={() => onConfirm(selectedOption)}
                >
                  <Text style={styles.buttonText}>Change Updates</Text>
                </Pressable>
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
  // Red header bar, pulled out over the card's padding (20 in modalContainer)
  // so it runs edge to edge. alignSelf stretch: the card centres its children.
  header: {
    alignSelf: 'stretch',
    marginTop: -20,
    marginHorizontal: -20,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  modalHeaderBar: {
    marginBottom: 12,
  },
  // title's marginBottom 8 would pad the bar; its marginBottom spaces it now.
  headerText: {
    marginBottom: 0,
    // color: Colors.modalHeaderText,
  },
  title: {
    fontSize: theme.fontSize.lg,
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: theme.fontFamily.black,
  },
  subtitle: {
    fontSize: theme.fontSize.sm,
     color: Colors.black2,
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: theme.fontFamily.regular,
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
    flexShrink: 1,
    fontSize: theme.fontSize.base,
    color: Colors.black2,
    fontFamily: theme.fontFamily.regular,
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
    fontSize: theme.fontSize.base,
    fontWeight: '600',
  },
});

export default PasswordSyncModal;