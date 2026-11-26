import React, { useEffect, useRef, useState } from 'react';
import {
  // OLD: ActivityIndicator, - DynamicButton draws the saving spinner now.
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
// OLD: import CustomButton from '../../../../components/atoms/CustomButton';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
// OLD: import { useFontSize } from '../../../../components/FontSizeContext';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { ModalPositions } from '../../../../utils/Values';
import { wo_list_image_test_ids } from '../../../../utils/AutomationTestId';
import { theme } from '../../../../theme';
import { WorkFlowModalStyles } from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
// OLD: import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import CloseRoundIcon from '../../../../assets/Images/CloseRound.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import ModalHeader from '../../../../components/molecules/ModalHeader';

// Returns { baseName, ext } — ext includes the dot e.g. ".png", or "" if none
const splitExtension = (fullName = '') => {
  const lastDot = fullName.lastIndexOf('.');
  if (lastDot <= 0) return { baseName: fullName, ext: '' };
  return { baseName: fullName.slice(0, lastDot), ext: fullName.slice(lastDot) };
};

const cleanFileBaseName = (value = '') =>
  value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/[ .]+$/, '')
    .trim();

const ICON_SIZE = 24;

const AttachmentRenameModal = ({ visible, currentName, onClose, onSave, isNameConflict = false }) => {
  const orientation = HandleModeChange();
  // OLD: const { fontSize } = useFontSize(); - only the old buttons used it;
  // DynamicButton follows the text size setting itself.
  const [name, setName] = useState('');
  const [ext, setExt] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (visible) {
      const { baseName, ext: fileExt } = splitExtension(currentName);
      setName(baseName);
      setExt(fileExt);
      setError('');
      setIsSaving(false);
    }
  }, [visible, currentName]);

  const handleSave = async () => {
    if (isSaving) return;
    const cleaned = cleanFileBaseName(name);
    if (!cleaned) {
      setError('File name cannot be empty.');
      return;
    }
    if (cleaned + ext === currentName) {
      if (isNameConflict) {
        setError('A file with this name already exists. Enter a different name.');
        return;
      }
      onClose();
      return;
    }
    setIsSaving(true);
    try {
      await onSave(cleaned + ext);
    } finally {
      // No-op if onSave already closed the modal (visible turning false unmounts
      // this update) — but on failure the modal stays open, so this re-enables
      // Cancel/Save for a retry instead of leaving them stuck disabled.
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (isSaving) return;
    onClose();
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent
      propagateSwipe
      // autoFocus alone doesn't raise the keyboard inside an Android Modal.
      onShow={() => inputRef.current?.focus()}
      visible={visible}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* accessible={false}: otherwise iOS folds the whole card into this one
            backdrop element and the input/Save/Cancel testIDs can't be found. */}
        <Pressable
          testID={wo_list_image_test_ids.wo_image_rename_backdrop}
          accessible={false}
          accessibilityLabel={wo_list_image_test_ids.wo_image_rename_backdrop}
          onPress={handleClose}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback accessible={false}>
              <View style={[WorkFlowModalStyles.DelEqptmodalView(orientation), styles.card]}>
              <ModalHeader
                title="Rename File"
                centerTitle
                inset={{top: 12, horizontal: 0}}
                radius={10}
                style={styles.modalHeaderBar}
              />

              <View style={styles.inputWrapper}>
                <TextInput
                  ref={inputRef}
                  testID={wo_list_image_test_ids.wo_image_rename_input}
                  accessibilityLabel={wo_list_image_test_ids.wo_image_rename_input}
                  style={[styles.input, !!error && styles.inputError]}
                  value={name}
                  onChangeText={text => {
                    setName(text.replace(/[\r\n]+/g, ''));
                    if (error) setError('');
                  }}
                  blurOnSubmit
                  returnKeyType="done"
                  onSubmitEditing={handleSave}
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={255}
                  editable={!isSaving}

                  multiline
                  textAlignVertical="top"
                  placeholder="Enter file name"
                  placeholderTextColor={Colors.gray4}
                />
                {!!error && <Text style={styles.errorText}>{error}</Text>}
              </View>

              {/* Themed buttons, as on the other modals (header fill, tertiary
                  while pressed). */}
              <DynamicButtonGroup style={styles.buttonsRow}>
                <DynamicButton
                  testID={wo_list_image_test_ids.wo_image_rename_cancel}
                  title={Strings.CANCEL}
                  Icon={CloseRoundIcon}
                  btnSizeValue={ICON_SIZE}
                  onPress={handleClose}
                  disabled={isSaving}
                />
                <DynamicButton
                  testID={wo_list_image_test_ids.wo_image_rename_save}
                  title="Save"
                  Icon={SaveIcon}
                  btnSizeValue={ICON_SIZE}
                  onPress={handleSave}
                  loading={isSaving}
                />
              </DynamicButtonGroup>
              {/* OLD: white CustomButton pair
              <View style={WorkFlowModalStyles.buttons}>
                <CustomButton
                  testID={wo_list_image_test_ids.wo_image_rename_cancel}
                  btnStyle={[
                    WorkFlowModalStyles.customButtonEqpt(orientation),
                    isSaving && styles.disabledButton,
                  ]}
                  text={Strings.CANCEL}
                  textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                  onClick={handleClose}
                  SvgIcon={CloseMainIcon}
                  iconStyle={styles.svgIcon}
                />
                {isSaving ? (
                  <View
                    style={[
                      WorkFlowModalStyles.customButtonEqpt(orientation),
                      styles.disabledButton,
                    ]}>
                    <Text style={WorkFlowModalStyles.buttonText2(fontSize)}>
                      Saving...
                    </Text>
                    <ActivityIndicator
                      size="small"
                      color={Colors.black3}
                      style={styles.savingSpinner}
                    />
                  </View>
                ) : (
                  <CustomButton
                    testID={wo_list_image_test_ids.wo_image_rename_save}
                    btnStyle={WorkFlowModalStyles.customButtonEqpt(orientation)}
                    text="Save"
                    textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                    onClick={handleSave}
                    SvgIcon={SaveIcon}
                    iconStyle={styles.svgIcon}
                  />
                )}
              </View> */}
            </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AttachmentRenameModal;

const styles = StyleSheet.create({
  card: {
    paddingVertical: 12,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  // inputWrapper's marginTop already spaces the input from the bar.
  modalHeaderBar: {
    marginBottom: 0,
  },
  inputWrapper: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    minHeight: 40,
    maxHeight: 120,
  },
  inputError: {
    borderColor: Colors.red,
  },
  errorText: {
    color: Colors.red,
    fontSize: theme.fontSize.xs,
    marginTop: 4,
    fontFamily: theme.fontFamily.medium,
  },
  buttonsRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  disabledButton: {
    opacity: 0.5,
  },
  savingSpinner: {
    marginLeft: 6,
  },
  svgIcon: {
    height: 20,
    width: 20,
  },
});
