import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Alert,
  Image,
  Keyboard,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_FLOW,
  notesTagsTypes,
} from '../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';

import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../../components/atoms/CustomIcon';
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
const CloseImg = require('../../assets/Images/CloseOverlay.png');
import {useRef} from 'react';

const MemoryBoardModalPreview = ({
  ModalVisible,
  handleModal,
  navigation,
  mBoardProps,
  workflow,
  equipment,
  preview,
  removeItem,
  workflowpreview,
  setIsInMemoryBoardState,
  wolisttype,
  removeInMemoryBoard,
  EQUIPMENTINFO,
  eqptType,
  wodetails,
  eqptinfo,
  route,
  custtype,
  customermbnote,
  pageName,
  onRefresh,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const [isRemoveProgress, setisRemoveProgress] = React.useState(false);
  const IsConnected = useIsConnected();

  const [isKeyboardVisible, setKeyboardVisible] = React.useState(false);

  const memoryPreviewNoteRef = useRef(null);

  React.useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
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

  const getMemoryInfoPreview = React.useCallback(
    async (referenceId, referenceType) => {
      console.log('getMemoryInfoPreview', referenceId, referenceType);
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recent_view WHERE reference_id=? AND reference_type=?',
          [referenceId, referenceType],
          (_, results) => {
            if (results.rows.length > 0) {
              let memoryNoteDataPreview = [];
              for (let i = 0; i < results.rows.length; i++) {
                memoryNoteDataPreview.push(results.rows.item(i));
              }
              let mNote = memoryNoteDataPreview[0];
              const descText = mNote?.note;
              console.log(mNote, 'descTextdescText');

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
    [],
  );

  React.useEffect(() => {
    if (preview && preview.type === 'WORKORDER') {
      getMemoryInfoPreview(
        preview?.id ? preview.id : preview.reference_id,
        notesTagsTypes.work_order,
      );
    } else if (preview && preview.type === 'WORKFLOW') {
      getMemoryInfoPreview(
        preview?.work_order_workflow_id
          ? preview?.work_order_workflow_id
          : preview?.reference_id,
        notesTagsTypes.work_order_work_flow, //50
      );
    } else if (preview && preview.equipment_id) {
      getMemoryInfoPreview(preview.equipment_id, notesTagsTypes.equipment); //11
    } else if (preview && preview.type === 'CUSTOMER') {
      getMemoryInfoPreview(preview?.reference_id, notesTagsTypes.customer); //10
    } else {
      return;
    }
  }, [preview, getMemoryInfoPreview]);

  const clearDescription = () => {
    setDescription('');
  };

  let orientation = HandleModeChange();

  const handlePress = React.useCallback(async (woId, recentViewId, uuidNo) => {
    console.log(woId, recentViewId, uuidNo, '////////');
    recentViewId = Math.trunc(recentViewId);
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
        }
        ModalVisible();
      } else {
        Alert.alert('Record not exist');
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
        reference_id: memoryBoardNote?.reference_id,
        resolve: memoryBoardNote?.resolve,
        note: description,
        work_order_id: Math.trunc(memoryBoardNote?.work_order_id),
        recent_view_id: Math.trunc(memoryBoardNote?.recent_view_id),
      };

      const result = await addMemoryBoardNoteAsync(EditInpObj, uuidNo);

      if (result.success) {
        if (pageName === 'MediaCenter') {
          onRefresh({
            ...result?.data,
            recent_view_note: description,
            // Assign the `note` field to `recent_view_note`
          });
        }
        setLoading(false);
        ModalVisible();
      }
    } else {
      Alert.alert('Description should not be empty.');
    }
  };

  const handleCancelButton = () => {
    setDescription('');
    ModalVisible();
  };

  const maxChars = 200;
  const remainingChars = maxChars - description.length;

  React.useEffect(() => {
    if (handleModal) {
      const timeout = setTimeout(() => {
        memoryPreviewNoteRef.current?.focus();
      }, 100); // slight delay to ensure modal is mounted
      return () => clearTimeout(timeout);
    }
  }, [handleModal]);
  return (
    <Modal
      animationType={Strings.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}
      onRequestClose={clearDescription}>
      <TouchableOpacity
        onPress={handleCancelButton}
        style={styles.modalfirst}
        disabled={loading}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.centeredView}>
          <TouchableWithoutFeedback
            style={styles.settingsmodalView(orientation)}
            onPress={() => Keyboard.dismiss()}>
            <View
              pointerEvents={loading === true ? 'none' : 'auto'}
              style={{
                height: '100%',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              {preview?.type === 'WORKORDER' && (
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
                  <View style={styles.settingstxtView}>
                    <View style={{flexDirection: 'row'}}>
                      <Text style={styles.headertext(fontSize)}>
                        {preview?.name} #{''}
                        {preview?.interfacenumber
                          ? preview?.interfacenumber
                          : preview?.interface_number}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={handleCancelButton}
                      disabled={isRemoveProgress}>
                      <CustomIcon
                        imageUrl={CloseImg}
                        imageStyle={styles.closeImg(iconSize)}
                      />
                    </TouchableOpacity>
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
                      multiline
                      placeholder="Please enter description."
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={{paddingLeft: 10}}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>

                  <View>
                    <View style={styles.removebtnView}>
                      <TouchableOpacity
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
                          <ActivityIndicator
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <View
                            style={{
                              flexDirection: 'row',
                            }}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                              }}
                              source={require('../../assets/Images/MBoardimg.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Remove from Memory Board'}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>

                    <View>
                      <View style={styles.btnsView}>
                        {wodetails === true ? (
                          <TouchableOpacity
                            style={styles.newsecondbtn3}
                            onPress={handleCancelButton}>
                            <View style={{flexDirection: 'row'}}>
                              <Image
                                style={{
                                  height: increaseIconSize(16, iconSize),
                                  width: increaseIconSize(16, iconSize),
                                  marginTop: 1,
                                  marginRight: 3,
                                  transform: [{rotate: '45deg'}],
                                }}
                                source={require('../../assets/Images/AddMain.png')}
                              />
                              <Text
                                style={{
                                  fontSize: increaseFontSize(
                                    FontsValues.SEMISMALL13,
                                    fontSize,
                                  ),
                                  fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                  color: Colors.black,
                                }}>
                                {'Cancel'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
                            onPress={() => {
                              handleCancelButton();
                              SubNavigation({
                                to: TOP_TABS_NAVIGATION,
                                screen: Strings.DETAILS,
                                params: {
                                  sono: preview?.work_order_id
                                    ? preview?.work_order_id
                                    : preview.id,
                                  interfacenumber: preview.interface_number
                                    ? preview.interface_number
                                    : preview?.interfacenumber,
                                  custNo: preview.customer_id
                                    ? preview?.customer_id
                                    : preview?.Customer?.id,
                                  customerName: preview.customer_name
                                    ? preview.customer_name
                                    : preview.Customer?.name,
                                  customerDesc: preview?.note
                                    ? preview?.note
                                    : preview?.description,
                                  jobStatus: preview?.status,
                                },
                                navigation: navigation,
                              });
                            }}
                            disabled={isRemoveProgress}
                            style={styles.secondbtn}>
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}>
                              <Image
                                style={{
                                  height: increaseIconSize(16, iconSize),
                                  width: increaseIconSize(16, iconSize),

                                  marginRight: 3,
                                }}
                                source={require('../../assets/Images/filerromdoc.png')}
                              />
                              <Text
                                style={{
                                  fontSize: increaseFontSize(
                                    FontsValues.SEMISMALL13,
                                    fontSize,
                                  ),
                                  fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                  color: Colors.black,
                                }}>
                                {'Open Work Order'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          style={styles.firstBtn}
                          disabled={loading || isRemoveProgress}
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
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}>
                              <Icon
                                name={'save'}
                                color={Colors.INBLACK}
                                size={increaseIconSize(
                                  IconSizes.VERYSMALL,
                                  iconSize,
                                )}
                                style={styles.IconStyle}
                              />
                              <Text
                                style={{
                                  fontSize: increaseFontSize(
                                    FontsValues.SEMISMALL13,
                                    fontSize,
                                  ),
                                  fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                  color: Colors.black,
                                }}>
                                {'Save'}
                              </Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {preview?.type === 'WORKFLOW' && (
                <View
                  style={{
                    backgroundColor: 'white',
                    padding: 10, // Padding on all sides
                    borderRadius: 8,
                    width: orientation === Varaitions.LANDSCAPE ? '90%' : '96%', // Keeps width consistent
                    minHeight:
                      orientation === Varaitions.LANDSCAPE
                        ? WINDOWWIDTH * 0.3
                        : WINDOWHEIGHT * 0.3, // Ensures fixed height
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
                  <View style={styles.settingstxtView}>
                    <View style={{flexDirection: 'row'}}>
                      <Text
                        style={styles.headertext(fontSize)}
                        numberOfLines={1}>
                        {preview?.workflow_name
                          ? preview?.workflow_name
                          : preview?.label}
                      </Text>
                    </View>

                    <TouchableOpacity onPress={handleCancelButton}>
                      <CustomIcon
                        imageUrl={CloseImg}
                        imageStyle={styles.closeImg(iconSize)}
                      />
                    </TouchableOpacity>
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
                      multiline
                      placeholder="Please enter description."
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={{paddingLeft: 10}}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>

                  <View>
                    <View style={styles.removebtnView}>
                      <TouchableOpacity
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
                          <View
                            style={{
                              flexDirection: 'row',
                            }}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                              }}
                              source={require('../../assets/Images/MBoardimg.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Remove from Memory Board'}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>

                    <View>
                      <View style={styles.btnsView}>
                        {workflowpreview === true ? (
                          <TouchableOpacity
                            style={styles.newsecondbtn3}
                            onPress={handleCancelButton}>
                            <View style={{flexDirection: 'row'}}>
                              <Image
                                style={{
                                  height: increaseIconSize(16, iconSize),
                                  width: increaseIconSize(16, iconSize),
                                  marginTop: 1,
                                  marginRight: 3,
                                  transform: [{rotate: '45deg'}],
                                }}
                                source={require('../../assets/Images/AddMain.png')}
                              />
                              <Text
                                style={{
                                  fontSize: increaseFontSize(
                                    FontsValues.SEMISMALL13,
                                    fontSize,
                                  ),
                                  fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                  color: Colors.black,
                                }}>
                                {'Cancel'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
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
                            <View style={{flexDirection: 'row'}}>
                              <Image
                                style={{
                                  height: increaseIconSize(20, iconSize),
                                  width: increaseIconSize(20, iconSize),

                                  marginRight: 3,
                                }}
                                source={require('../../assets/Images/filledEqpt.png')}
                              />
                              <Text
                                style={{
                                  fontSize: increaseFontSize(
                                    FontsValues.SEMISMALL13,
                                    fontSize,
                                  ),
                                  fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                  color: Colors.black,
                                }}>
                                {'Open WorkFlow'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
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
                            <View style={{flexDirection: 'row'}}>
                              <Icon
                                name={'save'}
                                color={Colors.INBLACK}
                                size={increaseIconSize(
                                  IconSizes.VERYSMALL,
                                  iconSize,
                                )}
                                style={styles.IconStyle}
                              />
                              <Text
                                style={{
                                  fontSize: increaseFontSize(
                                    FontsValues.SEMISMALL13,
                                    fontSize,
                                  ),
                                  fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                  color: Colors.black,
                                }}>
                                {'Save'}
                              </Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {preview?.type === 'EQUIPMENT' && (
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
                  <View style={styles.settingstxtView}>
                    <View>
                      <Text
                        style={styles.headertextid(fontSize)}
                        numberOfLines={1}>
                        {preview?.equipment_type}/
                        {preview?.manufacturer?.manufacturer_name
                          ? preview?.manufacturer?.manufacturer_name
                          : preview?.manufacturer_code}
                      </Text>
                    </View>

                    <TouchableOpacity onPress={handleCancelButton}>
                      <CustomIcon
                        imageUrl={CloseImg}
                        imageStyle={styles.closeImg(iconSize)}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={{paddingHorizontal: 3}}>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                        letterSpacing: LettersSpacing.NORMAL,
                        color: Colors.Icon_black,
                      }}>
                      Model # : {preview?.model_number}
                    </Text>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                        letterSpacing: LettersSpacing.NORMAL,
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
                      multiline
                      placeholder="Please enter description."
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={{paddingLeft: 10}}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>
                  <View style={{flex: 1}}>
                    <View style={styles.removebtnView}>
                      <TouchableOpacity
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
                          <ActivityIndicator
                            size="small"
                            color={Colors.blue7}
                          />
                        ) : (
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                              }}
                              source={require('../../assets/Images/MBoardimg.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Remove from Memory Board'}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>

                    <View style={styles.btnsView}>
                      {eqptinfo === true ? (
                        <TouchableOpacity
                          style={styles.newsecondbtn3}
                          onPress={handleCancelButton}>
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                                transform: [{rotate: '45deg'}],
                              }}
                              source={require('../../assets/Images/AddMain.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Cancel'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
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
                          }}
                          style={styles.secondbtn}>
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                              }}
                              source={require('../../assets/Images/inkedEqpt.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Open Equipment'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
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
                          <View style={{flexDirection: 'row'}}>
                            <Icon
                              name={'save'}
                              color={Colors.INBLACK}
                              size={increaseIconSize(
                                IconSizes.VERYSMALL,
                                iconSize,
                              )}
                              style={styles.IconStyle}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Save'}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {preview?.type === 'CUSTOMER' && (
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
                  <View style={styles.settingstxtView}>
                    <View style={{flexDirection: 'row'}}>
                      <Text
                        style={styles.headertext(fontSize)}
                        numberOfLines={1}>
                        {preview?.customer_name
                          ? preview?.customer_name
                          : preview?.name}
                      </Text>
                    </View>

                    <TouchableOpacity onPress={handleCancelButton}>
                      <CustomIcon
                        imageUrl={CloseImg}
                        imageStyle={styles.closeImg(iconSize)}
                      />
                    </TouchableOpacity>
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
                      multiline
                      placeholder="Please enter description."
                      value={description}
                      onChangeText={handleChange}
                      ref={memoryPreviewNoteRef}
                      // maxLength={200}
                      style={{paddingLeft: 10}}
                    />
                    <Text style={styles.remainingCount}>
                      {remainingChars}/{maxChars}
                    </Text>
                  </View>

                  <View>
                    <View style={styles.removebtnView}>
                      <TouchableOpacity
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();
                          handlePress(
                            mBoardProps?.sono
                              ? mBoardProps?.sono
                              : mBoardProps.wonumb,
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
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                              }}
                              source={require('../../assets/Images/MBoardimg.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Remove from Memory Board'}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>

                    <View style={styles.btnsView}>
                      {custtype === true ? (
                        <TouchableOpacity
                          style={styles.newsecondbtn3}
                          onPress={handleCancelButton}>
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                                transform: [{rotate: '45deg'}],
                              }}
                              source={require('../../assets/Images/AddMain.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Cancel'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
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
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{
                                height: increaseIconSize(16, iconSize),
                                width: increaseIconSize(16, iconSize),
                                marginTop: 1,
                                marginRight: 3,
                              }}
                              source={require('../../assets/Images/Userimg.png')}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black3,
                              }}>
                              {'Open Customer'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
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
                          <View style={{flexDirection: 'row'}}>
                            <Icon
                              name={'save'}
                              color={Colors.INBLACK}
                              size={increaseIconSize(
                                IconSizes.VERYSMALL,
                                iconSize,
                              )}
                              style={styles.IconStyle}
                            />
                            <Text
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SEMISMALL13,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                                color: Colors.black,
                              }}>
                              {'Save'}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </TouchableOpacity>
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
  errorBorder: {
    borderColor: 'red',
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    maxWidth: 250,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  headertextid: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    // paddingHorizontal: 3,
    maxWidth: 250,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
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

  memorywocontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    height: 'auto',
  },

  memorycontainereqpttt: {
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    height: '50%',
  },

  closeImg: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginLeft: 5,
  }),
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
    height: 35,
    width: '48%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    // backgroundColor: Colors.searchbgColor,
  },
  secondbtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
    width: '48%',
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    // backgroundColor: Colors.searchbgColor,
  },
  secondbtn3: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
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
    height: 35,
    width: '50%',
    borderColor: Colors.gray4,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderBottomWidth: 3,
    // backgroundColor: Colors.searchbgColor,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
  textInput: {
    margin: 8,
    paddingLeft: 10,
    paddingRight: 10,
    paddingBottom: 24, // give bottom space for the character counter
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: 14,
    textAlignVertical: 'top',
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
