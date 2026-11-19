import React, {useCallback,useState,useEffect,useRef} from 'react';
import {
  View,
  Modal,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Alert,
  TextInput,
  Text,
  FlatList,
  Keyboard,
  Pressable,
} from 'react-native';
import Colors, { getContrastTextColor } from '../../utils/Colors';
import {theme} from '../../theme';
import {
  alignProps,
  JustifyContentProps,
  FlexProps,
  ModalPositions,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import {
  CUSTOMER,
  notesTagsTypes,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import { useFontSize } from '../../components/FontSizeContext';
import { postTagsAsync } from '../../services/TagService';
import DeviceInfo from 'react-native-device-info';
import { HandleModeChange } from '../../utils/OrientationChange';

// import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import db from '../../sqlDatabase/SqliteMainDb';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { modal_test_ids, work_order_test_ids } from '../../utils/AutomationTestId';
import DynamicButton from '../../components/DynamicButton';
import ModalHeader from '../../components/molecules/ModalHeader';
import { moderateScale, scale } from '../../utils/Responsive';
import { useLoginDetailsStore } from '../../store/globalStore';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';

const ColorModal = ({
  handlecolorModal,
  handleCloseModal,
  serviceId,
  equipmentId,
  custNo,
  onNewTagPush,
  handleClearAction,
  workorderworkflowId,
  onNewTagPushWorkFlow,
  customertag,
  referenceType,
  pageName,
}) => {
  const {fontSize} = useFontSize();
  const [oldColor, setOldColor] = useState(Colors.TXTINPT);
  const [title, setTitle] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [isTagSaving, setIsTagSaving] = useState(false);
  const [isvalid, setisvalid] = useState(false);
  const [errTxt, seterrTxt] = useState('');
  const [allTags, setAllTags] = useState([]);
  const [filteredTags, setFilteredTags] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showMessage, setShowMessage] = React.useState('');
  const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const orientation = HandleModeChange();

  const tagNoteRef = useRef(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const generateUuid = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    let res = await DeviceInfo.getUniqueId();
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }
    return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
  };
  
  const colorModalPropHandler = () => {
    Keyboard.dismiss();
    tagNoteRef?.current?.blur();
    handlecolorModal();
  }
 
  const getTagColorFromMaintenance = (tagName, sponsorId) => {
  return new Promise((resolve) => {
    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT color 
        FROM tag_maintenance 
        WHERE tag_data = ? AND sponsor_id = ?
        ORDER BY rowid DESC
        LIMIT 1
        `,
        [tagName, sponsorId],
        (_, res) => {
          if (res.rows.length > 0) {
            resolve(res.rows.item(0).color); // found color
          } else {
            resolve(null); // no record
          }
        },
        () => resolve(null)
      );
    });
  });
};

  const handleSaveColor = async () => {
    const sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];;
    const maintenanceColor = await getTagColorFromMaintenance(title, sponsor);
    const finalColor = maintenanceColor || oldColor;
    if (title.trim()?.length === 0) {
       setShowMessage('Please enter a tag name.');
       setMessageModalVisible(true);
      return;
    }
    setIsTagSaving(true);
    setShowDropdown(false);
    const uuid = await generateUuid();
    let res;
    const error = !title ? Strings.TAGERROR : '';

const getReferenceId = (
      equipmentId, workorderworkflowId, custNo, serviceId) => {
      if (equipmentId) return MathTruncStringHandler(equipmentId);
      else if (workorderworkflowId) return MathTruncStringHandler(workorderworkflowId);
      else if (custNo) return MathTruncStringHandler(custNo);
      else return MathTruncStringHandler(serviceId);
    };
    const refId = getReferenceId(equipmentId,workorderworkflowId,custNo,serviceId)
    const matched = allTags?.filter(
      (item)=>item?.tag_data === title && String(item?.reference_id) === String(refId)
    );
    if(matched?.length > 0){
      setShowMessage('This tag has already been added.');
      setMessageModalVisible(true);
      setIsTagSaving(false);
      return;
    }
    if (!error) {
      const handleSuccessCase = async resp => {
        colorModalPropHandler();
 
        setTitle('');
        seterrTxt('');

        const fakeRes = {
          referenceType: referenceType,
          referenceId: equipmentId || workorderworkflowId || custNo || serviceId,
          name: title,
          color: finalColor,
          uuid: uuid,
          work_order_id: serviceId,
          id: resp?.tag_id,
        };

        if (serviceId) {
          onNewTagPush(fakeRes);
        }

        if (workorderworkflowId && typeof onNewTagPushWorkFlow === 'function') {
          onNewTagPushWorkFlow(fakeRes);
        }
        handleClearAction();
      };

      try {
        const inpObj = {
          work_order_id:
            customertag === true ||
              (pageName === CUSTOMER &&
                referenceType === notesTagsTypes.equipment)
              ? 0
              : serviceId,
          referenceType: referenceType,
          referenceId: getReferenceId(
            equipmentId,
            workorderworkflowId,
            custNo,
            serviceId,
          ),
          name: title,
          color: finalColor,
        };

        res = await postTagsAsync(inpObj, uuid);
        if (
          res?.tag_data !== '' &&
          res?.tag_data !== undefined &&
          res?.tag_data !== null
        ) {
          await handleSuccessCase(res);
        } else if (
          res?.data?.tag_data !== '' &&
          res?.data?.tag_data !== undefined &&
          res?.data?.tag_data !== null
        ) {
          await handleSuccessCase(res?.data);
        }
        setIsTagSaving(false);
      } catch (err) {
        setIsTagSaving(false);
      }
    } else {
      setisvalid(true);
      seterrTxt(error);
      setIsTagSaving(false);
    }
    title && setOldColor(Colors.TXTINPT);
  };

  const handleCancelColor = () => {
    tagNoteRef?.current?.blur();
    setTitle('');
    setIsValid(false);
    setOldColor(Colors.TXTINPT);
    handleClearAction();
    setIsTagSaving(false);
    setShowDropdown(false);
    colorModalPropHandler();
  };
 
  useEffect(() => {
    getAllTagsBasedOnSponsorId().then(()=>{
      if (handleCloseModal) {
        const timeout = setTimeout(() => {
          tagNoteRef?.current?.focus();
        }, 100); // slight delay to ensure modal is mounted
        return () => clearTimeout(timeout);
      }

    });
  }, [handleCloseModal]);

const getAllTagsBasedOnSponsorId = useCallback(async () => {
  const sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
  `
  SELECT *
  FROM tag
  WHERE sponsor_id = ?
  AND rowid IN (
    SELECT MAX(rowid)
    FROM tag
    WHERE sponsor_id = ?
    GROUP BY tag_data
  )
  ORDER BY LOWER(tag_data) ASC
  `,
  [sponsor, sponsor],
        (_, results) => {
          let tagsArray = [];

          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }
          setAllTags(tagsArray);
          resolve(tagsArray);
        },
        (_, error) => reject(error)
      );
    });
  });
}, [handleCloseModal]);

  const iconSizeValue = 24;
  return (
    <Modal
      useNativeDriver={true}
      supportedOrientations={['portrait', 'landscape']}
      animationInTiming={250}
      animationOutTiming={250}
      backdropTransitionOutTiming={0}
      hideModalContentWhileAnimating={true}
      animationIn={ModalPositions.SLIDEINRIGHT}
      animationOut={ModalPositions.SLIDEOUTRIGHT}
      backdropOpacity={0.3}
      transparent={true}
      onDismiss={() =>     tagNoteRef?.current?.blur()}
      propagateSwipe={true}
      visible={handleCloseModal}>
      <View style={styles.fullScreenOverlay}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}>

          <View style={styles.modalBackground}>
       <View style={styles.centeredView(orientation, keyboardVisible)}>
            <View style={styles.modalContent(orientation)}>
              <ModalHeader
                title={'Add Tag'}
                onClose={handleCancelColor}
                closeTestID={modal_test_ids.tag_modal_close_icon}
                inset={10}
                radius={10}
              />
              {/* <View style={styles.headerContainer}> */}
              {/*   <View style={{ flexDirection: 'row' }}> */}
              {/*     <CustomText */}
              {/*       txtStyle={styles.headerText(fontSize)} */}
              {/*       text={'Add Tag'} */}
              {/*     /> */}
              {/*   </View> */}
              {/*   <Pressable */}
              {/*   hitSlop={{ top: 25, bottom: 25, left: 25, right: 25}} */}
              {/*   testID={modal_test_ids.tag_modal_close_icon} */}
              {/*   accessible={true} */}
              {/*   accessibilityLabel={modal_test_ids.tag_modal_close_icon} */}
              {/*   onPress={handleCancelColor} style={styles.touchWrapper}> */}
              {/*     <View> */}
              {/*       <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
              {/*     </View> */}
              {/*   </Pressable> */}
              {/* </View> */}

              <View>
                {isValid && !title && (
                  <CustomText
                    txtStyle={styles.errorText(fontSize)}
                    text={errTxt}
                  />
                )}
                <View style={{marginTop: 10}}>
                
                <TextInput
  testID={modal_test_ids.tag_name_input}
  accessible={true}
  accessibilityLabel={modal_test_ids.tag_name_input}
  style={[
    styles.textInput(fontSize, orientation),
    styles.inputStyle(fontSize, orientation),
  ]}
  placeholder={Strings.TAGNAMEPLACEHOLDER}
  value={title}
  multiline={true}
  ref={tagNoteRef}
  onFocus={() => {
    setFilteredTags(allTags);
    setShowDropdown(true);
  }}
  onChangeText={text => {
    if (text.length <= 50) {
      setTitle(text);
      setIsValid(false);

      const filtered = allTags.filter(tag =>
        tag?.tag_data?.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredTags(filtered);
      setShowDropdown(true);
    } else {
      Alert.alert(
        'Character Limit Exceeded',
        'You can only enter up to 50 characters.',
      );
    }
  }}
  placeholderTextColor={Colors.gray_7}
/>

                  {showDropdown &&
                   (filteredTags?.length > 0 && (
                    <View style={styles.dropdownContainer(orientation)}>
                        <FlatList
                          data={filteredTags}
                          extraData={filteredTags}
                            keyboardShouldPersistTaps="handled"
                          keyExtractor={(item, index) => String(item?.tag_id ?? index)}
                          renderItem={({ item }) => {
                            const bgColor = item?.color || Colors.todostatusbgColor;
                            const textColor = getContrastTextColor(bgColor);

                            return (
                              <Pressable
                                testID={work_order_test_ids.work_order_tag_dropdown_item(item?.tag_id ?? item?.tag_data)}
                                accessible={true}
                                accessibilityLabel={work_order_test_ids.work_order_tag_dropdown_item(item?.tag_id ?? item?.tag_data)}
                                style={styles.dropdownItem}
                                onPress={() => {
                                  setTitle(item?.tag_data);
                                  setOldColor(item?.color || Colors.todostatusbgColor);
                                  setShowDropdown(false);
                                  setIsValid(false);
                                }}
                              >
                                <View style={styles.tagData(bgColor)}>
                                  <View>
                                    <Text
                                      style={[
                                        styles.dropdownText(fontSize),
                                        { color: textColor }
                                      ]}
                                    >
                                      {item?.tag_data}
                                    </Text>
                                  </View>
                                  <View />
                                </View>
                              </Pressable>
                            );
                          }}
                        />
                    </View>
                  ))}
                </View>

                <View style={styles.buttons}>
                    <DynamicButton
                      testID={modal_test_ids.tag_cancel}
                      accessible={true}
                      accessibilityLabel={modal_test_ids.tag_cancel}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                      disabled={isTagSaving}
                      onPress={!isTagSaving ? handleCancelColor : undefined}
                    activeOpacity={0.7}
                      style={{
                        container: styles.btn,
                        text: styles.btnText,
                      }}
                    />

                    <DynamicButton
                      testID={modal_test_ids.tag_save}
                      accessible={true}
                      accessibilityLabel={modal_test_ids.tag_save}
                      title={Strings.SAVE}
                      Icon={SaveIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={handleSaveColor}
                      disabled={isTagSaving}
                      loading={isTagSaving}
                      style={{
                        container: styles.btn,
                        text: styles.btnText,
                      }}
                    />
                  </View>
                </View>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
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

export default ColorModal;

const styles = StyleSheet.create({
  fullScreenOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.modalbgColor,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  modalBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centeredView: (orientation, keyboardVisible) => ({
    alignSelf: 'stretch',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: orientation === Varaitions.LANDSCAPE ? (keyboardVisible ? 2 : 10) : 20,
  }),
  modalContent: orientation => ({
    backgroundColor: Colors.white,
    width: orientation === Varaitions.LANDSCAPE ? '70%' : '90%',
    borderRadius: 10,
    padding: 10,
    maxHeight: '100%',
    flexShrink: 1,
  }),
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // paddingHorizontal: 8,
    // backgroundColor: Colors.modalHeaderBg,
    // Cancel the modalContent padding so the red bar runs edge to edge.
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: fontSize => ({
    fontSize: theme.fontSize.base,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
  }),
  textInput: (fontSize, _orientation) => ({
    height: 'auto',
    borderWidth: 1.5,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: theme.fontSize.xl,
    borderRadius: 5,
    alignItems: 'center',
  }),
  inputStyle: (fontSize, orientation) => ({
    paddingVertical: 5,
    paddingHorizontal: 5,
    color: Colors.gray_7,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
 
    maxHeight:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 8) / 100
        : (WINDOWHEIGHT * 30) / 100,
  }),
  errorText: fontSize => ({
    fontSize: theme.fontSize.md,
    color: Colors.red2,
    letterSpacing: theme.letterSpacing.tight,
    fontFamily: theme.fontFamily.regular,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    marginTop: 10,
  },
  saveButton: {
    flex: 1,
    marginLeft: 4,
    backgroundColor: Colors.white,
    height: 37,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    borderBottomWidth: 3,
  },
  tagData: bgColor => ({
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    width: '98%',
    backgroundColor: bgColor,
    paddingHorizontal: 5,
    borderRadius: 5,
  }),

  dropdownContainer: orientation => ({
    backgroundColor: Colors.white,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderRadius: 5,
    marginTop: 5,
    maxHeight: orientation === Varaitions.LANDSCAPE
      ? (WINDOWWIDTH * 15) / 100
      : (WINDOWHEIGHT * 25) / 100,
  }),
  dropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomColor: Colors.gray2,
    borderBottomWidth: 0.5,
  },
  dropdownText: fontSize => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
    padding:5,
    borderRadius:5
  }),
  noTagText: {
    paddingVertical: 6,
    textAlign: 'center',
    color: '#999',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
  },
    btn: {
      borderRadius: moderateScale(8),
      borderWidth: 1,
      borderColor: Colors.gray4,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
    },
  btnText: {
    fontSize: theme.fontSize.sm,
    fontFamily:
      theme.fontFamily.medium,
  },
      touchWrapper: {
      paddingHorizontal:scale(4),
      borderRadius: moderateScale(8),
      justifyContent: 'center',
      alignItems: 'center',
    },
});