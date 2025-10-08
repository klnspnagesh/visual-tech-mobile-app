import React,{useRef} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { notesTagsTypes, Varaitions, ViewType } from '../../utils/constants';
import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import { HandleModeChange } from '../../utils/OrientationChange';
import { addMemoryBoardNoteAsync } from '../../services/MemoryBoardNoteService';

import { findByRecordeRcentViewExists } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { useFontSize } from '../../components/FontSizeContext';
import { generateUuidGlobal } from '../../services/Uuid';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
 import MoleculeIcon from '../../assets/Images/Molecule.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { aiFunction } from '../../components/AIModal/AiHandlers';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import useIsConnected from '../../components/atoms/useIsConnected';

const AddMemoryBoardNote = ({
  ModalVisible,
  handleModal,
  mBoardProps,
  workflow,
  customer,
  EQUIPMENTINFO,
  EQUIPMENTID,
  setIsInMemoryBoardState,
  savePushInMemoryBoard,
}) => {
  const { fontSize, iconSize } = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
    const [showMessage, setShowMessage] = React.useState('');
    const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const [aiLoading, setAiLoading] = React.useState(false);

    

  const memoryNoteRef = useRef(null);
  const handleChange = text => {
    if (text.length > 200) {
      text = text.slice(0, 200);
      setDescription(text);
      setDescriptionError(true);
      Alert.alert(
        'Character Limit Exceeded',
        'You can only enter up to 200 characters.',
      );
    } else {
      setDescription(text);
      setDescriptionError(false);
    }
  };

  React.useEffect(() => {
    if (handleModal) {
      const timeout = setTimeout(() => {
        memoryNoteRef.current?.focus();
      }, 100); // slight delay to ensure modal is mounted
      return () => clearTimeout(timeout);
    }
  }, [handleModal]);

  const saveMemoryBoardNote = async uuidNo => {
    try {
      if (description.trim() !== '') {
        setLoading(true);
        let InpObj = {};

        if (EQUIPMENTINFO) {
          InpObj = {
            view_type: ViewType.MEMORY_BOARD,
            reference_type: notesTagsTypes.equipment,
            reference_id: MathTruncHandler(EQUIPMENTID),
            resolve: 1,
            note: description,
            work_order_id: MathTruncHandler(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (workflow) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: notesTagsTypes?.work_order_work_flow,
            reference_id: MathTruncHandler(mBoardProps.workflowId),
            resolve: 1,
            note: description,
            work_order_id: MathTruncHandler(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (customer) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: notesTagsTypes?.customer,
            reference_id: MathTruncHandler(mBoardProps.sono),
            resolve: 1,
            note: description,
            work_order_id: 0,
            recent_view_id: 0,
          };
        } else {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: notesTagsTypes.work_order,
            reference_id: MathTruncHandler(mBoardProps.sono),
            resolve: 1,
            note: description,
            work_order_id: MathTruncHandler(mBoardProps.sono),
            recent_view_id: 0,
          };
        }

        const flag = await findByRecordeRcentViewExists(
          InpObj?.view_type,
          InpObj?.reference_id,
          InpObj?.reference_type,
          InpObj?.work_order_id,
        );
        if (!flag) {
          const result = await addMemoryBoardNoteAsync(InpObj, uuidNo);

          if (result?.success) {
            !workflow && setIsInMemoryBoardState();
            workflow && savePushInMemoryBoard(InpObj?.reference_id);
            setDescription('');
            setLoading(false);
            ModalVisible(false);
          } else {
            Alert.alert(
              'Error',
              'Failed to add memory board note. Backend server return false.',
            );
          }
        } else {
          Alert.alert('Warning', 'This memory board note already exists.');
        }
      } else {
        setDescriptionError(true);
        Alert.alert('Error', 'Please enter a description.');
      }
    } catch (error) {
      setLoading(false);
    }
  };

  const clearDescription = () => {
    Keyboard.dismiss();
    setTimeout(() => {
      setDescription('');
    },150)
  };

const isConnected = useIsConnected();

  const aiHandler = async () => {
    const trimmedDescription = description.slice(0, 200);
    try {
      Keyboard.dismiss(); // ✅ hide keyboard
      setAiLoading(true); // ✅ start loader
      const response = await aiFunction(
        trimmedDescription,
        setMessageModalVisible,
        setShowMessage
      );
      setDescription(response.slice(0, 200));
    } catch (error) {
      console.error(error);
    } finally {
      setAiLoading(false); // ✅ stop loader
    }
  };


  const handleCancelButton = () => {
    Keyboard.dismiss();
    setTimeout(() => {
      setDescription('');
      ModalVisible();
    },150)
  };
  const maxChars = 200;
  const remainingChars = maxChars - description.length;
  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(20, iconSize);
  return (
 <>
      <Modal
        animationType={Strings.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}
        style={{flex: 1,}}
        onRequestClose={clearDescription}>
                <KeyboardAvoidingView
             style={{flex: 1}}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
             >
                  <TouchableWithoutFeedback onPress={Keyboard.dismiss}>

        <TouchableOpacity
          onPress={handleCancelButton}
          style={styles.modalfirst}
          disabled={loading || aiLoading}>
          <View style={styles.centeredView}>
              <View
                style={styles.settingsmodalView(orientation)}
                pointerEvents={loading === true || aiLoading === true ? 'none' : 'auto'}>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text="Add Memory Board Note"
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                    {isConnected &&
                        <View>
                          {aiLoading ? (
                            <ActivityIndicator size="small" color={Colors.blue7} />
                          ) : (
                            <TouchableOpacity onPress={aiHandler}testID='aiMemory'>
                              <MoleculeIcon width={iconSizeValue} height={iconSizeValue} />
                            </TouchableOpacity>)}
                        </View>
                    }
                    <TouchableOpacity onPress={handleCancelButton}>
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                    </TouchableOpacity>
                  </View>
                  </View>

                  {/* Note Label */}
                  <Text
                    style={{
                      marginRight: 10,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      letterSpacing: LettersSpacing.NORMAL,
                      color: Colors.Icon_black,
                    }}
                  >
                    Note :
                  </Text>

                {/* Text Input */}
                <View style={styles.memorycontainer}>
                  <TextInput
                    multiline
                    placeholder="Please enter description."
                    value={description}
                    onChangeText={handleChange}
                    ref={memoryNoteRef}
                    style={{ color: Colors.black }}
                  />
                  <Text style={styles.remainingCount}>
                    {remainingChars}/{maxChars}
                  </Text>
                </View>

                  {/* Buttons */}
                  <View style={styles.buttons}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={handleCancelButton}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={styles.buttonText2(fontSize)}>{Strings.CANCEL}</Text>
                        <CloseMainIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={async () => {
                        const uuidNo = await generateUuidGlobal();
                        saveMemoryBoardNote(uuidNo);
                      }}
                      disabled={loading || aiLoading}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {loading ? (
                          <ActivityIndicator
                            size="small"
                            color={Colors.blue7}
                            style={{ marginRight: 5 }}
                          />
                        ) : (
                          <>
                            <Text style={styles.buttonText(fontSize)}>
                              {Strings.SAVE}
                            </Text>
                            <SaveIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                            />
                          </>
                        )}
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              </TouchableOpacity>
              </TouchableWithoutFeedback>
            </KeyboardAvoidingView>

    {/* Optional: Additional modals */}
    {messageModalVisible && (
      <ShowMessageModal
        handleMessageModal={() => {
          setMessageModalVisible(false);
          setShowMessage('');
        }}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
      />
    )}
  </Modal>
</>

  );
};

export default AddMemoryBoardNote;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    backgroundColor: Colors.modalbgColor,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // The background shade
    justifyContent: 'center',
    alignItems: 'center',
  },

  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: orientation === Varaitions.LANDSCAPE ? '90%' : '40%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '95%',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    overflow: 'hidden',
  }),
  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  memorycontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    height: '70%',
  },
  saveButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
  },
  cancelButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  }),

  textInput: {
    // margin: 8,
    paddingLeft: 10,
    paddingRight: 10,
    paddingBottom: 14,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: 14,
    // textAlignVertical: 'top',
  },

  remainingCount: {
    position: 'absolute',
    bottom: 6,
    right: 10,
    fontSize: 12,
    color: Colors.gray3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
});
