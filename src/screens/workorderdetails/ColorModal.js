import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Platform,
  ActivityIndicator,
  Alert,
  TextInput,
  Text,
  FlatList,
  BackHandler,
} from 'react-native';
import Colors from '../../utils/Colors';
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
import CustomButton from '../../components/atoms/CustomButton';
import {
  CUSTOMER,
  notesTagsTypes,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import { useRef, useState } from 'react';
import { useFontSize } from '../../components/FontSizeContext';
import { postTagsAsync } from '../../services/TagService';
import DeviceInfo from 'react-native-device-info';
import { HandleModeChange } from '../../utils/OrientationChange';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import SaveIcon from '../../assets/Images/save.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import db from '../../sqlDatabase/SqliteMainDb';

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
  const { fontSize, iconSize } = useFontSize();
  const [oldColor, setOldColor] = React.useState(Colors.TXTINPT);
  const [title, setTitle] = React.useState('');
  const [isValid, setIsValid] = React.useState(false);
  const [isTagSaving, setIsTagSaving] = React.useState(false);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [tagsData, setTagsData] = React.useState([]);
  const [selectedTags, setSelectedTags] = useState([]); // For selected tags
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [searchText, setSearchText] = useState('');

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

  const handleSaveColor = async () => {
    // Save manually entered tag
    if (title?.trim() && title.trim() !== '') {
      setIsTagSaving(true);
      const uuid = await generateUuid();
      const error = !title ? Strings.TAGERROR : '';
      if (!error) {
        const handleSuccessCase = async resp => {
          handlecolorModal();
          setTitle('');
          seterrTxt('');
          const fakeRes = {
            referenceType: referenceType,
            referenceId: equipmentId || serviceId,
            name: title,
            color: oldColor,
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

        const getReferenceId = (
          equipmentId,
          workorderworkflowId,
          custNo,
          serviceId,
        ) => {
          if (equipmentId) return equipmentId;
          if (workorderworkflowId) return workorderworkflowId;
          if (custNo) return custNo;
          return serviceId;
        };

        try {
          const inpObj = {
            work_order_id:
              customertag === true ||
                (pageName === CUSTOMER && referenceType === notesTagsTypes.equipment)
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
            color: oldColor,
          };
          const res = await postTagsAsync(inpObj, uuid);
          if (res?.tag_data || res?.data?.tag_data) {
            await handleSuccessCase(res?.data || res);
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
      setTitle('');
      setOldColor(Colors.TXTINPT);
    }

    // Also save selected tags from dropdown
    selectedTags.forEach(async tag => {
      const uuid = await generateUuid();
      const fakeRes = {
        referenceType: referenceType,
        referenceId: equipmentId || serviceId,
        name: tag,
        color: oldColor,
        uuid: uuid,
        work_order_id: serviceId,
        id: `local_${uuid}`,
      };
      if (serviceId) {
        onNewTagPush(fakeRes);
      }
      if (workorderworkflowId) {
        onNewTagPushWorkFlow(fakeRes);
      }
    });

    // Close modal after saving
    handlecolorModal();
    handleClearAction();
  };

  const handleCancelColor = () => {
    setTitle('');
    setIsValid(false);
    setOldColor(Colors.TXTINPT);
    handleClearAction();
    setIsTagSaving(false);
    setDropdownVisible(false);
    setSearchText('');
    setSelectedTags([]);
    handlecolorModal();
  };

  // Fetch tags from SQLite
  const dbTags = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            const localDbtags = [];
            for (let i = 0; i < results.rows.length; i++) {
              localDbtags.push(results.rows.item(i));
            }
            setTagsData(localDbtags);
          }
        },
        (_, _error) => { },
      );
    });
  };

  React.useEffect(() => {
    const fetchAllTags = async () => {
      try {
        dbTags();
      } catch (err) { }
    };
    fetchAllTags();
  }, []);

  React.useEffect(() => {
    if (handleCloseModal) {
      const timeout = setTimeout(() => {
        tagNoteRef?.current?.focus();
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [handleCloseModal]);

  // Filtered tags for dropdown
  const filteredTags = tagsData.filter(item =>
    item.tag_data.toLowerCase().includes(searchText.toLowerCase())
  );

  // Toggle tag selection
  const toggleTag = tag => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const iconSizeValue = increaseIconSize(20, iconSize);


  React.useEffect(() => {
    const backHandler = () => {
      if (dropdownVisible) {
        setDropdownVisible(false);
        return true; // prevent default back behavior
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', backHandler);
    return () => subscription.remove();
  }, [dropdownVisible]);

  return (
    <Modal
      useNativeDriver={true}
      animationInTiming={250}
      animationOutTiming={250}
      backdropTransitionOutTiming={0}
      hideModalContentWhileAnimating={true}
      animationIn={ModalPositions.SLIDEINRIGHT}
      animationOut={ModalPositions.SLIDEOUTRIGHT}
      backdropOpacity={0.3}
      transparent={true}
      visible={handleCloseModal}>
      <TouchableOpacity
        onPress={handlecolorModal}
        style={styles.modalBackground}>
        <View style={styles.centeredView(orientation)}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent(orientation)}>
              <View style={styles.headerContainer}>
                <View style={{ flexDirection: 'row' }}>
                  <CustomText
                    txtStyle={styles.headerText(fontSize)}
                    text={'Add Tag'}
                  />
                </View>
                <TouchableOpacity onPress={handleCancelColor}>
                  <View>
                    <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                  </View>
                </TouchableOpacity>
              </View>

              <View>
                {isValid && !title && (
                  <CustomText
                    txtStyle={styles.errorText(fontSize)}
                    text={errTxt}
                  />
                )}

                {/* TextInput */}
           

                {/* Button to Open Dropdown */}
                <TouchableOpacity
                  onPress={() => setDropdownVisible(true)}
                  style={{
                    marginTop: 10,
                    borderWidth: 1,
                    borderColor: Colors.gray4,
                    borderRadius: 8,
                    padding: 12,
                    backgroundColor: '#f9f9f9',
                  }}
                >
                  <Text style={{ color: Colors.gray_7 }}>
                    {searchText ? searchText : 'Search and select existing tags...'}
                  </Text>
                </TouchableOpacity>

                {/* Dropdown Only Opens When Clicked */}
                {dropdownVisible && (
                  <View style={localStyles.dropdownContainer}>
                    {/* Search Input Inside Dropdown */}
                    <TextInput
                      style={localStyles.searchInput}
                      value={searchText}
                      onChangeText={setSearchText}
                      placeholder="Search tags..."
                      placeholderTextColor={Colors.gray_7}
                      autoFocus={true} // Optional: auto-focus when opened
                    />

                    {/* Tags List */}
                    <FlatList
                      data={filteredTags}
                      keyExtractor={(item, index) => index.toString()}
                      keyboardShouldPersistTaps="handled"
                      nestedScrollEnabled
                      renderItem={({ item }) => {
                        const isSelected = selectedTags.includes(item.tag_data);
                        return (
                          <TouchableOpacity
                            style={localStyles.tagRow}
                            onPress={() => toggleTag(item.tag_data)}
                            activeOpacity={0.7}>
                            <View
                              style={[
                                localStyles.checkbox,
                                isSelected ? localStyles.checkboxSelected : null,
                              ]}>
                              {isSelected && <View style={localStyles.checkboxIcon} />}
                            </View>
                            <Text style={localStyles.tagText}>{item.tag_data}</Text>
                          </TouchableOpacity>
                        );
                      }}
                      ListEmptyComponent={
                        <Text style={localStyles.emptyText}>No tags found</Text>
                      }
                    />

                    {/* Close Button Inside Dropdown */}
                    <TouchableOpacity
                      onPress={() => setDropdownVisible(false)}
                      style={{
                        padding: 12,
                        backgroundColor: Colors.blue7,
                        alignItems: 'center',
                        marginTop: 'auto',
                      }}>
                      <Text style={{ color: 'white', fontWeight: 'bold' }}>Done</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Selected Tags Preview */}
                {selectedTags.length > 0 && (
                  <View style={localStyles.selectedTagsContainer}>
                    <Text style={localStyles.selectedTitle}>Selected:</Text>
                    {selectedTags.map((tag, i) => (
                      <Text key={i} style={localStyles.selectedTagText}>
                        • {tag}
                      </Text>
                    ))}
                  </View>
                )}

                {/* Buttons */}
                <View style={styles.buttons}>
                  <TouchableOpacity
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
                  </TouchableOpacity>

                  {isTagSaving ? (
                    <View style={styles.saveButton}>
                      <ActivityIndicator size={'small'} color={Colors.blue7} />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={handleSaveColor}>
                      <Text style={styles.buttonText(fontSize)}>
                        {Strings.SAVE}
                      </Text>
                      <SaveIcon width={iconSizeValue} height={iconSizeValue} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default ColorModal;

// --- Local Styles for Dropdown ---
const localStyles = StyleSheet.create({
  dropdownContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    maxHeight: 250,
    zIndex: 1000,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginTop: 5,
    overflow: 'hidden',
  },
  searchInput: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f9',
  },
  checkbox: {
    height: 20,
    width: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.blue7,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: Colors.blue7,
  },
  checkboxIcon: {
    height: 10,
    width: 10,
    backgroundColor: 'white',
    borderRadius: 1,
  },
  tagText: {
    fontSize: 16,
    color: Colors.black,
  },
  emptyText: {
    textAlign: 'center',
    color: Colors.gray_7,
    fontStyle: 'italic',
    padding: 16,
  },
  selectedTagsContainer: {
    marginTop: 8,
    paddingHorizontal: 10,
  },
  selectedTitle: {
    fontWeight: 'bold',
    fontSize: 14,
    color: Colors.black,
    marginBottom: 4,
  },
  selectedTagText: {
    fontSize: 14,
    color: Colors.gray_9,
    marginLeft: 10,
  },
});

// Keep your existing styles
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
    flexDirection: 'row',
    borderBottomWidth: 3,
  },
  cancelButton: {
    width: '48.8%',
    backgroundColor: Colors.white,
    height: 37,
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
});