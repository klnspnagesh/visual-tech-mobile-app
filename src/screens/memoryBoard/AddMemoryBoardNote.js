import React,{useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TextInput,
  Platform,
  Keyboard,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { notesTagsTypes, Varaitions, ViewType } from '../../utils/constants';
import {theme} from '../../theme';
import {
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Colors from '../../utils/Colors';
// import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import { HandleModeChange } from '../../utils/OrientationChange';
import { addMemoryBoardNoteAsync } from '../../services/MemoryBoardNoteService';
import { findByRecordeRcentViewExists } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
// import { useFontSize } from '../../components/FontSizeContext';
import { generateUuidGlobal } from '../../services/Uuid';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { aiFunction } from '../../components/AIModal/AiHandlers';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import useIsConnected from '../../components/atoms/useIsConnected';
import AiEnableDisableHandler from '../../components/AIModal/AiEnadleDisableHandler';
import DynamicButton from '../../components/DynamicButton';
import { isTablet } from '../../utils/Responsive';
import { workflows_test_ids, memory_board_test_ids } from '../../utils/AutomationTestId';
import { isEstimateParent, workflowReferenceTypes } from '../workflow/WorkflowParent';
import ModalHeader from '../../components/molecules/ModalHeader';
 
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
  // Optional: the record's reference type when it is not the active workflow parent
  // (e.g. 110 for an estimate card in the list). Estimate rows carry no work order.
  referenceType,
}) => {
  const parentReferenceType = referenceType ?? workflowReferenceTypes().parent;
  const isEstimateRecord = isEstimateParent() || referenceType === notesTagsTypes.estimate;
  // const { fontSize } = useFontSize();
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
 
  const isConnected = useIsConnected();
  const memoryNoteRef = useRef(null);
  const orientation = HandleModeChange();
  const iconSizeValue = 20;
 
  const maxChars = 200;
  const remainingChars = maxChars - description.length;
  const noteId = mBoardProps?.sono ?? mBoardProps?.workflowId ?? 'default';
 
  useEffect(() => {
    const show = Keyboard.addListener(
      'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
 
    const hide = Keyboard.addListener(
      'keyboardDidHide',
      () => setKeyboardVisible(false)
    );
 
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
 
 
  useEffect(() => {
    if (handleModal) {
      setTimeout(() => {
        memoryNoteRef.current?.focus();
      }, 100);
    }
  }, [handleModal]);
 
 
  const showMessageModal = message => {
    setShowMessage(message);
    setMessageModalVisible(true);
  };

  const handleChange = text => {
    if (text.length > 200) {
      text = text.slice(0, 200);
      setDescription(text);
      setDescriptionError(true);
      showMessageModal(Strings.MEMORYBOARDCHARLIMIT);
    } else {
      setDescription(text);
      setDescriptionError(false);
    }
  };
 
 
 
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
            work_order_id: isEstimateParent() ? 0 : MathTruncHandler(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (workflow) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: workflowReferenceTypes().workflow,
            reference_id: MathTruncHandler(mBoardProps.workflowId),
            resolve: 1,
            note: description,
            // estimate memory board rows carry no work order (reference_type 112 says what they are on)
            work_order_id: isEstimateParent() ? 0 : MathTruncHandler(mBoardProps.sono),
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
            reference_type: parentReferenceType,
            reference_id: MathTruncHandler(mBoardProps.sono),
            resolve: 1,
            note: description,
            work_order_id: isEstimateRecord ? 0 : MathTruncHandler(mBoardProps.sono),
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
            setLoading(false);
            showMessageModal(Strings.MEMORYBOARDADDFAILED);
          }
        } else {
          setLoading(false);
          showMessageModal(Strings.MEMORYBOARDNOTEEXISTS);
        }
      } else {
        setDescriptionError(true);
        showMessageModal(Strings.MEMORYBOARDDESCEMPTY);
      }
    } catch (error) {
      setLoading(false);
    }
  };
 
  const clearDescription = () => {
    memoryNoteRef?.current?.blur();
    setDescription('');
  };
 
 
 
  const aiHandler = async () => {
    const trimmedDescription = description.slice(0, 200);
    try {
      Keyboard.dismiss();
      setAiLoading(true);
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
    memoryNoteRef?.current.blur();
    setDescription('');
    ModalVisible();
  };
 
 
 
  return (
    <Modal
      transparent
      supportedOrientations={['portrait','landscape']}
      visible={handleModal}
    >
      <View style={styles.fullScreenOverlay}>
        <KeyboardAvoidingView
          style={{flex:1}}
          behavior={keyboardVisible && 'padding'}
        >
 
          <View style={styles.modalBackground}>
            <View style={styles.centeredView(orientation)}>
              <View style={styles.settingsmodalView(orientation)}
                pointerEvents={ loading || aiLoading ? 'none' : 'auto'}>
                {/* HEADER */}
 
                <ModalHeader
                  title="Add Memory Board Note"
                  right={
                    <AiEnableDisableHandler
                      isConnected={isConnected}
                      aiLoading={aiLoading}
                      aiHandler={aiHandler}
                      handleCancelButton={handleCancelButton}
                      iconSizeValue={22}
                    />
                  }
                  inset={10}
                  radius={10}
                />
                {/* <View style={styles.settingstxtView}> */}
                  {/* <View style={styles.headerTitle}> */}
                    {/* <CustomText */}
                      {/* txtStyle={styles.headertext(fontSize)} */}
                      {/* text="Add Memory Board Note" */}
                    {/* /> */}
                  {/* </View> */}
                  {/* <AiEnableDisableHandler */}
                    {/* isConnected={isConnected} */}
                    {/* aiLoading={aiLoading} */}
                    {/* aiHandler={aiHandler} */}
                    {/* handleCancelButton={handleCancelButton} */}
                    {/* iconSizeValue={22} */}
                  {/* /> */}
                {/* </View> */}
 
                <Text style={styles.label}>
                  Note :
                </Text>
 
 
                <View style={styles.memorycontainer(orientation)}>
                  <TextInput
                    testID={memory_board_test_ids.memory_board_add_note_input(noteId)}
                    accessible={true}
                    accessibilityLabel={memory_board_test_ids.memory_board_add_note_input(noteId)}
                    multiline
                    ref={memoryNoteRef}
                    value={description}
                    onChangeText={handleChange}
                    placeholder="Please enter description"
                    placeholderTextColor={Colors.gray3}
                    style={styles.input}
                  />
                  <Text style={styles.remaining}>
                    {remainingChars}/{maxChars}
                  </Text>
                </View>
 
                <View style={styles.buttons}>
                 
                  <DynamicButton
                  testID={memory_board_test_ids.memory_board_add_note_cancel(noteId)}
                  accessible={true}
                  accessibilityLabel={memory_board_test_ids.memory_board_add_note_cancel(noteId)}
                  title={Strings.CANCEL}
                  Icon={CloseMainIcon}
                  btnSizeValue={iconSizeValue}
                  onPress={handleCancelButton}
                  disabled={loading}

                />
                <DynamicButton 
                testID = {workflows_test_ids.workflow_memory_board_save_button}
                  accessible={true}
                  accessibilityLabel={workflows_test_ids.workflow_memory_board_save_button}
                  title={Strings.SAVE}
                  Icon={SaveIcon}
                  btnSizeValue={iconSizeValue}
                 onPress={async () => {
                      const uuidNo = await generateUuidGlobal();
                      saveMemoryBoardNote(uuidNo);
                    }}
                     disabled={loading}
                     loading={loading}
               
                />
                </View>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
        {messageModalVisible && (
          <ShowMessageModal
            handleMessageModal={() => {
              setMessageModalVisible(false);
              setShowMessage('');
            }}
            messageModalVisible={messageModalVisible}
            showMessage={showMessage}
            multipleActions={false}
            primaryResponseButton={Strings.BTNPOSITIVE}
          />
        )}

      </View>

    </Modal>
 
  );
 
};
 
export default AddMemoryBoardNote;
 
 
 
const styles = StyleSheet.create({
 
  fullScreenOverlay: {
    position:'absolute',
    top:0,
    left:0,
    right:0,
    bottom:0,
    backgroundColor:Colors.modalbgColor,
  },
 
  modalBackground:{
    flex:1,
    justifyContent:'center',
    alignItems:'center',
  },
 
  centeredView:orientation=>({
    width:'100%',
    alignItems:'center',
    justifyContent:'center',
    // paddingVertical:
    //   orientation===Varaitions.LANDSCAPE?10:20,
  }),
 
  settingsmodalView:orientation=>({
    width:
      orientation===Varaitions.LANDSCAPE
        ?'75%'
        :'95%',
    backgroundColor:Colors.white,
    borderRadius:10,
    padding:10,
  }),

  

  settingstxtView:{
    flexDirection:'row',
    justifyContent:'space-between',
    alignItems:'center',
    minHeight:25,
    overflow:'hidden',
    // paddingHorizontal:8,
    // backgroundColor:Colors.modalHeaderBg,
    // Cancel the card padding so the red bar runs edge to edge.
    marginTop:-10,
    marginHorizontal:-10,
    marginBottom:8,
    paddingHorizontal:12,
    paddingVertical:8,
    borderTopLeftRadius:10,
    borderTopRightRadius:10,
  },
  headerTitle:{flexShrink:1},

  headertext:fontSize=>({
    fontSize:theme.fontSize.sm,
    fontFamily:theme.fontFamily.bold,
    // color:Colors.modalHeaderText,
  }),
 
  label:{
    // marginTop:5,
    fontFamily:theme.fontFamily.medium,
  },
 
  memorycontainer:orientation=>({
    borderWidth:1,
    borderRadius:8,
    marginTop:5,
    borderColor:'gray',
    minHeight:orientation===Varaitions.LANDSCAPE ? (isTablet() ? 140 : 90) : (isTablet() ? 220 : 160),
  }),
 
input: {
  flex: 1,
  padding: 5,
  textAlignVertical: 'top', // 👈 important
  color: Colors.black,
},
  // In flow under the input rather than floating over the typed text.
  remaining:{
    alignSelf:'flex-end',
    marginRight:5,
    marginBottom:5,
    color: Colors.black,
  },
 
  buttons:{
    flexDirection:'row',
    justifyContent:'space-between',
    paddingVertical:10,
  },
 
  saveButton:{
    flex:1,
    marginLeft:4,
    height:37,
    borderWidth:1,
    borderBottomWidth:3,
    borderRadius:8,
    flexDirection:'row',
    justifyContent:'center',
    alignItems:'center',
  },
  cancelButton:{
    flex:1,
    marginRight:4,
    height:37,
    borderBottomWidth:3,
    borderWidth:1,
    borderRadius:8,
    flexDirection:'row',
    justifyContent:'center',
    alignItems:'center',
  },
  buttonText: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.black,
    color: Colors.black,
    letterSpacing: theme.letterSpacing.wider,
  }),
  buttonText2: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.black,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  }),
}); 