
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Keyboard,
  // ActivityIndicator, - the buttons use ButtonSpinner / ThemedPressable now.
  Platform,
  // Pressable
} from 'react-native';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_FLOW,
  notesTagsTypes,
} from '../../utils/constants';
import {theme} from '../../theme';
import {
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import {
  addMemoryBoardNoteAsync,
  deleteMemoryBoardNoteAsync,
  UpdateTransactionsForDelete,
} from '../../services/MemoryBoardNoteService';
import {SubNavigation} from '../../navigation/SubNavigation';
import {findAndRemoveIfExists} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
import db from '../../sqlDatabase/SqliteMainDb';
import {generateUuidGlobal} from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
// The action buttons are filled like web's buttons (tenant colour).
import ThemedPressable, {
  ButtonLabel,
  ButtonSpinner,
} from '../../components/atoms/ThemedPressable';
import {useRef} from 'react';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import SaveIcon from '../../assets/Images/save.svg';
import CloseRoundIcon from '../../assets/Images/CloseRound.svg';
import UserIcon from '../../assets/Images/user.svg';
import EquipmentIcon from '../../assets/Images/equipment.svg';
import WrenchIcon from '../../assets/Images/Wrench.svg';
import ClipboardIcon from '../../assets/Images/clipboard.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { aiFunction } from '../../components/AIModal/AiHandlers';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import AiEnableDisableHandler from '../../components/AIModal/AiEnadleDisableHandler';
import ModalHeader from '../../components/molecules/ModalHeader';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { getReadOnlyParams } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { memory_board_test_ids } from '../../utils/AutomationTestId';
import { getRolePermission } from '../../utils/rolePermissions';
import { workflowReferenceTypes } from '../workflow/WorkflowParent';

const MemoryBoardModalPreview = ({
  ModalVisible,
  handleModal,
  navigation,
  mBoardProps,
  preview,
  removeItem,
  workflowpreview,
  setIsInMemoryBoardState,
  removeInMemoryBoard,
  wodetails,
  eqptinfo,
  route,
  custtype,
  pageName,
  onRefresh,
  assignmentId,
  // Optional: the record's reference type when it is not the active workflow parent
  // (e.g. 110 for an estimate card in the list)
  referenceType,
}) => {
  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const canViewEquipmentDetails = getRolePermission('equipment.details.view');
  const custName = useWorkOrderListStore((state) => state.customersById[state.assignments[assignmentId]?.customerId]?.name);
  const updateWorkOrderField = useWorkOrderListStore(state => state.updateWorkOrderField);
  const {fontSize} = useFontSize();
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = useState({});
  const [loading, setLoading] = useState(false);
  const [isRemoveProgress, setisRemoveProgress] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const { subscribedPackages } = UseAppContext();

  const IsConnected = useIsConnected();
  const memoryPreviewNoteRef = useRef(null);
  // Stays true while the note input is meant to be focused. Only a button press
  // (cancel / clear) resets it, so a rotation-induced keyboard dismiss re-opens it.
  const keepKeyboardOpenRef = useRef(false);
  const isFirstOrientationRef = useRef(true);
  let orientation = HandleModeChange();
  const maxChars = 200;
  const remainingChars = maxChars - description?.length;
  const iconSizeValue = 20;
  const previewId = preview?.id ?? preview?.reference_id ?? preview?.equipment_id
    ?? preview?.work_order_id ?? mBoardProps?.sono ?? 'default';

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
        keepKeyboardOpenRef.current = true;
      },
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      },
    );
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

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

  const getMemoryInfoPreview = React.useCallback(
    async (referenceId, referenceType) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recent_view WHERE reference_id=? AND reference_type=?',
          [MathTruncHandler(referenceId), referenceType],
          async (_, results) => {
            if (results.rows.length > 0) {
              let memoryNoteDataPreview = [];
              for (let i = 0; i < results.rows.length; i++) {
                const valid = results.rows.item(i)?.note?.trim().length > 0 
                valid && memoryNoteDataPreview.push(results.rows.item(i));
              }
              let mNote = memoryNoteDataPreview[0];
              
              const descText = mNote?.note;
              setDescription(descText);
              setmemoryBoardNote(mNote);
            } else {
              /* empty */
            }
          },
          (_, error) => {},
        );
      });
    },
    [handleModal],
  );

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
      setAiLoading(false);
    }
  };

useEffect(() => {
    if (preview &&
       (preview?.reference_type === (referenceType ?? workflowReferenceTypes().parent) || preview?.type === 'WORKORDER')) {
      getMemoryInfoPreview(
        preview?.id ? preview.id : preview.reference_id,
        (referenceType ?? workflowReferenceTypes().parent),
      );
    } else if (preview &&
       (preview?.reference_type === workflowReferenceTypes().workflow || preview?.type === 'WORKFLOW')) {
      getMemoryInfoPreview(
        preview?.work_order_workflow_id
          ? preview?.work_order_workflow_id
          : preview?.reference_id,
        workflowReferenceTypes().workflow, //50
      );
    } else if (preview &&
       (preview?.reference_type === notesTagsTypes['equipment'] || preview?.equipment_id)) {
      getMemoryInfoPreview(preview.equipment_id, notesTagsTypes.equipment); //11
    } else if (preview &&
       (preview?.reference_type === notesTagsTypes['customer'] || preview?.type === 'CUSTOMER')) {
      getMemoryInfoPreview(preview?.reference_id, notesTagsTypes.customer); //10
    } else {
      return;
    }
  }, [preview, getMemoryInfoPreview, referenceType]);
  

  const clearDescription = () => {
    keepKeyboardOpenRef.current = false;
    memoryPreviewNoteRef.current?.blur();
    setDescription('');
  };

  const handlePress = React.useCallback(async (woId, recentViewId, uuidNo) => {
    recentViewId = MathTruncHandler(recentViewId);
    try {
      setisRemoveProgress(true);
      let res = await findAndRemoveIfExists(woId, recentViewId);
      if (res) {
        await deleteMemoryBoardNoteAsync(
          woId,
          recentViewId,
          IsConnected,
          uuidNo,
        );
        await UpdateTransactionsForDelete(recentViewId);
        setIsInMemoryBoardState;

        if (preview?.work_order_workflow_id) {
          removeInMemoryBoard(preview?.work_order_workflow_id);
        } else {
          removeItem(woId, recentViewId);
          preview?.reference_type === notesTagsTypes.work_order && updateWorkOrderField(MathTruncHandler(assignmentId), 'isRecentViewExist', false);
        }
        ModalVisible();
      } else {
        showMessageModal(Strings.MEMORYBOARDRECORDNOTEXIST);
      }
    } catch (error) {
      // Handle errors as needed
    }
    setisRemoveProgress(false);
  }, []);

  const editmbnote = async (memoryBoardNote, uuidNo) => {
    if (description.length !== 0 && description.trim() !== '') {
      setLoading(true);
      const EditInpObj = {
        view_type: memoryBoardNote?.view_type,
        reference_type: memoryBoardNote?.reference_type,
        reference_id: MathTruncHandler(memoryBoardNote?.reference_id),
        resolve: memoryBoardNote?.resolve,
        note: description,
        work_order_id: MathTruncHandler(memoryBoardNote?.work_order_id),
        recent_view_id: MathTruncHandler(memoryBoardNote?.recent_view_id),
      };
      const existed_uuid = memoryBoardNote?.uuid_id; 

      const result = await addMemoryBoardNoteAsync(EditInpObj, uuidNo, existed_uuid);

      if (result?.success) {
        if (pageName === 'MediaCenter') {
          onRefresh?.({
            ...result?.data,
            recent_view_note: description,
            // Assign the `note` field to `recent_view_note`
          });
        }
        setLoading(false);
        ModalVisible();
      } else {
        setLoading(false);
        showMessageModal(Strings.MEMORYBOARDEDITFAILED);
      }
    } else {
      showMessageModal(Strings.NOTEDESCEMPTY);
    }
  };

  const handleCancelButton = () => {
    keepKeyboardOpenRef.current = false;
    memoryPreviewNoteRef.current?.blur();
    setDescription('');
    ModalVisible();
  };

  const handleNavigateTo = async ({ to, screen, params }) => {
    const readOnlyParams = await getReadOnlyParams(subscribedPackages, params?.assignmentId, params?.sono);
    handleCancelButton();
    SubNavigation({ to, screen, params: { ...params, ...readOnlyParams }, navigation });
  };

  useEffect(() => {
    if (handleModal) {
      const timeout = setTimeout(() => {
        memoryPreviewNoteRef.current?.focus();
      }, 100);
      return () => { clearTimeout(timeout) };
    }
  }, [handleModal]);

  // Rotation dismisses the soft keyboard natively. Re-focus the input on
  // orientation change so the keyboard stays open; it only closes via a button
  // press (cancel / clear), which resets keepKeyboardOpenRef.
  useEffect(() => {
    if (isFirstOrientationRef.current) {
      isFirstOrientationRef.current = false;
      return;
    }
    if (handleModal && keepKeyboardOpenRef.current) {
      // On Android the input often stays internally "focused" after rotation, so
      // a plain focus() is a no-op and the keyboard never re-opens. Blur first to
      // reset that state, then re-focus to force the soft keyboard back up.
      memoryPreviewNoteRef.current?.blur();
      const timeout = setTimeout(() => {
        memoryPreviewNoteRef.current?.focus();
      }, 150);
      return () => { clearTimeout(timeout) };
    }
  }, [orientation, handleModal]);

  const RemoveFromMemoryBoardContent = ({fontSize}) => (
    <View style={styles.mboardView}>
      <ButtonLabel
        style={{
          fontSize: theme.fontSize.px13,
           fontFamily: theme.fontFamily.medium,
          color: Colors.black,
          letterSpacing: 0.5,
          flexShrink: 1,
        }}>
        {'Remove from Memory Board'}
      </ButtonLabel>
      <BlueMemoryBoardIcon style={{marginLeft: 4}} />
    </View>
  );

  const SaveButtonContent = ({fontSize, iconSizeValue}) => (
    <View style={styles.mboardView}>
      <ButtonLabel
        style={{
          fontSize: theme.fontSize.px13,
          fontFamily: theme.fontFamily.medium,
          color: Colors.black,
          letterSpacing: 0.5,
          flexShrink: 1,
        }}>
        {'Save'}
      </ButtonLabel>
      <SaveIcon
        width={iconSizeValue}
        height={iconSizeValue}
        style={{marginLeft: 4}}
      />
    </View>
  );

  const CancelButtonContent = ({fontSize, iconSizeValue}) => (
    <View style={styles.mboardView}>
      <ButtonLabel
        style={{
          fontSize: theme.fontSize.px13,
          fontFamily: theme.fontFamily.medium,
          color: Colors.black,
          letterSpacing: 0.5,
          flexShrink: 1,
        }}>
        {'Cancel'}
      </ButtonLabel>
      <CloseRoundIcon
        width={iconSizeValue}
        height={iconSizeValue}
        style={{marginLeft: 4}}
      />
    </View>
  );

  return (
    <Modal
      animationType={Strings.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}
      onRequestClose={clearDescription}>
      <KeyboardAvoidingView
        //  style={{flex: 1}}
        contentContainerStyle={{ flexGrow: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}
        keyboardVerticalOffset={0}
      >
      <View
        style={styles.modalfirst}>
        <View style={styles.centeredView}>
          <TouchableWithoutFeedback
            style={styles.settingsmodalView(orientation)}
            >
            <View
              pointerEvents={loading || aiLoading ? 'none' : 'auto'}
              style={{
                height: '100%',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              {(preview?.reference_type === (referenceType ?? workflowReferenceTypes().parent) || preview?.type === 'WORKORDER') && (
                <View
                  style={{
                    backgroundColor: 'white',
                    padding: 10, // Padding on all sides
                    borderRadius: 5,
                    width: orientation === Varaitions.LANDSCAPE ? '90%' : '96%', // Keeps width consistent
                    minHeight:
                      orientation === Varaitions.LANDSCAPE
                        ? WINDOWWIDTH * 0.3
                        : WINDOWHEIGHT * 0.35, // Ensures fixed height
                    marginVertical: isKeyboardVisible
                      ? orientation === Varaitions.LANDSCAPE
                        ? '0%'
                        : '25%'
                      : orientation === Varaitions.LANDSCAPE
                      ? '5%'
                      : '65%', // Controls vertical position
                    alignSelf: 'center', // Centers the modal
                    justifyContent: 'center', // Evenly distributes content
                  }}>
                  <ModalHeader
                    title={`${preview?.name ?? ''} #${
                      (preview?.interfacenumber
                        ? preview.interfacenumber
                        : preview?.interface_number
                          ? preview.interface_number
                          : preview?.id) ?? ''
                    }`}
                    numberOfLines={2}
                    right={
                      <AiEnableDisableHandler
                        isConnected={IsConnected}
                        aiLoading={aiLoading}
                        aiHandler={aiHandler}
                        handleCancelButton={handleCancelButton}
                        disabled={isRemoveProgress}
                        iconSizeValue={22}
                      />
                    }
                    inset={10}
                    radius={5}
                  />
                  {/* <View style={styles.settingstxtView}> */}
                  {/* <View */}
                  {/*   style={[ */}
                  {/*     styles.settingstxtView, */}
                  {/*     {borderTopLeftRadius: 5, borderTopRightRadius: 5}, */}
                  {/*   ]}> */}
                  {/*   <View style={styles.memoryBoardHeaderName}> */}
                  {/*     <Text style={styles.headertext(fontSize)} numberOfLines={2}> */}
                  {/*       {preview?.name} #{''} */}
                  {/*         {preview?.interfacenumber */}
                  {/*           ? preview.interfacenumber */}
                  {/*           : preview?.interface_number */}
                  {/*             ? preview.interface_number */}
                  {/*             : preview?.id} */}
                  {/*     </Text> */}
                  {/*   </View> */}
                  {/*   <View> */}
                  {/*     <AiEnableDisableHandler */}
                  {/*         isConnected={IsConnected} */}
                  {/*         aiLoading={aiLoading} */}
                  {/*         aiHandler={aiHandler} */}
                  {/*         handleCancelButton={handleCancelButton} */}
                  {/*         disabled={isRemoveProgress} */}
                  {/*         iconSizeValue={22} */}
                  {/*       /> */}
                  {/*   </View> */}
                  {/* </View> */}

                  <View>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: theme.fontFamily.medium,
                        fontSize: theme.fontSize.sm,
                        letterSpacing: theme.letterSpacing.tight,
                        color: Colors.Icon_black,
                      }}
                      numberOfLines={1}>
                      Note :{' '}
                      {preview?.desc ? preview?.desc : preview?.description}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.memorycontainer,
                      {
                        height: isKeyboardVisible
                          ? orientation === Varaitions.LANDSCAPE
                            ? '25%'
                            : '50%'
                          : '50%',
                      },
                    ]}>
                    <TextInput
                      testID={memory_board_test_ids.memory_board_preview_input(previewId)}
                      accessible={true}
                      accessibilityLabel={memory_board_test_ids.memory_board_preview_input(previewId)}
                      multiline
                      placeholder="Please enter description."
                      placeholderTextColor={Colors.gray3}
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={styles.noteInput}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>

                  <View style={styles.buttonsView}>
                    <View style={styles.removebtnView}>
                      <ThemedPressable
                        testID={memory_board_test_ids.memory_board_remove(previewId)}
                        accessible={true}
                        accessibilityLabel={memory_board_test_ids.memory_board_remove(previewId)}
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          handlePress(
                            preview?.work_order_id
                              ? preview?.work_order_id
                              : preview?.id,

                            preview?.recent_view_id
                              ? preview?.recent_view_id
                              : memoryBoardNote?.recent_view_id,

                            uuidNo,
                          );
                        }}
                        style={styles.secondbtn3}>
                        {isRemoveProgress === true ? (
                          <ButtonSpinner
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <RemoveFromMemoryBoardContent fontSize={fontSize} />
                        )}
                      </ThemedPressable>
                    </View>

                    <View>
                      <View style={styles.btnsView}>
                        {wodetails === true ? (
                          <ThemedPressable
                            testID={memory_board_test_ids.memory_board_cancel(previewId)}
                            accessible={true}
                            accessibilityLabel={memory_board_test_ids.memory_board_cancel(previewId)}
                            style={styles.newsecondbtn3}
                            onPress={handleCancelButton}>
                            <CancelButtonContent
                              fontSize={fontSize}
                              iconSizeValue={iconSizeValue}
                            />
                          </ThemedPressable>
                        ) : (
                          <ThemedPressable
                            testID={memory_board_test_ids.memory_board_open_link(previewId)}
                            accessible={true}
                            accessibilityLabel={memory_board_test_ids.memory_board_open_link(previewId)}
                            onPress={() => handleNavigateTo({
                              to: TOP_TABS_NAVIGATION,
                              screen: Strings.DETAILS,
                              params: {
                                sono: preview?.work_order_id ?? preview.id,
                                interfacenumber: preview.interface_number ?? preview?.interfacenumber,
                                custNo: preview.customer_id ?? preview?.Customer?.id,
                                customerName: preview?.customer_name || preview?.Customer?.name || custName,
                                customerDesc: preview?.note ?? preview?.description,
                                woName: preview?.name,
                                assignmentId: MathTruncHandler(preview?.assignment_id) ?? MathTruncHandler(preview?.assignmentId),
                              },
                            })}
                            disabled={isRemoveProgress}
                            style={styles.secondbtn}>
                            <View style={{flexDirection: 'row', flexShrink: 1}}>
                              <ButtonLabel style={styles.nameView(fontSize)}>
                                {'Open Work Order'}
                              </ButtonLabel>
                              <ClipboardIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={{marginLeft: 4}}
                              />
                            </View>
                          </ThemedPressable>
                        )}

                        <ThemedPressable
                          testID={memory_board_test_ids.memory_board_save(previewId)}
                          accessible={true}
                          accessibilityLabel={memory_board_test_ids.memory_board_save(previewId)}
                          style={styles.firstBtn}
                          disabled={loading || isRemoveProgress || aiLoading}
                          onPress={async () => {
                            const uuidNo = await generateUuidGlobal();
                            editmbnote(memoryBoardNote, uuidNo);
                          }}>
                          {loading ? (
                            <ButtonSpinner
                              size="small"
                              color={Colors.blue7}
                            />
                          ) : (
                            <SaveButtonContent
                              fontSize={fontSize}
                              iconSizeValue={iconSizeValue}
                            />
                          )}
                        </ThemedPressable>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {(preview?.reference_type === workflowReferenceTypes().workflow || preview?.type === 'WORKFLOW') && (
                <View
                  style={{
                    backgroundColor: 'white',
                    padding: 10, // Padding on all sides
                    borderRadius: 8,
                    width: orientation === Varaitions.LANDSCAPE ? '90%' : '96%', // Keeps width consistent
                    minHeight:
                      orientation === Varaitions.LANDSCAPE
                        ? WINDOWWIDTH * 0.3
                        : WINDOWHEIGHT * 0.4, // Ensures fixed height
                    marginVertical: isKeyboardVisible
                      ? orientation === Varaitions.LANDSCAPE
                        ? '0%'
                        : '25%'
                      : orientation === Varaitions.LANDSCAPE
                      ? '5%'
                      : '65%', // Controls vertical position
                    alignSelf: 'center', // Centers the modal
                    justifyContent: 'center', // Evenly distributes content
                  }}>
                  <ModalHeader
                    title={
                      (preview?.workflow_name
                        ? preview?.workflow_name
                        : preview?.label) ?? ''
                    }
                    numberOfLines={2}
                    right={
                      <AiEnableDisableHandler
                        isConnected={IsConnected}
                        aiLoading={aiLoading}
                        aiHandler={aiHandler}
                        handleCancelButton={handleCancelButton}
                        disabled={isRemoveProgress}
                        iconSizeValue={22}
                      />
                    }
                    inset={10}
                    radius={8}
                  />
                  {/* <View style={styles.settingstxtView}> */}
                  {/*   <View style={styles.memoryBoardHeaderName}> */}
                  {/*     <Text */}
                  {/*       style={styles.headertext(fontSize)} */}
                  {/*       numberOfLines={2}> */}
                  {/*       {preview?.workflow_name */}
                  {/*         ? preview?.workflow_name */}
                  {/*         : preview?.label} */}
                  {/*     </Text> */}
                  {/*   </View> */}
                  {/*     <View> */}
                  {/*       <AiEnableDisableHandler */}
                  {/*         isConnected={IsConnected} */}
                  {/*         aiLoading={aiLoading} */}
                  {/*         aiHandler={aiHandler} */}
                  {/*         handleCancelButton={handleCancelButton} */}
                  {/*         disabled={isRemoveProgress} */}
                  {/*         iconSizeValue={22} */}
                  {/*       /> */}
                  {/*     </View> */}
                  {/* </View> */}

                  <View>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: theme.fontFamily.medium,
                        fontSize: theme.fontSize.sm,
                        letterSpacing: theme.letterSpacing.tight,
                        color: Colors.Icon_black,
                      }}
                      numberOfLines={1}>
                      Description :{' '}
                      {preview?.desc ? preview?.desc : preview?.description}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.memorycontainer,
                      {
                        height:
                          orientation === Varaitions.LANDSCAPE
                            ? isKeyboardVisible
                              ? '25%'
                              : '50%'
                            : '50%',
                      },
                    ]}>
                    <TextInput
                      testID={memory_board_test_ids.memory_board_preview_input(previewId)}
                      accessible={true}
                      accessibilityLabel={memory_board_test_ids.memory_board_preview_input(previewId)}
                      multiline
                      placeholder="Please enter description."
                      placeholderTextColor={Colors.gray3}
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={styles.noteInput}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>

                  <View style={styles.buttonsView}>
                    <View style={styles.removebtnView}>
                      <ThemedPressable
                        testID={memory_board_test_ids.memory_board_remove(previewId)}
                        accessible={true}
                        accessibilityLabel={memory_board_test_ids.memory_board_remove(previewId)}
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          handlePress(
                            mBoardProps.sono
                              ? mBoardProps.sono
                              : preview?.work_order_id,

                            preview?.recent_view_id
                              ? preview?.recent_view_id
                              : memoryBoardNote?.recent_view_id,

                            uuidNo,
                          );
                        }}
                        style={styles.secondbtn3}>
                        {isRemoveProgress === true ? (
                          <ButtonSpinner
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <RemoveFromMemoryBoardContent fontSize={fontSize} />
                        )}
                      </ThemedPressable>
                    </View>

                    <View>
                      <View style={styles.btnsView}>
                        {workflowpreview === true ? (
                          <ThemedPressable
                            testID={memory_board_test_ids.memory_board_cancel(previewId)}
                            accessible={true}
                            accessibilityLabel={memory_board_test_ids.memory_board_cancel(previewId)}
                            style={styles.newsecondbtn3}
                            onPress={handleCancelButton}>
                            <CancelButtonContent
                              fontSize={fontSize}
                              iconSizeValue={iconSizeValue}
                            />
                          </ThemedPressable>
                        ) : (
                          <ThemedPressable
                            testID={memory_board_test_ids.memory_board_open_link(previewId)}
                            accessible={true}
                            accessibilityLabel={memory_board_test_ids.memory_board_open_link(previewId)}
                            style={styles.secondbtn}
                            onPress={() => handleNavigateTo({
                              to: TOP_TABS_NAVIGATION,
                              params: {
                                sono: preview?.work_order_id,
                                assignmentId: MathTruncHandler(preview?.assignment_id) ?? MathTruncHandler(preview?.assignmentId),
                                interfacenumber: preview?.interface_number,
                                custNo: preview?.customer_id,
                                customerName: preview?.customer_name,
                                customerDesc: preview?.desc,
                                cookies: '',
                                attachment: '',
                                woObject: '',
                                screen: WORK_FLOW,
                              },
                            })}>
                            <View style={{flexDirection: 'row', flexShrink: 1}}>
                              <ButtonLabel style={styles.nameView(fontSize)}>
                                {'Open WorkFlow'}
                              </ButtonLabel>
                              <WrenchIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={{marginLeft: 4}}
                              />
                            </View>
                          </ThemedPressable>
                        )}

                        <ThemedPressable
                          testID={memory_board_test_ids.memory_board_save(previewId)}
                          accessible={true}
                          accessibilityLabel={memory_board_test_ids.memory_board_save(previewId)}
                          style={styles.firstBtn}
                          onPress={async () => {
                            const uuidNo = await generateUuidGlobal();
                            editmbnote(memoryBoardNote, uuidNo);
                          }}>
                          {loading ? (
                            <ButtonSpinner
                              size="small"
                              color={Colors.blue7}
                            />
                          ) : (
                            <SaveButtonContent
                              fontSize={fontSize}
                              iconSizeValue={iconSizeValue}
                            />
                          )}
                        </ThemedPressable>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {(preview?.reference_type === notesTagsTypes['equipment'] || preview?.equipment_id) && (
                <View
                  style={{
                    backgroundColor: 'white',
                    padding: 10, // Padding on all sides
                    borderRadius: 8,
                    width: orientation === Varaitions.LANDSCAPE ? '90%' : '96%', // Keeps width consistent
                    minHeight:
                      orientation === Varaitions.LANDSCAPE
                        ? WINDOWWIDTH * 0.5
                        : WINDOWHEIGHT * 0.38, // Ensures fixed height
                    marginVertical: isKeyboardVisible
                      ? orientation === Varaitions.LANDSCAPE
                        ? '0%'
                        : '25%'
                      : orientation === Varaitions.LANDSCAPE
                      ? '-5%'
                      : '65%', // Controls vertical position
                    alignSelf: 'center', // Centers the modal
                    justifyContent: 'center', // Evenly distributes content
                  }}>
                  <ModalHeader
                    title={`${preview?.equipment_type ?? ''}/${
                      (preview?.manufacturer?.manufacturer_name
                        ? preview?.manufacturer?.manufacturer_name
                        : preview?.manufacturer_code) ?? ''
                    }`}
                    numberOfLines={2}
                    right={
                      <AiEnableDisableHandler
                        isConnected={IsConnected}
                        aiLoading={aiLoading}
                        aiHandler={aiHandler}
                        handleCancelButton={handleCancelButton}
                        disabled={isRemoveProgress}
                        iconSizeValue={22} // optional
                      />
                    }
                    inset={10}
                    radius={8}
                  />
                  {/* <View style={styles.settingstxtView}> */}
                  {/*   <View style={styles.memoryBoardHeaderName}> */}
                  {/*     <Text */}
                  {/*       style={styles.headertextid(fontSize)} */}
                  {/*       numberOfLines={2}> */}
                  {/*       {preview?.equipment_type}/ */}
                  {/*       {preview?.manufacturer?.manufacturer_name */}
                  {/*         ? preview?.manufacturer?.manufacturer_name */}
                  {/*         : preview?.manufacturer_code} */}
                  {/*     </Text> */}
                  {/*   </View> */}
                  {/* <View> */}
                  {/* <AiEnableDisableHandler */}
                  {/*   isConnected={IsConnected} */}
                  {/*   aiLoading={aiLoading} */}
                  {/*   aiHandler={aiHandler} */}
                  {/*   handleCancelButton={handleCancelButton} */}
                  {/*   disabled={isRemoveProgress} */}
                  {/*   iconSizeValue={22} // optional */}
                  {/* /> */}
                  {/* </View> */}
                  {/* </View> */}
                  <View style={{paddingHorizontal: 3}}>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: theme.fontFamily.medium,
                        fontSize: theme.fontSize.sm,
                        letterSpacing: theme.letterSpacing.tight,
                        color: Colors.Icon_black,
                      }}>
                      Model # : {preview?.model_number}
                    </Text>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: theme.fontFamily.medium,
                        fontSize: theme.fontSize.sm,
                        letterSpacing: theme.letterSpacing.tight,
                        color: Colors.Icon_black,
                      }}>
                      Serial # : {preview?.serial_number}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.memorycontainer,
                      {
                        height:
                          orientation === Varaitions.LANDSCAPE
                            ? isKeyboardVisible
                              ? '25%'
                              : '35%'
                            : '50%',
                      },
                    ]}>
                    <TextInput
                      testID={memory_board_test_ids.memory_board_preview_input(previewId)}
                      accessible={true}
                      accessibilityLabel={memory_board_test_ids.memory_board_preview_input(previewId)}
                      multiline
                      placeholder="Please enter description."
                      placeholderTextColor={Colors.gray3}
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={styles.noteInput}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>
                  <View style={styles.buttonsView}>
                    <View style={styles.removebtnView}>
                      <ThemedPressable
                        testID={memory_board_test_ids.memory_board_remove(previewId)}
                        accessible={true}
                        accessibilityLabel={memory_board_test_ids.memory_board_remove(previewId)}
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          handlePress(
                            mBoardProps?.sono,
                            preview?.recent_view_id
                              ? preview?.recent_view_id
                              : memoryBoardNote?.recent_view_id,
                            uuidNo,
                          );
                        }}
                        style={styles.secondbtn3}>
                        {isRemoveProgress === true ? (
                          <ButtonSpinner
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <RemoveFromMemoryBoardContent fontSize={fontSize} />
                        )}
                      </ThemedPressable>
                    </View>

                    <View style={styles.btnsView}>
                      {eqptinfo === true ? (
                        <ThemedPressable
                          testID={memory_board_test_ids.memory_board_cancel(previewId)}
                          accessible={true}
                          accessibilityLabel={memory_board_test_ids.memory_board_cancel(previewId)}
                          style={styles.newsecondbtn3}
                          onPress={handleCancelButton}>
                          <CancelButtonContent
                            fontSize={fontSize}
                            iconSizeValue={iconSizeValue}
                          />
                        </ThemedPressable>
                      ) : canViewEquipmentDetails ? (
                        <ThemedPressable
                          testID={memory_board_test_ids.memory_board_open_link(previewId)}
                          accessible={true}
                          accessibilityLabel={memory_board_test_ids.memory_board_open_link(previewId)}
                          onPress={() => {
                            navigation.navigate(
                              Strings.TOP_EQUIP_TABS_NAVIGATION,
                              {
                                screen: Strings.EQUIPMENT_INFO,
                                params: {
                                  equipmentName: preview?.equipment_name,
                                  equipmentId: preview?.equipment_id,
                                  id: preview?.equipment_id,
                                  equipObj: preview,
                                  editable: false,
                                  route: route,
                                  custNo: preview?.customer_id,
                                  sono: mBoardProps?.sono,
                                  mBoardProps,
                                  status: 'To Do',
                                  pageName: route?.params?.pageName,
                                  from_screen: Strings.FILEROOM,
                                  interfacenumber: mBoardProps?.interfacenumber,
                                  customerDesc: mBoardProps?.customerDesc,
                                  custName: mBoardProps?.customerName,
                                  WoData: mBoardProps?.WoData,
                                  assignmentId: mBoardProps?.assignmentId,
                                },
                              },
                            );
                            handleCancelButton();
                          }}
                          style={styles.secondbtn}>
                          <View style={{flexDirection: 'row', flexShrink: 1}}>
                            <ButtonLabel style={styles.nameView(fontSize)}>
                              {'Open Equipment'}
                            </ButtonLabel>
                            <EquipmentIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{marginLeft: 4}}
                            />
                          </View>
                        </ThemedPressable>
                      ) : null}

                      <ThemedPressable
                        testID={memory_board_test_ids.memory_board_save(previewId)}
                        accessible={true}
                        accessibilityLabel={memory_board_test_ids.memory_board_save(previewId)}
                        style={styles.firstBtn}
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          editmbnote(memoryBoardNote, uuidNo);
                        }}>
                        {loading ? (
                          <ButtonSpinner
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <SaveButtonContent
                            fontSize={fontSize}
                            iconSizeValue={iconSizeValue}
                          />
                        )}
                      </ThemedPressable>
                    </View>
                  </View>
                </View>
              )}

              {(preview?.reference_type === notesTagsTypes['customer'] || preview?.type === 'CUSTOMER') && (
                <View
                  style={{
                    backgroundColor: 'white',
                    padding: 10, // Padding on all sides
                    borderRadius: 8,
                    width: orientation === Varaitions.LANDSCAPE ? '90%' : '96%', // Keeps width consistent
                    minHeight:
                      orientation === Varaitions.LANDSCAPE
                        ? WINDOWWIDTH * 0.5
                        : WINDOWHEIGHT * 0.38, // Ensures fixed height
                    marginVertical: isKeyboardVisible
                      ? orientation === Varaitions.LANDSCAPE
                        ? '0%'
                        : '25%'
                      : orientation === Varaitions.LANDSCAPE
                      ? '5%'
                      : '65%', // Controls vertical position
                    alignSelf: 'center', // Centers the modal
                    justifyContent: 'center', // Evenly distributes content
                  }}>
                  <ModalHeader
                    title={
                      (preview?.customer_name
                        ? preview?.customer_name
                        : preview?.name) ?? ''
                    }
                    numberOfLines={2}
                    right={
                      <AiEnableDisableHandler
                        isConnected={IsConnected}
                        aiLoading={aiLoading}
                        aiHandler={aiHandler}
                        handleCancelButton={handleCancelButton}
                        disabled={isRemoveProgress}
                        iconSizeValue={22} // optional
                      />
                    }
                    inset={10}
                    radius={8}
                  />
                  {/* <View style={styles.settingstxtView}> */}
                  {/*   <View style={styles.memoryBoardHeaderName}> */}
                  {/*     <Text */}
                  {/*       style={styles.headertext(fontSize)} */}
                  {/*       numberOfLines={2}> */}
                  {/*       {preview?.customer_name */}
                  {/*         ? preview?.customer_name */}
                  {/*         : preview?.name} */}
                  {/*     </Text> */}
                  {/*   </View> */}

                  {/* <View> */}
                  {/*  <AiEnableDisableHandler */}
                  {/*    isConnected={IsConnected} */}
                  {/*    aiLoading={aiLoading} */}
                  {/*    aiHandler={aiHandler} */}
                  {/*    handleCancelButton={handleCancelButton} */}
                  {/*    disabled={isRemoveProgress} */}
                  {/*    iconSizeValue={22} // optional */}
                  {/*  /> */}
                  {/*  </View> */}
                  {/*  </View> */}
                  <View>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: theme.fontFamily.medium,
                        fontSize: theme.fontSize.sm,
                        letterSpacing: theme.letterSpacing.tight,
                        color: Colors.Icon_black,
                      }}>
                      Customer # : {preview?.reference_id}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        marginRight: 10,
                        fontFamily: theme.fontFamily.medium,
                        fontSize: theme.fontSize.sm,
                        letterSpacing: theme.letterSpacing.tight,
                        color: Colors.Icon_black,
                      }}>
                      Address : {preview?.address}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.memorycontainer,
                      {
                        height:
                          orientation === Varaitions.LANDSCAPE
                            ? isKeyboardVisible
                              ? '20%'
                              : '35%'
                            : '50%',
                      },
                    ]}>
                    <TextInput
                      testID={memory_board_test_ids.memory_board_preview_input(previewId)}
                      accessible={true}
                      accessibilityLabel={memory_board_test_ids.memory_board_preview_input(previewId)}
                      multiline
                      placeholder="Please enter description."
                      placeholderTextColor={Colors.gray3}
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={styles.noteInput}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>

                  <View style={styles.buttonsView}>
                    <View style={styles.removebtnView}>
                      <ThemedPressable
                        testID={memory_board_test_ids.memory_board_remove(previewId)}
                        accessible={true}
                        accessibilityLabel={memory_board_test_ids.memory_board_remove(previewId)}
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          handlePress(
                            0,
                            preview?.recent_view_id
                              ? preview?.recent_view_id
                              : memoryBoardNote?.recent_view_id,
                            uuidNo,
                          );
                        }}
                        style={styles.secondbtn3}>
                        {isRemoveProgress === true ? (
                          <ButtonSpinner
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <RemoveFromMemoryBoardContent fontSize={fontSize} />
                        )}
                      </ThemedPressable>
                    </View>

                    <View style={styles.btnsView}>
                      {custtype === true ? (
                        <ThemedPressable
                          testID={memory_board_test_ids.memory_board_cancel(previewId)}
                          accessible={true}
                          accessibilityLabel={memory_board_test_ids.memory_board_cancel(previewId)}
                          style={styles.newsecondbtn3}
                          onPress={handleCancelButton}>
                          <CancelButtonContent
                            fontSize={fontSize}
                            iconSizeValue={iconSizeValue}
                          />
                        </ThemedPressable>
                      ) : canViewCustomerDetails ? (
                        <ThemedPressable
                          testID={memory_board_test_ids.memory_board_open_link(previewId)}
                          accessible={true}
                          accessibilityLabel={memory_board_test_ids.memory_board_open_link(previewId)}
                          onPress={() => {
                            navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                              screen: 'INFO_CUSTOMER',
                              custItem: preview?.reference_id,
                              wonum: preview?.work_order_id,
                              status: 'To Do',
                              interfacenumber: preview?.work_order_id,
                              custName: preview?.customer_name,
                              from_screen: Strings.FILEROOM,
                              assignmentId: preview?.assignment_id,
                            });
                            handleCancelButton();
                          }}
                          style={styles.secondbtn}>
                          <View style={{flexDirection: 'row', flexShrink: 1}}>
                            <ButtonLabel style={styles.nameView(fontSize)}>
                              {'Open Customer'}
                            </ButtonLabel>
                            <UserIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{marginLeft: 4}}
                            />
                          </View>
                        </ThemedPressable>
                      ) : null}

                      <ThemedPressable
                        testID={memory_board_test_ids.memory_board_save(previewId)}
                        accessible={true}
                        accessibilityLabel={memory_board_test_ids.memory_board_save(previewId)}
                        style={styles.firstBtn}
                        disabled={aiLoading}
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          editmbnote(memoryBoardNote, uuidNo);
                        }}>
                        {loading ? (
                          <ButtonSpinner
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <SaveButtonContent
                            fontSize={fontSize}
                            iconSizeValue={iconSizeValue}
                          />
                        )}
                      </ThemedPressable>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </View>
      </KeyboardAvoidingView>
       {messageModalVisible && (<ShowMessageModal
        handleMessageModal={() => {
          setMessageModalVisible(false);
          setShowMessage('');
        }}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
        multipleActions={false}
        primaryResponseButton={Strings.BTNPOSITIVE}
      />)}
    </Modal>
    
  );
};

export default MemoryBoardModalPreview;
const styles = StyleSheet.create({
  modalfirst: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 49) / 100
        : WINDOWHEIGHT,
    width: '100%',
    flex: 1,
    backgroundColor: Colors.searchbgColor,
  }),
  mboardView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // Button labels wrap inside the button at large text.
    flexShrink: 1,
  },
  nameView: fontSize => ({
    fontSize: theme.fontSize.px13,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    letterSpacing: 0.5,
    flexShrink: 1,
  }),
  headertext: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    // maxWidth: 250,
    fontFamily: theme.fontFamily.bold,
  }),
  headertextid: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    // paddingHorizontal: 3,
    // maxWidth: 250,
    fontFamily: theme.fontFamily.bold,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'flex-start',
    // width: '100%',
    // paddingTop: 8,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the card padding (10) so the red bar runs edge to edge.
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: orientation === Varaitions.LANDSCAPE ? '40%' : 'auto',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '100%',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
    overflow: 'hidden',
  }),
  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },

  memorycontainer: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    marginTop: 5,
    // height: '50%',
    minWidth: '96%',
  },

  btnsView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 6,
  },
  removebtnView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
    width: '95%',
    alignSelf: 'center',
  },
  firstBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    minHeight: 35,
    width: '48%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  secondbtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    minHeight: 35,
    width: '48%',
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  secondbtn3: {
    flexDirection: FlexProps.DIRECTIONROW,
    minHeight: 35,
    width: '70%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderBottomWidth: 3,
    // backgroundColor: Colors.searchbgColor,
  },
  newsecondbtn3: {
    flexDirection: FlexProps.DIRECTIONROW,
    minHeight: 35,
    width: '50%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderBottomWidth: 3,
  },
  // Fills the box so the remaining count sits on its bottom edge.
  noteInput: {
    flex: 1,
    paddingLeft: 10,
    color: Colors.black,
    textAlignVertical: 'top',
  },
  // In flow under the input rather than floating over the typed text.
  remainingCount: {
    alignSelf: 'flex-end',
    marginBottom: 6,
    marginRight: 10,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    fontFamily: theme.fontFamily.regular,
  },
  memoryBoardHeaderName: {
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
  },
  buttonsView: {
    paddingBottom: 5
  }
});
