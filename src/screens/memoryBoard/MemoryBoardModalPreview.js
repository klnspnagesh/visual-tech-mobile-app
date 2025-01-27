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
} from 'react-native';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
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
  IconNames,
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
} from '../../services/MemoryBoardNoteService';

import {SubNavigation} from '../../navigation/SubNavigation';
import {findAndRemoveIfExists} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
import db from '../../sqlDatabase/SqliteMainDb';
const CloseImg = require('../../assets/Images/CloseOverlay.png');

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

  const [memoryBoardeditNote, setMemoryBoardeditNote] = React.useState({
    note: preview?.note ? preview?.note : memoryBoardNote?.note,
  });

  const handleChange = text => {
    setDescription(text);
    setDescriptionError(false);
  };

  const handlenoteChange = text => {
    setMemoryBoardeditNote({
      ...memoryBoardeditNote,
      note: text,
    });
  };

  const getMemoryInfoPreview = React.useCallback(
    async (referenceId, referenceType) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recent_view WHERE reference_id=? AND reference_type=?',
          [referenceId, referenceType],
          async (_, results) => {
            if (results.rows.length > 0) {
              let memoryNoteDataPreview = [];
              for (let i = 0; i < results.rows.length; i++) {
                memoryNoteDataPreview.push(results.rows.item(i));
              }

              let mNote = memoryNoteDataPreview[0];

              const descText = mNote?.note;

              // const descText = preview?.note ? preview?.note : mNote?.note;
              setDescription(descText);

              setmemoryBoardNote(mNote);
            } else {
            }
          },
          (_, error) => {
            console.error('SQL error:', error);
          },
        );
      });
    },
    [],
  );

  React.useEffect(() => {
    if (preview && preview.id) {
      getMemoryInfoPreview(preview.id, notesTagsTypes.work_order);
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
      console.warn('Unknown preview type');
      return;
    }
  }, [preview, getMemoryInfoPreview]);

  const clearDescription = () => {
    setDescription('');
  };

  let orientation = HandleModeChange();
  // const handlePress = React.useCallback(
  //   async (viewType, referenceId, refType, recentViewId) => {
  //     try {
  //       // Call the database function to find and remove if exists
  //       let res = await findAndRemoveIfExists(
  //         viewType,
  //         referenceId,
  //         refType,
  //         recentViewId,
  //       );
  //       res && removeItem(viewType, referenceId, refType, recentViewId);
  //       !res && Alert.alert('Record not exist');
  //       ModalVisible();
  //     } catch (error) {}
  //   },
  //   [ModalVisible, removeItem],
  // );

  const handlePress = React.useCallback(async (woId, recentViewId) => {
    try {
      let res = await findAndRemoveIfExists(woId, recentViewId);

      if (res) {
        let apiRes = await deleteMemoryBoardNoteAsync(woId, recentViewId);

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
      console.error('Error occurred:', error);
      // Handle errors as needed
    }
  }, []);

  const editmbnote = async memoryBoardNote => {
    if (description.length !== 0 && description.trim() !== '') {
      setLoading(true);
      const EditInpObj = {
        view_type: memoryBoardNote?.view_type,
        reference_type: memoryBoardNote?.reference_type,
        reference_id: memoryBoardNote?.reference_id,
        resolve: memoryBoardNote?.resolve,
        note: description,
        work_order_id: memoryBoardNote?.work_order_id,
        recent_view_id: memoryBoardNote?.recent_view_id,
      };

      const result = await addMemoryBoardNoteAsync(EditInpObj);

      if (result.success) {
        if (pageName === 'MediaCenter') {
          // onRefresh(result?.data);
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

  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}
        onRequestClose={clearDescription}>
        <TouchableOpacity
          onPress={handleCancelButton}
          style={styles.modalfirst(orientation)}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}
              onPress={() => Keyboard.dismiss()}>
              <View style={styles.settingsmodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  {preview?.type === 'WORKORDER' && (
                    <View style={{flex: 1}}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <View>
                            <Text
                              style={styles.headertext(fontSize)}
                              numberOfLines={1}>
                              {preview?.name}
                            </Text>
                          </View>
                          <View style={{marginLeft: 5}}>
                            <Text style={styles.headertextid(fontSize)}>
                              #{preview?.id}
                            </Text>
                          </View>
                        </View>

                        <View>
                          <TouchableOpacity onPress={handleCancelButton}>
                            <CustomIcon
                              imageUrl={CloseImg}
                              imageStyle={styles.closeImg(iconSize)}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View>
                        <View>
                          <Text
                            style={{
                              marginRight: 10,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              letterSpacing: LettersSpacing.NORMAL,
                              color: Colors.Icon_black,
                            }}
                            numberOfLines={1}>
                            Description :{' '}
                            {preview?.desc
                              ? preview?.desc
                              : preview?.description}
                          </Text>
                        </View>

                        <View style={styles.memorywocontainer}>
                          {/* <ScrollView
                            style={{flex: 1}}
                            contentContainerStyle={{flexGrow: 1}}> */}
                          <View style={{flex: 1}}>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={
                                description
                                // preview?.note
                                //   ? preview?.note
                                //   : memoryBoardNote?.note
                              }
                              onChangeText={handleChange}
                              editable={true}
                              style={{
                                marginTop: -10,
                                padding: 10,
                                fontSize: 16,
                                // minHeight: '60%',
                              }}
                            />
                          </View>
                          {/* </ScrollView> */}
                        </View>

                        <View style={styles.removebtnView}>
                          <TouchableOpacity
                            onPress={() =>
                              handlePress(
                                // 10,
                                preview?.work_order_id
                                  ? preview?.work_order_id
                                  : preview?.id,

                                preview?.recent_view_id
                                  ? preview?.recent_view_id
                                  : memoryBoardNote?.recent_view_id,
                              )
                            }
                            style={styles.secondbtn3}>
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: Colors.black3,
                                }}>
                                {'Remove from Memory Board'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>

                        <View>
                          <View style={styles.btnsView}>
                            {wodetails === true ? (
                              ''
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
                                  // handleCancelButton();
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
                                    source={require('../../assets/Images/filerromdoc.png')}
                                  />
                                  <Text
                                    style={{
                                      fontSize: increaseFontSize(
                                        FontsValues.SEMISMALL13,
                                        fontSize,
                                      ),
                                      fontFamily: FontsFamily.SOFIAPRO,
                                      color: Colors.black3,
                                    }}>
                                    {'Open Work Order'}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            )}
                            {/* )} */}

                            {/* <TouchableOpacity
                              style={styles.firstBtn}
                              // onPress={ModalVisible}
                              onPress={() => editmbnote(memoryBoardNote)}>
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
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: Colors.black3,
                                  }}>
                                  {'save'}
                                </Text>
                              </View>
                            </TouchableOpacity> */}

                            <TouchableOpacity
                              style={styles.firstBtn}
                              onPress={() => {
                                if (!loading) {
                                  editmbnote(memoryBoardNote);
                                }
                              }}
                              disabled={loading} // Disable button when loading
                            >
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
                                      fontFamily: FontsFamily.SOFIAPRO,
                                      color: Colors.black3,
                                    }}>
                                    {'save'}
                                  </Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.settingstxtView}>
                  {preview?.type === 'WORKFLOW' ? (
                    <View style={{flex: 1}}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <View>
                            <Text
                              style={styles.headertext(fontSize)}
                              numberOfLines={1}>
                              {preview?.workflow_name
                                ? preview?.workflow_name
                                : preview?.label}
                            </Text>
                          </View>
                          {/* <View style={{marginLeft: 5}}>
                            <Text style={styles.headertextid(fontSize)}>
                              #
                              {mBoardProps.sono
                                ? mBoardProps.sono
                                : preview?.work_order_id}
                            </Text>
                          </View> */}
                        </View>

                        <View>
                          <TouchableOpacity onPress={handleCancelButton}>
                            <CustomIcon
                              imageUrl={CloseImg}
                              imageStyle={styles.closeImg(iconSize)}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View>
                        <View>
                          <Text
                            style={{
                              marginRight: 10,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              letterSpacing: LettersSpacing.NORMAL,
                              color: Colors.Icon_black,
                            }}
                            numberOfLines={1}>
                            Description :{' '}
                            {preview?.desc
                              ? preview?.desc
                              : preview?.description}
                          </Text>
                        </View>

                        <View style={styles.memorywocontainer}>
                          <View>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={description}
                              onChangeText={handleChange}
                              editable={true}
                              style={{marginTop: -10}}
                            />
                          </View>
                        </View>

                        <View style={styles.removebtnView}>
                          <TouchableOpacity
                            onPress={() =>
                              handlePress(
                                mBoardProps.sono
                                  ? mBoardProps.sono
                                  : preview?.work_order_id,

                                preview?.recent_view_id
                                  ? preview?.recent_view_id
                                  : memoryBoardNote?.recent_view_id,
                              )
                            }
                            style={styles.secondbtn3}>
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: Colors.black3,
                                }}>
                                {'Remove from Memory Board'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>

                        <View>
                          <View style={styles.btnsView}>
                            <TouchableOpacity
                              style={styles.firstBtn}
                              onPress={() => editmbnote(memoryBoardNote)}
                              // onPress={ModalVisible}
                            >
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
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: Colors.black3,
                                  }}>
                                  {'Save'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                            {workflowpreview === true ? (
                              ''
                            ) : (
                              <TouchableOpacity
                                style={styles.secondbtn}
                                onPress={() => {
                                  handleCancelButton();
                                  SubNavigation({
                                    to: TOP_TABS_NAVIGATION,
                                    params: {
                                      sono: preview?.work_order_id,
                                      interfacenumber:
                                        preview?.interface_number,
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
                                      fontFamily: FontsFamily.SOFIAPRO,
                                      color: Colors.black3,
                                    }}>
                                    {'Open WorkFlow'}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    </View>
                  ) : (
                    ''
                  )}
                </View>

                <View style={styles.settingstxtView}>
                  {preview?.type === 'EQUIPMENT' && (
                    <View style={{flex: 1}}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <View>
                            <Text style={styles.headertext(fontSize)}>
                              {preview?.equipment_type}
                            </Text>
                          </View>

                          <View style={{marginLeft: 5}}>
                            <Text
                              style={styles.headertextid(fontSize)}
                              numberOfLines={1}>
                              /{' '}
                              {preview?.manufacturer?.manufacturer_name
                                ? preview?.manufacturer?.manufacturer_name
                                : preview?.manufacturer_code}
                            </Text>
                          </View>
                        </View>

                        <View>
                          <TouchableOpacity onPress={handleCancelButton}>
                            <CustomIcon
                              imageUrl={CloseImg}
                              imageStyle={styles.closeImg(iconSize)}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View>
                        <View>
                          <Text
                            style={{
                              marginRight: 10,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              letterSpacing: LettersSpacing.NORMAL,
                              color: Colors.Icon_black,
                            }}>
                            Model # : {preview?.model_number}
                          </Text>
                          <Text
                            style={{
                              marginRight: 10,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              letterSpacing: LettersSpacing.NORMAL,
                              color: Colors.Icon_black,
                            }}>
                            Serial # : {preview?.serial_number}
                          </Text>
                        </View>

                        <View style={styles.memorycontainereqpttt}>
                          <TextInput
                            multiline={true}
                            placeholder="Please enter description."
                            value={description}
                            editable={true}
                            onChangeText={handleChange}
                            style={{marginTop: -10}}
                          />
                        </View>

                        <View style={styles.removebtnView}>
                          <TouchableOpacity
                            onPress={() =>
                              handlePress(
                                mBoardProps?.sono,
                                preview?.recent_view_id
                                  ? preview?.recent_view_id
                                  : memoryBoardNote?.recent_view_id,
                              )
                            }
                            style={styles.secondbtn3}>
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: Colors.black3,
                                }}>
                                {'Remove from Memory Board'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>

                        <View style={styles.btnsView}>
                          <TouchableOpacity
                            style={styles.firstBtn}
                            // onPress={ModalVisible}
                            onPress={() => editmbnote(memoryBoardNote)}>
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: Colors.black3,
                                }}>
                                {'Save'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          {/* <TouchableOpacity
                            style={styles.firstBtn}
                            onPress={ModalVisible}>
                            <View style={{flexDirection: 'row'}}>
                              <Icon
                                name={'close'}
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: Colors.black3,
                                }}>
                                {'Close'}
                              </Text>
                            </View>
                          </TouchableOpacity> */}

                          {eqptinfo === true ? null : (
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
                                      equipObj: {...preview},
                                      editable: false,
                                      route: route,
                                      custnum: preview?.customer_id,
                                      sono: mBoardProps?.sono,
                                      mBoardProps,
                                      status: 'To Do',
                                      pageName: route?.params?.pageName,
                                      interfacenumber:
                                        mBoardProps?.interfacenumber,
                                      customerDesc: mBoardProps?.customerDesc,
                                      custName: mBoardProps?.customerName,
                                      WoData: mBoardProps?.WoData,
                                    },
                                  },
                                );
                                // if (route?.params?.screen !== 'INFO_CUSTOMER') {
                                // navigation.navigate(
                                //   Strings.TOP_EQUIP_TABS_NAVIGATION,
                                //   {
                                //     screen: Strings.EQUIPMENT_INFO,
                                //     params: {
                                //       equipmentName: preview?.equipment_name,
                                //       equipmentId: preview?.equipment_id,
                                //       id: preview?.equipment_id,
                                //       equipObj: preview,
                                //       editable: false,
                                //       custnum: preview?.customer_id,
                                //       sono: mBoardProps?.sono,
                                //       mBoardProps,
                                //       status: 'To Do',
                                //       pageName: pageName,
                                //     },
                                //   },
                                // );
                                // }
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
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: Colors.black3,
                                  }}>
                                  {'Open Equipment'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.settingstxtView}>
                  {preview?.type === 'CUSTOMER' ? (
                    <View style={{flex: 1}}>
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          }}>
                          <View style={{flexDirection: 'row'}}>
                            <View>
                              <Text style={styles.headertext(fontSize)}>
                                {preview?.customer_name
                                  ? preview?.customer_name
                                  : preview?.name}
                              </Text>
                            </View>

                            {/* <View style={{marginLeft: 5}}>
                                <Text style={styles.headertextid(fontSize)}>
                                  /{' '}
                                  {preview?.manufacturer?.manufacturer_name
                                    ? preview?.manufacturer?.manufacturer_name
                                    : preview?.manufacturer_code}
                                </Text>
                              </View> */}
                          </View>

                          <View>
                            <TouchableOpacity onPress={handleCancelButton}>
                              <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImg(iconSize)}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View>
                          <View>
                            <Text
                              style={{
                                marginRight: 10,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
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
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                letterSpacing: LettersSpacing.NORMAL,
                                color: Colors.Icon_black,
                              }}>
                              Address # : {preview?.address}
                            </Text>
                          </View>

                          <View style={styles.memorycontainereqpttt}>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={description}
                              editable={true}
                              onChangeText={handleChange}
                              style={{marginTop: -10}}
                            />
                          </View>

                          <View style={styles.removebtnView}>
                            <TouchableOpacity
                              onPress={() =>
                                handlePress(
                                  mBoardProps?.sono
                                    ? mBoardProps?.sono
                                    : mBoardProps.wonumb,
                                  preview?.recent_view_id
                                    ? preview?.recent_view_id
                                    : memoryBoardNote?.recent_view_id,
                                )
                              }
                              style={styles.secondbtn3}>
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
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: Colors.black3,
                                  }}>
                                  {'Remove from Memory Board'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.btnsView}>
                            <TouchableOpacity
                              style={styles.firstBtn}
                              // onPress={ModalVisible}
                              onPress={() => editmbnote(memoryBoardNote)}>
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
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: Colors.black3,
                                  }}>
                                  {'Save'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                            {custtype === true ? (
                              ''
                            ) : (
                              <TouchableOpacity
                                onPress={() => {
                                  navigation.navigate(
                                    'TOP_CUST_TABS_NAVIGATION',
                                    {
                                      screen: 'INFO_CUSTOMER',
                                      custItem: preview?.reference_id,
                                      wonum: preview?.work_order_id,
                                      status: 'To Do',
                                      interfacenumber: preview?.work_order_id,
                                      custName: preview?.customer_name,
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
                                    source={require('../../assets/Images/Userimg.png')}
                                  />
                                  <Text
                                    style={{
                                      fontSize: increaseFontSize(
                                        FontsValues.SEMISMALL13,
                                        fontSize,
                                      ),
                                      fontFamily: FontsFamily.SOFIAPRO,
                                      color: Colors.black3,
                                    }}>
                                    {'Open Customer'}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    </View>
                  ) : (
                    ''
                  )}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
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
    backgroundColor: Colors.modalbgColor,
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
    paddingHorizontal: 3,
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
    height: orientation === Varaitions.LANDSCAPE ? '90%' : '42%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '95%',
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
  },

  memorycontainer: {
    // flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
    height: '58%',
  },

  memorywocontainer: {
    // flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
    height: '61%',
  },

  memorycontainereqpttt: {
    // flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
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
    // width: WINDOWWIDTH,
  },
  firstBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  secondbtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  secondbtn3: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
    width: '70%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
    // marginTop: 10,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
});
