import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  StyleSheet,
  TextInput,
  Alert,
  Keyboard,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
} from 'react-native';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_FLOW,
  notesTagsTypes,
} from '../../utils/constants';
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
import Strings from '../../utils/Strings';
import { HandleModeChange } from '../../utils/OrientationChange';
import {
  addMemoryBoardNoteAsync,
  deleteMemoryBoardNoteAsync,
  UpdateTransactionsForDelete,
} from '../../services/MemoryBoardNoteService';
import { SubNavigation } from '../../navigation/SubNavigation';
import { findAndRemoveIfExists } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { useFontSize } from '../../components/FontSizeContext';
import db from '../../sqlDatabase/SqliteMainDb';
import { generateUuidGlobal } from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import { useRef } from 'react';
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
import AiEnableDisableHandler from '../../components/AIModal/AiEnadleDisableHandler';
import { Modal, Portal } from 'react-native-paper';
import { scale } from '../../utils/Responsive';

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
}) => {
  const { fontSize, iconSize } = useFontSize();
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = useState({});
  const [loading, setLoading] = useState(false);
  const [isRemoveProgress, setisRemoveProgress] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const IsConnected = useIsConnected();
  const memoryPreviewNoteRef = useRef(null);
  const orientation = HandleModeChange();
  const maxChars = 200;
  const remainingChars = maxChars - (description?.length ?? 0);
  const iconSizeValue = increaseIconSize(20, iconSize);

  useEffect(() => {
    if (handleModal) {
      const t = setTimeout(() => memoryPreviewNoteRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [orientation]);



  useEffect(() => {
  const showSub = Keyboard.addListener('keyboardDidShow', () => {
    setKeyboardVisible(true);
  });

  const hideSub = Keyboard.addListener('keyboardDidHide', () => {
    setKeyboardVisible(false);
  });

  return () => {
    showSub.remove();
    hideSub.remove();
  };
}, []);

  const getMemoryInfoPreview = React.useCallback(
    (referenceId, referenceType) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recent_view WHERE reference_id=? AND reference_type=?',
          [MathTruncHandler(referenceId), referenceType],
          (_, results) => {
            if (results.rows.length > 0) {
              const notes = [];
              for (let i = 0; i < results.rows.length; i++) {
                const row = results.rows.item(i);
                if (row?.note?.trim().length > 0) notes.push(row);
              }
              const mNote = notes[0];
              setDescription(mNote?.note ?? '');
              setmemoryBoardNote(mNote ?? {});
            }
          },
          () => { },
        );
      });
    },
    [],
  );

  useEffect(() => {
    if (!preview) return;
    if (preview?.reference_type === notesTagsTypes['work_order'] || preview?.type === 'WORKORDER') {
      getMemoryInfoPreview(preview?.id ?? preview.reference_id, notesTagsTypes.work_order);
    } 
    else if (preview?.reference_type === notesTagsTypes['work_order_work_flow'] || preview?.type === 'WORKFLOW') {
      getMemoryInfoPreview(preview?.work_order_workflow_id ?? preview?.reference_id, notesTagsTypes.work_order_work_flow);
    }
     else if (preview?.reference_type === notesTagsTypes['equipment'] || preview?.equipment_id) {
      getMemoryInfoPreview(preview.equipment_id, notesTagsTypes.equipment);
    }
     else if (preview?.reference_type === notesTagsTypes['customer'] || preview?.type === 'CUSTOMER') {
      getMemoryInfoPreview(preview?.reference_id, notesTagsTypes.customer);
    }
  }, [preview, getMemoryInfoPreview]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleChange = text => {
    if (text.length > 200) {
      setDescription(text.slice(0, 200));
      setDescriptionError(true);
      Alert.alert('Character Limit Exceeded', 'You can only enter up to 200 characters.');
    } else {
      setDescription(text);
      setDescriptionError(false);
    }
  };

  const handleCancelButton = () => {
    Keyboard.dismiss();
    memoryPreviewNoteRef.current?.blur();
    setDescription('');
    ModalVisible();
  };

  const clearDescription = () => {
    memoryPreviewNoteRef.current?.blur();
    setDescription('');
  };

  const handlePress = React.useCallback(async (woId, recentViewId, uuidNo) => {
    recentViewId = MathTruncHandler(recentViewId);
    try {
      setisRemoveProgress(true);
      const res = await findAndRemoveIfExists(woId, recentViewId);
      if (res) {
        await deleteMemoryBoardNoteAsync(woId, recentViewId, IsConnected, uuidNo);
        await UpdateTransactionsForDelete(recentViewId);
        if (preview?.work_order_workflow_id) {
          removeInMemoryBoard(preview?.work_order_workflow_id);
        } else {
          removeItem(woId, recentViewId);
        }
        ModalVisible();
      } else {
        Alert.alert('Record not exist');
      }
    } catch (_) { }
    setisRemoveProgress(false);
  }, [IsConnected, ModalVisible, preview, removeInMemoryBoard, removeItem]);

  const editmbnote = async (note, uuidNo) => {
    if (!description || description.trim() === '') {
      Alert.alert('Description should not be empty.');
      return;
    }
    setLoading(true);
    const payload = {
      view_type: note?.view_type,
      reference_type: note?.reference_type,
      reference_id: MathTruncHandler(note?.reference_id),
      resolve: note?.resolve,
      note: description,
      work_order_id: MathTruncHandler(note?.work_order_id),
      recent_view_id: MathTruncHandler(note?.recent_view_id),
    };
    const result = await addMemoryBoardNoteAsync(payload, uuidNo);
    if (result.success) {
      if (pageName === 'MediaCenter') {
        onRefresh?.({ ...result?.data, recent_view_note: description });
      }
      setLoading(false);
      ModalVisible();
    } else {
      setLoading(false);
    }
  };

  const aiHandler = async () => {
    try {
      Keyboard.dismiss();
      setAiLoading(true);
      const response = await aiFunction(
        description.slice(0, 200),
        setMessageModalVisible,
        setShowMessage,
      );
      setDescription(response.slice(0, 200));
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  // ── Shared small components ───────────────────────────────────────────────
  const RemoveFromMemoryBoardContent = () => (
    <View style={styles.mboardView}>
      <Text style={styles.btnText(fontSize)}>{'Remove from Memory Board'}</Text>
      <BlueMemoryBoardIcon style={{ marginLeft: 4 }} />
    </View>
  );

  const SaveButtonContent = () => (
    <View style={styles.mboardView}>
      <Text style={styles.btnText(fontSize)}>{'Save'}</Text>
      <SaveIcon width={iconSizeValue} height={iconSizeValue} style={{ marginLeft: 4 }} />
    </View>
  );

  const CancelButtonContent = () => (
    <View style={styles.mboardView}>
      <Text style={styles.btnText(fontSize)}>{'Cancel'}</Text>
      <CloseRoundIcon width={iconSizeValue} height={iconSizeValue} style={{ marginLeft: 4 }} />
    </View>
  );

  // ── Shared TextInput box ──────────────────────────────────────────────────
  const renderTextInput = () => (
    <View style={styles.memorycontainer}>
      <TextInput
        multiline
        placeholder="Please enter description."
        value={description}
        onChangeText={handleChange}
        ref={memoryPreviewNoteRef}
        textAlignVertical="top"
        style={styles.textInput}
      />
      <Text style={styles.remainingCount}>{remainingChars}/{maxChars}</Text>
    </View>
  );

  // ── Type resolver ─────────────────────────────────────────────────────────
  const getPreviewType = () => {
    if (preview?.reference_type === notesTagsTypes['work_order'] || preview?.type === 'WORKORDER') return 'WORK_ORDER';
    if (preview?.reference_type === notesTagsTypes['work_order_work_flow'] || preview?.type === 'WORKFLOW') return 'WORKFLOW';
    if (preview?.reference_type === notesTagsTypes['equipment'] || preview?.equipment_id) return 'EQUIPMENT';
    if (preview?.reference_type === notesTagsTypes['customer'] || preview?.type === 'CUSTOMER') return 'CUSTOMER';
    return 'DEFAULT';
  };

  // ── Shared bottom buttons ─────────────────────────────────────────────────
  const renderButtons = ({ onRemove, leftBtn, onSave, saveDisabled = false }) => (
    <View style={styles.buttonsView}>
      <View style={styles.removebtnView}>
        <Pressable onPress={onRemove} style={styles.secondbtn3}>
          {isRemoveProgress
            ? <ActivityIndicator size="small" color={Colors.blue7} />
            : <RemoveFromMemoryBoardContent />}
        </Pressable>
      </View>
      <View style={styles.btnsView}>
        {leftBtn}
        <Pressable
          style={styles.firstBtn}
          disabled={saveDisabled || loading || isRemoveProgress || aiLoading}
          onPress={onSave}>
          {loading
            ? <ActivityIndicator size="small" color={Colors.blue7} />
            : <SaveButtonContent />}
        </Pressable>
      </View>
    </View>
  );

  // ── Card content per type ─────────────────────────────────────────────────
  const renderContent = () => {
    const type = getPreviewType();

    if (type === 'WORK_ORDER') {
      const workOrderId = preview?.work_order_id ?? preview?.id;
      const interfaceNumber =
        preview?.interfacenumber ??
        preview?.interface_number ??
        preview?.id;
      const descriptionText =
        preview?.desc ?? preview?.description;
      return (
        <View style={styles.woView}>
          {/* Header */}
          <View style={styles.settingstxtView}>
            <View style={styles.memoryBoardHeaderName}>
              <Text style={styles.headertext(fontSize)} numberOfLines={2}>
                {preview?.name} #{interfaceNumber}
              </Text>
            </View>

            <AiEnableDisableHandler
              isConnected={IsConnected}
              aiLoading={aiLoading}
              aiHandler={aiHandler}
              handleCancelButton={handleCancelButton}
              disabled={isRemoveProgress}
              iconSizeValue={22}
            />
          </View>

          {/* Note */}
          <Text style={styles.noteText(fontSize)} numberOfLines={1}>
            Note : {descriptionText}
          </Text>

          {/* Input */}
          <View style={styles.memorycontainer}>
            <TextInput
              multiline
              placeholder="Please enter description."
              value={description}
              onChangeText={handleChange}
              ref={memoryPreviewNoteRef}
              style={styles.textInput}
            />
            <Text style={styles.remainingCount}>
              {remainingChars}/{maxChars}
            </Text>
          </View>

          {/* Buttons */}
          <View style={styles.buttonsView}>

            {/* Remove */}
            <View style={styles.removebtnView}>
              <Pressable
                onPress={async () => {
                  const uuidNo = await generateUuidGlobal();
                  handlePress(
                    workOrderId,
                    preview?.recent_view_id ?? memoryBoardNote?.recent_view_id,
                    uuidNo,
                  );
                }}
                style={styles.secondbtn3}
              >
                {isRemoveProgress ? (
                  <ActivityIndicator size="small" color={Colors.blue7} />
                ) : (
                  <RemoveFromMemoryBoardContent fontSize={fontSize} />
                )}
              </Pressable>
            </View>

            {/* Right Buttons */}
            <View style={styles.btnsView}>
              {wodetails ? (
                <Pressable
                  style={styles.newsecondbtn3}
                  onPress={handleCancelButton}
                >
                  <CancelButtonContent
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                  />
                </Pressable>
              ) : (
                <Pressable
                  disabled={isRemoveProgress}
                  style={styles.secondbtn}
                  onPress={() => {
                    handleCancelButton();
                    SubNavigation({
                      to: TOP_TABS_NAVIGATION,
                      screen: Strings.DETAILS,
                      params: {
                        sono: workOrderId,
                        interfacenumber: interfaceNumber,
                        custNo:
                          preview?.customer_id ??
                          preview?.Customer?.id,
                        customerName:
                          preview?.customer_name ??
                          preview?.Customer?.name,
                        customerDesc:
                          preview?.note ??
                          preview?.description,
                        jobStatus: preview?.status,
                        woName: preview?.name,
                        assignmentId:
                          preview?.assignment_id ??
                          preview?.assignmentId,
                      },
                      navigation,
                    });
                  }}
                >
                  <View style={styles.row}>
                    <Text style={styles.nameView(fontSize)}>
                      Open Work Order
                    </Text>
                    <ClipboardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                </Pressable>
              )}

              {/* Save */}
              <Pressable
                style={styles.firstBtn}
                disabled={loading || isRemoveProgress || aiLoading}
                onPress={async () => {
                  const uuidNo = await generateUuidGlobal();
                  editmbnote(memoryBoardNote, uuidNo);
                }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={Colors.blue7} />
                ) : (
                  <SaveButtonContent
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                  />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      );
    }

    if (type === 'WORKFLOW') {
      return (
        <View
          style={styles.woView}>
          <View style={styles.settingstxtView}>
            <View style={styles.memoryBoardHeaderName}>
              <Text
                style={styles.headertext(fontSize)}
                numberOfLines={2}>
                {preview?.workflow_name
                  ? preview?.workflow_name
                  : preview?.label}
              </Text>
            </View>
            <View>
              <AiEnableDisableHandler
                isConnected={IsConnected}
                aiLoading={aiLoading}
                aiHandler={aiHandler}
                handleCancelButton={handleCancelButton}
                disabled={isRemoveProgress}
                iconSizeValue={22}
              />
            </View>
          </View>

          <View>
            <Text
              style={{
                marginRight: 10,
                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                letterSpacing: LettersSpacing.NORMAL,
                color: Colors.Icon_black,
              }}
              numberOfLines={1}>
              Description :{' '}
              {preview?.desc ? preview?.desc : preview?.description}
            </Text>
          </View>

          <View
            style={styles.memorycontainer}>
            <TextInput
              multiline
              placeholder="Please enter description."
              value={description}
              onChangeText={handleChange}
              ref={memoryPreviewNoteRef}
              // maxLength={200}
              style={{ paddingLeft: 10 }}
            />
            <Text style={styles.remainingCount}>
              {remainingChars}/{maxChars}
            </Text>
          </View>

          <View style={styles.buttonsView}>
            <View style={styles.removebtnView}>
              <Pressable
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
                  <ActivityIndicator
                    size="small"
                    color={Colors.blue7}
                  />
                ) : (
                  <RemoveFromMemoryBoardContent fontSize={fontSize} />
                )}
              </Pressable>
            </View>

            <View>
              <View style={styles.btnsView}>
                {workflowpreview === true ? (
                  <Pressable
                    style={styles.newsecondbtn3}
                    onPress={handleCancelButton}>
                    <CancelButtonContent
                      fontSize={fontSize}
                      iconSizeValue={iconSizeValue}
                    />
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.secondbtn}
                    onPress={() => {
                      handleCancelButton();
                      SubNavigation({
                        to: TOP_TABS_NAVIGATION,
                        params: {
                          sono: preview?.work_order_id,
                          interfacenumber: preview?.interface_number,
                          custNo: preview?.customer_id,
                          customerName: preview?.customer_name,
                          customerDesc: preview?.desc,
                          jobStatus: preview?.status,
                          cookies: '',
                          attachment: '',
                          woObject: '',
                          screen: WORK_FLOW,
                        },

                        navigation: navigation,
                      });
                    }}>
                    <View style={{ flexDirection: 'row' }}>
                      <Text style={styles.nameView(fontSize)}>
                        {'Open WorkFlow'}
                      </Text>
                      <WrenchIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{ marginLeft: 4 }}
                      />
                    </View>
                  </Pressable>
                )}

                <Pressable
                  style={styles.firstBtn}
                  onPress={async () => {
                    const uuidNo = await generateUuidGlobal();
                    editmbnote(memoryBoardNote, uuidNo);
                  }}>
                  {loading ? (
                    <ActivityIndicator
                      size="small"
                      color={Colors.blue7}
                    />
                  ) : (
                    <SaveButtonContent
                      fontSize={fontSize}
                      iconSizeValue={iconSizeValue}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )

    }

    if (type === 'EQUIPMENT') {
      const infoTextStyle = {
        marginRight: 10,
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
        letterSpacing: LettersSpacing.NORMAL,
        color: Colors.Icon_black,
      };
      const onRemovePress = async () => {
        const uuidNo = await generateUuidGlobal();
        handlePress(
          mBoardProps?.sono,
          preview?.recent_view_id
            ? preview?.recent_view_id
            : memoryBoardNote?.recent_view_id,
          uuidNo,
        );
      };
      const onOpenEquipment = () => {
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
              custnum: preview?.customer_id,
              sono: mBoardProps?.sono,
              mBoardProps,
              status: 'To Do',
              pageName: route?.params?.pageName,
              from_screen: Strings.FILEROOM,
              interfacenumber: mBoardProps?.interfacenumber,
              customerDesc: mBoardProps?.customerDesc,
              custName: mBoardProps?.customerName,
              WoData: mBoardProps?.WoData,
            },
          },
        );
        handleCancelButton();
      };
      const onSavePress = async () => {
        const uuidNo = await generateUuidGlobal();
        editmbnote(memoryBoardNote, uuidNo);
      };
      return (
        <View style={styles.woView}>
          <View style={styles.settingstxtView}>
            <View style={styles.memoryBoardHeaderName}>
              <Text
                style={styles.headertextid(fontSize)}
                numberOfLines={2}>
                {preview?.equipment_type}/
                {preview?.manufacturer?.manufacturer_name
                  ? preview?.manufacturer?.manufacturer_name
                  : preview?.manufacturer_code}
              </Text>
            </View>
            <AiEnableDisableHandler
              isConnected={IsConnected}
              aiLoading={aiLoading}
              aiHandler={aiHandler}
              handleCancelButton={handleCancelButton}
              disabled={isRemoveProgress}
              iconSizeValue={22}
            />
          </View>
          {/* ✅ Removed inline styles */}
          <View style={styles.infoContainer}>
            <Text style={infoTextStyle}>
              Model # : {preview?.model_number}
            </Text>
            <Text style={infoTextStyle}>
              Serial # : {preview?.serial_number}
            </Text>
          </View>

          <View style={styles.memorycontainer}>
            <TextInput
              multiline
              placeholder="Please enter description."
              value={description}
              onChangeText={handleChange}
              ref={memoryPreviewNoteRef}
              style={styles.inputPadding}
            />
            <Text style={styles.remainingCount}>
              {remainingChars}/{maxChars}
            </Text>
          </View>

          <View style={styles.buttonsView}>
            <View style={styles.removebtnView}>
              <Pressable
                onPress={onRemovePress}
                style={styles.secondbtn3}>
                {isRemoveProgress === true ? (
                  <ActivityIndicator
                    size="small"
                    color={Colors.blue7}
                  />
                ) : (
                  <RemoveFromMemoryBoardContent fontSize={fontSize} />
                )}
              </Pressable>
            </View>

            <View style={styles.btnsView}>
              {eqptinfo === true ? (
                <Pressable
                  style={styles.newsecondbtn3}
                  onPress={handleCancelButton}>
                  <CancelButtonContent
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                  />
                </Pressable>
              ) : (
                <Pressable
                  onPress={onOpenEquipment}
                  style={styles.secondbtn}>
                  <View style={styles.row}>
                    <Text style={styles.nameView(fontSize)}>
                      {'Open Equipment'}
                    </Text>
                    <EquipmentIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={styles.iconMargin}
                    />
                  </View>
                </Pressable>
              )}

              <Pressable
                style={styles.firstBtn}
                onPress={onSavePress}>
                {loading ? (
                  <ActivityIndicator
                    size="small"
                    color={Colors.blue7}
                  />
                ) : (
                  <SaveButtonContent
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                  />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      );
    }
    if (type === 'CUSTOMER') {
      return (
        <View
          style={styles.woView}>
          <View style={styles.settingstxtView}>
            <View style={styles.memoryBoardHeaderName}>
              <Text
                style={styles.headertext(fontSize)}
                numberOfLines={2}>
                {preview?.customer_name
                  ? preview?.customer_name
                  : preview?.name}
              </Text>
            </View>

            <View>
              <AiEnableDisableHandler
                isConnected={IsConnected}
                aiLoading={aiLoading}
                aiHandler={aiHandler}
                handleCancelButton={handleCancelButton}
                disabled={isRemoveProgress}
                iconSizeValue={22} // optional
              />
            </View>
          </View>
          <View>
            <Text
              style={{
                marginRight: 10,
                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                letterSpacing: LettersSpacing.NORMAL,
                color: Colors.Icon_black,
              }}>
              Customer # : {preview?.reference_id}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                marginRight: 10,
                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                letterSpacing: LettersSpacing.NORMAL,
                color: Colors.Icon_black,
              }}>
              Address : {preview?.address}
            </Text>
          </View>

          <View
            style={
              styles.memorycontainer
            }>
            <TextInput
              multiline
              placeholder="Please enter description."
              value={description}
              onChangeText={handleChange}
              ref={memoryPreviewNoteRef}
              // maxLength={200}
              style={{ paddingLeft: 10 }}
            />
            <Text style={styles.remainingCount}>
              {remainingChars}/{maxChars}
            </Text>
          </View>

          <View style={styles.buttonsView}>
            <View style={styles.removebtnView}>
              <Pressable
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
                  <ActivityIndicator
                    size="small"
                    color={Colors.blue7}
                  />
                ) : (
                  <RemoveFromMemoryBoardContent fontSize={fontSize} />
                )}
              </Pressable>
            </View>

            <View style={styles.btnsView}>
              {custtype === true ? (
                <Pressable
                  style={styles.newsecondbtn3}
                  onPress={handleCancelButton}>
                  <CancelButtonContent
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                  />
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                      screen: 'INFO_CUSTOMER',
                      custItem: preview?.reference_id,
                      wonum: preview?.work_order_id,
                      status: 'To Do',
                      interfacenumber: preview?.work_order_id,
                      custName: preview?.customer_name,
                      from_screen: Strings.FILEROOM,
                    });
                    handleCancelButton();
                  }}
                  style={styles.secondbtn}>
                  <View style={{ flexDirection: 'row' }}>
                    <Text style={styles.nameView(fontSize)}>
                      {'Open Customer'}
                    </Text>
                    <UserIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{ marginLeft: 4 }}
                    />
                  </View>
                </Pressable>
              )}

              <Pressable
                style={styles.firstBtn}
                disabled={aiLoading}
                onPress={async () => {
                  const uuidNo = await generateUuidGlobal();
                  editmbnote(memoryBoardNote, uuidNo);
                }}>
                {loading ? (
                  <ActivityIndicator
                    size="small"
                    color={Colors.blue7}
                  />
                ) : (
                  <SaveButtonContent
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                  />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      )

    }

    return null;
  };

  return (
    <Portal>
      <Modal
        visible={handleModal}
        onDismiss={clearDescription}
        contentContainerStyle={styles.paperModalContainer}
      >
        <View style={styles.modalRoot}>

          {/* Tap-outside-to-dismiss-keyboard layer */}
          {/* <TouchableWithoutFeedback onPress={Keyboard.dismiss}> */}
            {/* <View style={StyleSheet.absoluteFill} /> */}
          {/* </TouchableWithoutFeedback> */}

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
            pointerEvents="box-none">

            <View
              style={styles.centeredView(isKeyboardVisible)}
              pointerEvents="box-none">
              <View
                style={styles.card(orientation)}
                pointerEvents={loading || aiLoading ? 'none' : 'auto'}>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  >
                  {renderContent()}
                </ScrollView>
              </View>
            </View>

          </KeyboardAvoidingView>
        </View>

        {messageModalVisible && (
          <ShowMessageModal
            handleMessageModal={() => { setMessageModalVisible(false); setShowMessage(''); }}
            messageModalVisible={messageModalVisible}
            showMessage={showMessage}
            multipleActions={false}
            primaryResponseButton={Strings.BTNPOSITIVE}
          />
        )}
      </Modal>
    </Portal>
  );
};

export default MemoryBoardModalPreview;

const styles = StyleSheet.create({
modalRoot: {
  flex:1,
  // justifyContent: 'center',
  // alignItems: 'center',
},

centeredView: (isKeyboardVisible, orientation) => ({
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
}),
// centeredView: (isKeyboardVisible, orientation) => ({
//   flex: 1,
//   justifyContent:
//     isKeyboardVisible && orientation !== Varaitions.LANDSCAPE
//       ? 'flex-start'
//       : 'center',
//   alignItems: 'center',
//   paddingHorizontal: 8,
//   paddingTop:
//     isKeyboardVisible && orientation !== Varaitions.LANDSCAPE ? 40 : 0,
// }),
card: orientation => ({
  backgroundColor: Colors.white,
  borderRadius: 10,
  padding: scale(6),

  // ✅ Wider modal (controlled)
  width: orientation === Varaitions.LANDSCAPE ? 650 : '100%',

  // ✅ Increase max width limit
  // maxWidth: 850,

  // ✅ Height stays flexible
  maxHeight:
    orientation === Varaitions.LANDSCAPE
      ? WINDOWHEIGHT * 0.7
      : WINDOWHEIGHT * 0.65,

  alignSelf: 'center', // ✅ ensures no stretch
}),
  // TextInput container
  memorycontainer: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    marginTop: 5,
    minHeight: 100,
    maxHeight: 150,
  },

  textInput: {
    paddingLeft: 10,
    paddingTop: 8,
    paddingBottom: 24,
    minHeight: 90,
  },

  remainingCount: {
    position: 'absolute',
    bottom: 6,
    right: 10,
    fontSize: 12,
    color: Colors.gray3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },

  // Typography
  btnText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL13, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
  }),

  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),

  headertextid: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),

  subText: fontSize => ({
    marginRight: 10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: LettersSpacing.NORMAL,
    color: Colors.Icon_black,
  }),

  nameView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL13, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
  }),

  // Layout
  settingstxtView: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    // marginBottom: 4,
  },

  memoryBoardHeaderName: {
    flex: 1,
    paddingTop: 4
  },

  mboardView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  buttonsView: {
    paddingBottom: 4,
    marginTop: 8,
  },

  removebtnView: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '95%',
    alignSelf: 'center',
    marginBottom: 6,
  },

  btnsView: {
    flexDirection: 'row',
    justifyContent: JustifyContentProps.SPACEAROUND,
  },

  // Buttons
  firstBtn: {
    flexDirection: 'row',
    height: 35,
    width: '48%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },

  secondbtn: {
    flexDirection: 'row',
    height: 35,
    width: '48%',
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },

  secondbtn3: {
    flexDirection: 'row',
    width: '70%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderBottomWidth: 3,
    paddingVertical: 6,
  },

  newsecondbtn3: {
    flexDirection: 'row',
    height: 35,
    width: '50%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderBottomWidth: 3,
  },
  woView: {
    backgroundColor: 'white',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  noteText: (fontSize) => ({
    marginRight: 10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: LettersSpacing.NORMAL,
    color: Colors.Icon_black,
  }),

  textInput: {
    paddingLeft: 10,
  },

  row: {
    flexDirection: 'row',
  },
paperModalContainer: {
  flex: 1,
  justifyContent: 'center',
  paddingHorizontal: 12, // ✅ prevents edge stretching
  backgroundColor: Colors.modalbgColor,
},
  infoContainer: {
    paddingHorizontal: 3,
  },
  inputPadding: {
    paddingLeft: 10,
  },
  row: {
    flexDirection: 'row',
  },
  iconMargin: {
    marginLeft: 4,
  },

})