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
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  alignProps,
  JustifyContentProps,
  FlexProps,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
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

import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import db from '../../sqlDatabase/SqliteMainDb';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { ModalTestIds } from '../../utils/AutomationTestId';
import { useLoginDetailsStore } from '../../store/globalStore';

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
  const {fontSize, iconSize} = useFontSize();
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

  const orientation = HandleModeChange();

  const tagNoteRef = useRef(null);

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
    const sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const maintenanceColor = await getTagColorFromMaintenance(
  title,
  sponsor
);

// fallback logic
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
        equipmentId,
        workorderworkflowId,
        custNo,
        serviceId,
      ) => {
        if (equipmentId) {
          return equipmentId;
        } else if (workorderworkflowId) {
          return workorderworkflowId;
        } else if (custNo) {
          return custNo;
        } else {
          return serviceId;
        }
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

        if (workorderworkflowId) {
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
  const sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]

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


  const iconSizeValue = increaseIconSize(20, iconSize);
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
                  <KeyboardAvoidingView
                             style={{flex: 1}}
                             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                             keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
                             >
                              
      <View
        style={styles.modalBackground}>
        <View style={styles.centeredView(orientation)}>
          
            <View style={styles.modalContent(orientation)}>
              <View style={styles.headerContainer}>
                <View style={{ flexDirection: 'row' }}>
                  <CustomText
                    txtStyle={styles.headerText(fontSize)}
                    text={'Add Tag'}
                  />
                </View>
                <Pressable 
                hitSlop={{ top: 25, bottom: 25, left: 25, right: 25}} 
                testID={ModalTestIds.tagModalCloseIcon} 
                onPress={handleCancelColor}>
                  <View>
                    <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                  </View>
                </Pressable>
              </View>

              <View>
                {isValid && !title && (
                  <CustomText
                    txtStyle={styles.errorText(fontSize)}
                    text={errTxt}
                  />
                )}
                <View style={{marginTop: 10}}>
                
                <TextInput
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

      // ✅ Use text directly, not title state
      const filtered = allTags.filter(tag =>
        tag?.tag_data?.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredTags(filtered);
      setShowDropdown(true);
    } else {
      Alert.alert(
        'Warning',
        'Tag length exceeded 50 characters!',
      );
    }
  }}
  placeholderTextColor={Colors.gray_7}
/>

                  {showDropdown &&
                   (filteredTags?.length > 0 ? (
                    <View style={styles.dropdownContainer(orientation)}>
                      {/* <ScrollView
                        nestedScrollEnabled
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.dropdownScroll}> */}

                        <FlatList
                          data={filteredTags}
                          extraData={filteredTags}
                          keyExtractor={(item, index) => String(item?.tag_id ?? index)}
                          renderItem={({ item }) => {
                            const bgColor = item?.color || Colors.todostatusbgColor;
                            const textColor = getContrastTextColor(bgColor);

                            return (
                              <Pressable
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
                                  <View>
                                    {/* Extra content can go here */}
                                  </View>
                                </View>
                              </Pressable>
                            );
                          }}
                        />

                      {/* </ScrollView> */}
                    </View>
                  ) : (
                      <View>
                        <Text style={styles.noTagText}>{'No options'}</Text>
                      </View>
                    ))}
                </View>

                <View style={styles.buttons}>
                  <Pressable
                    testID='tagCancel'
                    style={[styles.cancelButton, isTagSaving && { opacity: 0.5 }]}
                    onPress={!isTagSaving ? handleCancelColor : undefined}
                    activeOpacity={0.7}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={styles.buttonText2(fontSize)}>
                        {Strings.CANCEL}
                      </Text>
                      <CloseMainIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </View>
                  </Pressable>

                  {isTagSaving ? (
                    <View style={styles.saveButton}>
                      <ActivityIndicator size={'small'} color={Colors.blue7} />
                    </View>
                  ) : (
                    <Pressable
                      style={styles.saveButton}
                      onPress={handleSaveColor}>
                      <Text style={styles.buttonText(fontSize)}>
                        {Strings.SAVE}
                      </Text>

                      <SaveIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
        </View>
      </View>
      </KeyboardAvoidingView>
      {/* <ColorPickerModal
        colorModalPropHandler={() => setColorPickerModalVisible(false)}
        handleCloseModal={ColorPickerModalVisible}
        navigation={navigation}
        onColorChange={handleColorChange}
      /> */}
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
  modalBackground: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  centeredView: _orientation => ({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  modalContent: orientation => ({
    backgroundColor: Colors.white,

    width: orientation === Varaitions.LANDSCAPE ? '70%' : '90%',
    borderRadius: 10,
    padding: 10,
  }),
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  headerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  bodyContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  labelText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    marginTop: 5,
  }),
  textInput: (fontSize, _orientation) => ({
    height: 'auto',
    borderWidth: 1.5,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    borderRadius: 5,
    alignItems: 'center',
  }),
  inputStyle: (fontSize, orientation) => ({
    paddingVertical: 5,
    paddingHorizontal: 5,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
 
    maxHeight:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 15) / 100
        : (WINDOWHEIGHT * 30) / 100,
  }),
  errorText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.red2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  saveButton: {
    width: '48.8%',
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
  tagData: bgColor => ( {
    flexDirection:FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
    width: '98%',
    backgroundColor: bgColor,
    paddingHorizontal: 5,
    borderRadius: 5
  }),
  cancelButton: {
    width: '48.8%',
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
  dropdownContainer: orientation => ({
    backgroundColor: Colors.white,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderRadius: 5,
    marginTop: 5,
    maxHeight: orientation === Varaitions.LANDSCAPE
      ? (WINDOWHEIGHT * 10) / 100
      : (WINDOWHEIGHT * 25) / 100,
  }),
  dropdownScroll: {
    // paddingVertical: 5,
  },
  dropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomColor: Colors.gray2,
    borderBottomWidth: 0.5,
  },
  dropdownText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black3,
    padding:5,
    borderRadius:5
  }),
  noTagText: {
    paddingVertical: 6,
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
});
